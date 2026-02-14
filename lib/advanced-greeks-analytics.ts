/**
 * Advanced Greeks & Risk Analytics
 * Comprehensive risk analysis and Greek calculations for option strategies
 */

export interface GreeksValues {
  delta: number;
  gamma: number;
  vega: number;
  theta: number;
  rho: number;
}

export interface RiskMetrics {
  valueAtRisk_95: number; // VaR at 95% confidence
  expectedShortfall: number; // CVaR
  maxLoss: number;
  maxGain: number;
  breakEvenPoints: number[];
  keyRateDuration: number;
}

export interface VolatilitySensitivity {
  ivRange: number[];
  priceChange: number[];
  vegaAccumulation: number;
}

/**
 * Calculate comprehensive Greeks using Black-Scholes framework
 */
export function calculateBlackScholesGreeks(
  S: number, // Spot price
  K: number, // Strike price
  T: number, // Time to maturity (years)
  r: number, // Risk-free rate
  sigma: number, // Volatility (annualized)
  optionType: 'call' | 'put' = 'call'
): GreeksValues {
  // Validate inputs
  if (S <= 0 || K <= 0 || T <= 0 || sigma <= 0) {
    throw new Error('Invalid input parameters for Black-Scholes calculation');
  }

  const d1 = (Math.log(S / K) + (r + (sigma * sigma) / 2) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);

  const N_d1 = cumulativeNormalDistribution(d1);
  const N_d2 = cumulativeNormalDistribution(d2);
  const n_d1 = normalPDF(d1); // Standard normal PDF

  const delta = optionType === 'call' ? N_d1 : N_d1 - 1;
  const gamma = n_d1 / (S * sigma * Math.sqrt(T));
  const vega = (S * n_d1 * Math.sqrt(T)) / 100; // Per 1% change in volatility
  const theta = optionType === 'call' ? (-S * n_d1 * sigma) / (2 * Math.sqrt(T)) - r * K * Math.exp(-r * T) * N_d2 : (-S * n_d1 * sigma) / (2 * Math.sqrt(T)) + r * K * Math.exp(-r * T) * (1 - N_d2);
  const rho = optionType === 'call' ? (K * T * Math.exp(-r * T) * N_d2) / 100 : (-K * T * Math.exp(-r * T) * (1 - N_d2)) / 100;

  return {
    delta: Math.round(delta * 10000) / 10000,
    gamma: Math.round(gamma * 10000) / 10000,
    vega: Math.round(vega * 10000) / 10000,
    theta: Math.round(theta * 10000) / 10000,
    rho: Math.round(rho * 10000) / 10000,
  };
}

/**
 * Calculate second-order Greeks for advanced risk analysis
 */
export function calculateSecondOrderGreeks(
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  optionType: 'call' | 'put' = 'call'
): {
  volga: number; // Vega's sensitivity to volatility
  vanna: number; // Cross-gamma of delta and volatility
  charm: number; // Delta decay
  color: number; // Gamma decay
} {
  const d1 = (Math.log(S / K) + (r + (sigma * sigma) / 2) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);
  const n_d1 = normalPDF(d1);
  const sqrtT = Math.sqrt(T);

  // Volga: ∂²Price/∂σ²
  const volga = (S * n_d1 * sqrtT * d1 * d2) / (sigma * 100 * 100);

  // Vanna: ∂²Price/∂S∂σ
  const vanna = (-n_d1 * d2) / (sigma * 100);

  // Charm: ∂Delta/∂T (Delta decay)
  const charm = -(n_d1 * (d1 / (2 * T))) / sqrtT;

  // Color: ∂Gamma/∂T (Gamma decay)
  const color = -(n_d1 * (r + (d1 * d1) / (2 * T))) / (2 * S * sigma * sqrtT) / (365 * 100);

  return {
    volga: Math.round(volga * 10000) / 10000,
    vanna: Math.round(vanna * 10000) / 10000,
    charm: Math.round(charm * 10000) / 10000,
    color: Math.round(color * 10000) / 10000,
  };
}

/**
 * Calculate Value at Risk (VaR) using Monte Carlo simulation results
 */
export function calculateVaR(
  pnlDistribution: number[], // Array of simulated P&L values
  confidenceLevel: number = 0.95
): number {
  const sorted = [...pnlDistribution].sort((a, b) => a - b);
  const index = Math.ceil((1 - confidenceLevel) * sorted.length);
  return Math.abs(sorted[index]);
}

/**
 * Calculate Conditional Value at Risk (Expected Shortfall)
 */
export function calculateCVaR(
  pnlDistribution: number[],
  confidenceLevel: number = 0.95
): number {
  const sorted = [...pnlDistribution].sort((a, b) => a - b);
  const index = Math.ceil((1 - confidenceLevel) * sorted.length);
  const tail = sorted.slice(0, index);
  return tail.reduce((a, b) => a + b, 0) / tail.length;
}

/**
 * Calculate break-even points for an option position
 */
export function calculateBreakEvenPoints(
  optionPrice: number,
  strikePrice: number,
  optionType: 'call' | 'put'
): number[] {
  if (optionType === 'call') {
    return [strikePrice + optionPrice];
  } else {
    return [strikePrice - optionPrice];
  }
}

/**
 * Calculate max profit and loss for different strategies
 */
export function calculateProfitLossLimits(
  optionPrice: number,
  strikePrice: number,
  optionType: 'call' | 'put'
): {
  maxLoss: number;
  maxGain: number | 'unlimited';
} {
  if (optionType === 'call') {
    return {
      maxLoss: optionPrice, // Premium paid
      maxGain: 'unlimited', // Theoretically unlimited upside
    };
  } else {
    return {
      maxLoss: optionPrice, // Premium paid
      maxGain: strikePrice - optionPrice, // Max gain if stock goes to zero
    };
  }
}

/**
 * Analyze Greeks behavior across price range
 */
export function analyzeGreeksAcrossPriceRange(
  S0: number, // Initial spot price
  K: number,
  T: number,
  r: number,
  sigma: number,
  optionType: 'call' | 'put' = 'call',
  steps: number = 50
): Array<{
  price: number;
  delta: number;
  gamma: number;
  vega: number;
  theta: number;
  rho: number;
}> {
  const range = [];
  const minPrice = S0 * 0.7;
  const maxPrice = S0 * 1.3;
  const step = (maxPrice - minPrice) / steps;

  for (let i = 0; i <= steps; i++) {
    const S = minPrice + i * step;
    const greeks = calculateBlackScholesGreeks(S, K, T, r, sigma, optionType);
    range.push({
      price: Math.round(S * 100) / 100,
      ...greeks,
    });
  }

  return range;
}

/**
 * Analyze volatility impact on option price
 */
export function analyzeVolatilityImpact(
  S: number,
  K: number,
  T: number,
  r: number,
  baseVol: number,
  optionType: 'call' | 'put' = 'call',
  volSteps: number = 20
): Array<{
  volatility: number;
  price: number;
  vega: number;
}> {
  const results = [];
  const minVol = Math.max(0.01, baseVol * 0.5);
  const maxVol = baseVol * 2;
  const step = (maxVol - minVol) / volSteps;

  for (let i = 0; i <= volSteps; i++) {
    const vol = minVol + i * step;
    const greeks = calculateBlackScholesGreeks(S, K, T, r, vol, optionType);
    const price = calculateBlackScholesPrice(S, K, T, r, vol, optionType);

    results.push({
      volatility: Math.round(vol * 10000) / 10000,
      price: Math.round(price * 100) / 100,
      vega: greeks.vega,
    });
  }

  return results;
}

/**
 * Calculate option price using Black-Scholes formula
 */
export function calculateBlackScholesPrice(
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  optionType: 'call' | 'put' = 'call'
): number {
  const d1 = (Math.log(S / K) + (r + (sigma * sigma) / 2) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);

  const N_d1 = cumulativeNormalDistribution(d1);
  const N_d2 = cumulativeNormalDistribution(d2);

  if (optionType === 'call') {
    return S * N_d1 - K * Math.exp(-r * T) * N_d2;
  } else {
    return K * Math.exp(-r * T) * (1 - N_d2) - S * (1 - N_d1);
  }
}

/**
 * Assess Greeks health (risk profile)
 */
export function assessGreeksHealth(greeks: GreeksValues): {
  overallRiskLevel: 'low' | 'medium' | 'high';
  concerns: string[];
  recommendations: string[];
} {
  const concerns: string[] = [];
  const recommendations: string[] = [];
  let riskScore = 0;

  // Analyze Delta (directional exposure)
  if (Math.abs(greeks.delta) > 0.8) {
    concerns.push('High directional exposure. Consider delta hedging.');
    riskScore += 2;
  }

  // Analyze Gamma (delta acceleration)
  if (greeks.gamma > 0.05) {
    concerns.push('High gamma. Position is sensitive to price moves.');
    recommendations.push('Monitor for sharp market movements.');
  }

  // Analyze Vega (volatility exposure)
  if (Math.abs(greeks.vega) > 0.3) {
    concerns.push('Significant volatility exposure.');
    riskScore += 1;
    if (greeks.vega > 0) {
      recommendations.push('Long volatility position - benefits from rising IV.');
    } else {
      recommendations.push('Short volatility position - profits from declining IV.');
    }
  }

  // Analyze Theta (time decay)
  if (greeks.theta < -0.1) {
    concerns.push('Rapid time decay. Position loses value daily.');
    riskScore += 1;
  }

  // Analyze Rho (interest rate risk)
  if (Math.abs(greeks.rho) > 0.2) {
    recommendations.push('Monitor interest rate movements.');
  }

  const overallRiskLevel = riskScore > 3 ? 'high' : riskScore > 1 ? 'medium' : 'low';

  return {
    overallRiskLevel,
    concerns,
    recommendations,
  };
}

// Helper functions
function cumulativeNormalDistribution(x: number): number {
  // Approximation of standard normal CDF using error function
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x) / Math.sqrt(2);
  const t = 1 / (1 + p * x);
  const y =
    1 -
    (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x));
  return 0.5 * (1 + sign * y);
}

function normalPDF(x: number): number {
  return (1 / Math.sqrt(2 * Math.PI)) * Math.exp((-x * x) / 2);
}
