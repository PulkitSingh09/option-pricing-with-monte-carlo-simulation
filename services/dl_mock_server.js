const http = require('http');

function normPdf(x) {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

// Abramowitz and Stegun approximation for normal CDF
function normCdf(x) {
  // constants
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x) / Math.sqrt(2.0);
  const t = 1.0 / (1.0 + p * absX);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX);
  return 0.5 * (1.0 + sign * y);
}

function blackScholes(optionType, S, K, T, r, sigma) {
  if (T <= 0) {
    if (optionType === 'call') return Math.max(S - K, 0);
    return Math.max(K - S, 0);
  }
  const sqrtT = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;
  if (optionType === 'call') {
    return S * normCdf(d1) - K * Math.exp(-r * T) * normCdf(d2);
  } else {
    return K * Math.exp(-r * T) * normCdf(-d2) - S * normCdf(-d1);
  }
}

function blackScholesGreeks(optionType, S, K, T, r, sigma) {
  const sqrtT = Math.sqrt(Math.max(T, 1e-12));
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;
  const pdf = normPdf(d1);
  const delta = optionType === 'call' ? normCdf(d1) : normCdf(d1) - 1;
  const gamma = pdf / (S * sigma * sqrtT);
  const vega = S * pdf * sqrtT;
  const theta = - (S * pdf * sigma) / (2 * sqrtT) - r * K * Math.exp(-r * T) * (optionType === 'call' ? normCdf(d2) : normCdf(-d2)) * (optionType === 'call' ? 1 : 1);
  const rho = optionType === 'call' ? K * T * Math.exp(-r * T) * normCdf(d2) : -K * T * Math.exp(-r * T) * normCdf(-d2);
  return { delta, gamma, vega, theta, rho };
}

function parseJsonBody(req, cb) {
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    try {
      cb(null, JSON.parse(body || '{}'));
    } catch (err) {
      cb(err);
    }
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/price-dl') {
    parseJsonBody(req, (err, data) => {
      if (err) return respondError(res, 400, 'Invalid JSON');
      try {
        const optionType = data.optionType || 'call';
        const S = Number(data.spotPrice || data.spot || 100);
        const K = Number(data.strikePrice || data.strike || 100);
        const T = Number(data.timeToMaturity || 0.25);
        const r = Number(data.riskFreeRate || 0.01);
        const sigma = Number(data.volatility || 0.2);

        const price = blackScholes(optionType, S, K, T, r, sigma);
        const greeks = blackScholesGreeks(optionType, S, K, T, r, sigma);

        // Heuristic uncertainty: smaller when T>0 and sigma moderate and moneyness standard
        let uncertainty = Math.max(0.005, Math.abs(price) * 0.01);
        const moneyness = Math.abs(Math.log(S / K));
        if (moneyness > 1.5 || sigma > 1.2 || T < 0.005) uncertainty *= 3;

        // Confidence: heuristic function of inputs
        let confidence = 0.9;
        if (sigma > 1.2 || moneyness > 2) confidence = 0.6;
        if (T < 0.005) confidence = 0.65;

        respondJson(res, 200, {
          optionPrice: price,
          delta: greeks.delta,
          gamma: greeks.gamma,
          vega: greeks.vega,
          theta: greeks.theta,
          rho: greeks.rho,
          uncertainty,
          confidence,
          modelUsed: 'mock-bs-ensemble',
        });
      } catch (e) {
        respondError(res, 500, e.message || 'Server error');
      }
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/greeks-dl') {
    parseJsonBody(req, (err, data) => {
      if (err) return respondError(res, 400, 'Invalid JSON');
      const optionType = data.optionType || 'call';
      const S = Number(data.spotPrice || data.spot || 100);
      const K = Number(data.strikePrice || data.strike || 100);
      const T = Number(data.timeToMaturity || 0.25);
      const r = Number(data.riskFreeRate || 0.01);
      const sigma = Number(data.volatility || 0.2);
      const greeks = blackScholesGreeks(optionType, S, K, T, r, sigma);
      respondJson(res, 200, greeks);
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/batch-price-dl') {
    parseJsonBody(req, (err, data) => {
      if (err) return respondError(res, 400, 'Invalid JSON');
      const opts = data.options || data.requests || [];
      const results = opts.map((o) => {
        const optionType = o.optionType || 'call';
        const S = Number(o.spotPrice || o.spot || 100);
        const K = Number(o.strikePrice || o.strike || 100);
        const T = Number(o.timeToMaturity || 0.25);
        const r = Number(o.riskFreeRate || 0.01);
        const sigma = Number(o.volatility || 0.2);
        const price = blackScholes(optionType, S, K, T, r, sigma);
        const greeks = blackScholesGreeks(optionType, S, K, T, r, sigma);
        return {
          optionPrice: price,
          delta: greeks.delta,
          gamma: greeks.gamma,
          vega: greeks.vega,
          theta: greeks.theta,
          rho: greeks.rho,
          uncertainty: Math.max(0.005, Math.abs(price) * 0.01),
          confidence: 0.9,
          modelUsed: 'mock-bs-ensemble',
        };
      });
      respondJson(res, 200, { results });
    });
    return;
  }

  // Default: basic health
  if (req.method === 'GET' && req.url === '/health') {
    respondJson(res, 200, { status: 'ok', model: 'mock-bs-ensemble' });
    return;
  }

  respondError(res, 404, 'Not found');
});

function respondJson(res, statusCode, body) {
  const s = JSON.stringify(body);
  res.writeHead(statusCode, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(s) });
  res.end(s);
}

function respondError(res, statusCode, message) {
  respondJson(res, statusCode, { detail: message });
}

const PORT = process.env.PORT || 8001;
server.listen(PORT, () => {
  console.log(`Mock DL server listening on http://localhost:${PORT}`);
});
