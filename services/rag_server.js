const http = require('http');
const fs = require('fs');
const path = require('path');

// Simple Retrieval over `docs/` directory using bag-of-words matching
function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function buildIndex(docsDir) {
  const files = fs.readdirSync(docsDir).filter((f) => f.endsWith('.md') || f.endsWith('.mdx') || f.endsWith('.txt') || f.endsWith('.md'));
  const index = files.map((file) => {
    const full = path.join(docsDir, file);
    const content = fs.readFileSync(full, 'utf8');
    const tokens = tokenize(content);
    const freqs = {};
    for (const t of tokens) freqs[t] = (freqs[t] || 0) + 1;
    return { file, content, freqs };
  });
  return index;
}

function scoreDoc(queryTokens, doc) {
  let score = 0;
  for (const t of queryTokens) {
    if (doc.freqs[t]) score += doc.freqs[t];
  }
  return score;
}

function topK(index, query, k = 3) {
  const qtokens = tokenize(query);
  const scored = index.map((d) => ({ d, s: scoreDoc(qtokens, d) }));
  scored.sort((a, b) => b.s - a.s);
  return scored.slice(0, k).map((x) => x.d);
}

function postJson(url, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const u = new URL(url);
    const opts = { method: 'POST', hostname: u.hostname, port: u.port, path: u.pathname, headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } };
    const req = http.request(opts, (res) => {
      let b = '';
      res.on('data', (c) => (b += c));
      res.on('end', () => {
        try { resolve(JSON.parse(b || '{}')); } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

const DOCS_DIR = path.join(__dirname, '..', 'docs');
let INDEX = [];
try { INDEX = buildIndex(DOCS_DIR); } catch (e) { INDEX = []; }

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/rag/explain') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const question = payload.question || '';
        const optionParams = payload.optionParams || null;

        // Retrieve top docs
        const retrieved = topK(INDEX, question, 3);
        const sources = retrieved.map((r) => ({ file: r.file, excerpt: r.content.slice(0, 800) }));

        // If option params provided, attempt to call DL pricing to include numbers
        let pricing = null;
        if (optionParams) {
          try {
            const dlUrl = process.env.DL_ENDPOINT || 'http://dl_mock:8001/api/price-dl';
            // Compose call to DL endpoint
            const resp = await postJson(dlUrl, {
              optionType: optionParams.optionType || 'call',
              spotPrice: optionParams.spotPrice,
              strikePrice: optionParams.strikePrice,
              timeToMaturity: optionParams.timeToMaturity,
              volatility: optionParams.volatility,
              riskFreeRate: optionParams.riskFreeRate,
              returnUncertainty: true,
            });
            pricing = resp;
          } catch (e) {
            pricing = { error: 'DL pricing unavailable', detail: String(e) };
          }
        }

        // Simple answer synthesis: include retrieved context and optional pricing
        const answerParts = [];
        answerParts.push('Answer (RAG):');
        if (pricing && pricing.optionPrice != null) {
          answerParts.push(`Estimated option price (DL): $${pricing.optionPrice.toFixed(6)} (confidence ${(pricing.confidence*100||0).toFixed(1)}%)`);
        }
        answerParts.push('Relevant documentation excerpts:');
        for (const s of sources) answerParts.push(`- ${s.file}: ${s.excerpt.replace(/\n/g, ' ').slice(0, 300)}...`);

        // A brief reasoning step (heuristic)
        answerParts.push('\nHeuristic reasoning:');
        answerParts.push('I retrieved domain docs and used them as context. For sentiment impact, positive sentiment typically reduces short-term implied volatility, lowering option premiums; negative sentiment increases premiums. Use Monte Carlo with adjusted volatility to quantify the effect.');

        if (pricing && pricing.uncertainty) answerParts.push(`Model uncertainty estimate: ${pricing.uncertainty}`);

        const response = {
          answer: answerParts.join('\n'),
          sources,
          pricing,
        };

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(response));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: String(err) }));
      }
    });
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'rag' }));
    return;
  }

  res.writeHead(404); res.end('Not found');
});

const PORT = process.env.PORT || 8002;
server.listen(PORT, () => console.log(`RAG server listening on http://0.0.0.0:${PORT}`));
