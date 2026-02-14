const http = require('http');
const { promisify } = require('util');

function analyzeSentiment(texts) {
  if (!texts) return 0;
  const content = Array.isArray(texts) ? texts.join(' ') : texts;
  const t = content.toLowerCase();

  const positive = ['up', 'gained', 'gain', 'positive', 'beat', 'beats', 'record', 'strong', 'bull', 'bullish', 'outperform', 'upgrade', 'surge', 'rally'];
  const negative = ['down', 'fell', 'miss', 'missed', 'weak', 'bear', 'bearish', 'downgrade', 'drop', 'decline', 'slump', 'loss', 'crash'];
  let score = 0;
  for (const p of positive) {
    const matches = (t.match(new RegExp(`\\b${p}\\b`, 'g')) || []).length;
    score += 0.5 * matches;
  }
  for (const n of negative) {
    const matches = (t.match(new RegExp(`\\b${n}\\b`, 'g')) || []).length;
    score -= 0.6 * matches;
  }
  const exclamations = (t.match(/!/g) || []).length;
  score += 0.2 * exclamations;
  if (score === 0) return 0;
  return Math.tanh(score / 3);
}

function simulateGBMJS(S0, mu, sigma, T, steps, numPaths, rngSeed = 42) {
  // simple RNG
  let seed = rngSeed;
  function rand() {
    seed = (1664525 * seed + 1013904223) % 4294967296;
    return seed / 4294967296;
  }
  function gauss() {
    const u1 = rand();
    const u2 = rand();
    const r = Math.sqrt(-2 * Math.log(u1));
    const theta = 2 * Math.PI * u2;
    return r * Math.cos(theta);
  }

  const dt = T / steps;
  const drift = mu - 0.5 * sigma * sigma;
  const terminal = [];
  for (let i = 0; i < numPaths; i++) {
    let s = S0;
    for (let j = 0; j < steps; j++) {
      const z = gauss();
      s = s * Math.exp(drift * dt + sigma * Math.sqrt(dt) * z);
    }
    terminal.push(s);
  }
  return terminal;
}

function discountedOptionPriceFromTerminals(terminals, K, optionType, r, T) {
  const payoffs = terminals.map((S) => (optionType === 'call' ? Math.max(S - K, 0) : Math.max(K - S, 0)));
  const df = Math.exp(-r * T);
  const disc = payoffs.map((p) => p * df);
  const mean = disc.reduce((a, b) => a + b, 0) / disc.length;
  const variance = disc.reduce((a, b) => a + (b - mean) ** 2, 0) / disc.length;
  const se = Math.sqrt(variance) / Math.sqrt(disc.length);
  return { price: mean, se };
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
        try {
          resolve(JSON.parse(b || '{}'));
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function main() {
  const useLocal = process.env.USE_LOCAL_ML === '1' || process.env.USE_LOCAL_ML === 'true';
  const input = {
    optionType: 'call',
    spotPrice: 100,
    strikePrice: 105,
    timeToMaturity: 30 / 365,
    riskFreeRate: 0.02,
    volatility: 0.25,
    numPaths: 3000,
    numSteps: 120,
    texts: ['Company X reported quarterly earnings that beat expectations and issued a bullish outlook.', 'Analysts upgrade the stock; rally expected.'],
    dlEndpoint: useLocal ? 'http://localhost:8501/api/price-dl' : 'http://localhost:8001/api/price-dl',
  };

  const sentiment = analyzeSentiment(input.texts);
  const sentimentEffectFactor = 0.25;
  const adjustedVol = Math.max(0.0001, input.volatility * (1 + sentimentEffectFactor * -sentiment));

  // Monte Carlo under risk-neutral drift r
  const terminals = simulateGBMJS(input.spotPrice, input.riskFreeRate, adjustedVol, input.timeToMaturity, input.numSteps, input.numPaths, 12345);
  const mcRes = discountedOptionPriceFromTerminals(terminals, input.strikePrice, input.optionType, input.riskFreeRate, input.timeToMaturity);

  let dlResp = null;
  try {
    dlResp = await postJson(input.dlEndpoint, {
      optionType: input.optionType,
      spotPrice: input.spotPrice,
      strikePrice: input.strikePrice,
      timeToMaturity: input.timeToMaturity,
      volatility: adjustedVol,
      riskFreeRate: input.riskFreeRate,
      returnUncertainty: true,
    });
  } catch (e) {
    console.error('DL call failed:', e.message || e);
  }

  let blendedPrice = mcRes.price;
  let combinedSE = mcRes.se;
  if (dlResp && typeof dlResp.optionPrice === 'number') {
    const w = Math.max(0, Math.min(1, dlResp.confidence || 0.8));
    const dlSE = dlResp.uncertainty ?? Math.abs(dlResp.optionPrice) * (1 - (dlResp.confidence ?? 0.8));
    blendedPrice = w * dlResp.optionPrice + (1 - w) * mcRes.price;
    combinedSE = Math.sqrt((1 - w) ** 2 * mcRes.se ** 2 + w ** 2 * dlSE ** 2);
  }

  // Simple greedy Greeks via bump (small bump)
  const bump = 0.5; // $0.5 bump
  const upTerm = simulateGBMJS(input.spotPrice + bump, input.riskFreeRate, adjustedVol, input.timeToMaturity, input.numSteps, 1500, 22222);
  const downTerm = simulateGBMJS(input.spotPrice - bump, input.riskFreeRate, adjustedVol, input.timeToMaturity, input.numSteps, 1500, 33333);
  const upPrice = discountedOptionPriceFromTerminals(upTerm, input.strikePrice, input.optionType, input.riskFreeRate, input.timeToMaturity).price;
  const downPrice = discountedOptionPriceFromTerminals(downTerm, input.strikePrice, input.optionType, input.riskFreeRate, input.timeToMaturity).price;
  const delta = (upPrice - downPrice) / (2 * bump);

  const volBump = 0.01;
  const upVolTerm = simulateGBMJS(input.spotPrice, input.riskFreeRate, adjustedVol + volBump, input.timeToMaturity, input.numSteps, 1500, 44444);
  const downVolTerm = simulateGBMJS(input.spotPrice, input.riskFreeRate, Math.max(1e-6, adjustedVol - volBump), input.timeToMaturity, input.numSteps, 1500, 55555);
  const upVolPrice = discountedOptionPriceFromTerminals(upVolTerm, input.strikePrice, input.optionType, input.riskFreeRate, input.timeToMaturity).price;
  const downVolPrice = discountedOptionPriceFromTerminals(downVolTerm, input.strikePrice, input.optionType, input.riskFreeRate, input.timeToMaturity).price;
  const vega = (upVolPrice - downVolPrice) / (2 * volBump);

  console.log('Sentiment score:', sentiment.toFixed(3));
  console.log('Adjusted volatility (%):', (adjustedVol * 100).toFixed(3));
  console.log('Monte Carlo price:', mcRes.price.toFixed(6), 'SE:', mcRes.se.toExponential(2));
  if (dlResp) console.log('DL price:', dlResp.optionPrice.toFixed(6), 'confidence:', (dlResp.confidence * 100).toFixed(1) + '%', 'uncertainty:', (dlResp.uncertainty || 0).toFixed(4));
  console.log('Blended price:', blendedPrice.toFixed(6), '95% CI:', [ (blendedPrice - 1.96 * combinedSE).toFixed(6), (blendedPrice + 1.96 * combinedSE).toFixed(6) ]);
  console.log('Greeks (approx):', { delta: delta.toFixed(4), vega: vega.toFixed(4) });
}

main().catch((e) => console.error(e));
