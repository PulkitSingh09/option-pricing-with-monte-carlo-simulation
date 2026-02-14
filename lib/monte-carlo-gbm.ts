'use strict';

/**
 * Geometric Brownian Motion (GBM) Monte Carlo Simulation Engine
 * 
 * Implements statistically correct Monte Carlo simulations for option pricing
 * based on the Geometric Brownian Motion model:
 * 
 * dS = μ*S*dt + σ*S*dW
 * 
 * Where:
 * - S: Asset price
 * - μ: Drift (expected return)
 * - σ: Volatility
 * - dW: Wiener process increment
 */

import * as math from 'mathjs';

/**
 * Statistical metrics for a single path at each time step
 */
export interface PathStatistics {
  step: number;
  time: number;
  mean: number;
  median: number;
  std: number;
  min: number;
  max: number;
  q1: number;
  q3: number;
  p05: number;
  p95: number;
  p01: number;
  p99: number;
}

/**
 * Complete Monte Carlo simulation result
 */
export interface MonteCarloResult {
  paths: number[][];
  statistics: PathStatistics[];
  terminalPrices: number[];
  expectedValue: number;
  standardError: number;
  confidence95: [number, number];
  skewness: number;
  kurtosis: number;
  metadata: {
    numPaths: number;
    numSteps: number;
    dt: number;
    seed?: number;
  };
}

/**
 * Box-Muller transform for generating standard normal random variables
 * More numerically stable than inverse transform method
 */
function boxMullerNormal(u1: number, u2: number): [number, number] {
  const r = Math.sqrt(-2 * Math.log(u1));
  const theta = 2 * Math.PI * u2;
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

/**
 * Seeded random number generator (LCG - Linear Congruential Generator)
 * Ensures reproducibility across runs
 */
class SeededRandom {
  private seed: number;
  private readonly a = 1664525;
  private readonly c = 1013904223;
  private readonly m = 2 ** 32;

  constructor(seed: number = Date.now()) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (this.a * this.seed + this.c) % this.m;
    return this.seed / this.m;
  }

  nextGaussian(): number {
    const u1 = this.next();
    const u2 = this.next();
    const [z1] = boxMullerNormal(u1, u2);
    return z1;
  }
}

/**
 * Calculate percentile from sorted array
 */
function percentile(sorted: number[], p: number): number {
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index % 1;

  if (lower === upper) return sorted[lower];
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

/**
 * Calculate statistical moments
 */
function calculateMoments(values: number[]): {
  mean: number;
  variance: number;
  skewness: number;
  kurtosis: number;
} {
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;

  const deviations = values.map((x) => x - mean);
  const variance =
    deviations.reduce((a, b) => a + b * b, 0) / n;

  const m3 = deviations.reduce((a, b) => a + b * b * b, 0) / n;
  const m4 = deviations.reduce((a, b) => a + b * b * b * b, 0) / n;

  const std = Math.sqrt(variance);
  const skewness = m3 / (std ** 3);
  const kurtosis = m4 / (variance ** 2) - 3; // Excess kurtosis

  return { mean, variance, skewness, kurtosis };
}

/**
 * Main Monte Carlo simulation engine
 * 
 * @param spotPrice Current asset price
 * @param strikePrice Strike price of option
 * @param timeToMaturity Time to maturity in years
 * @param riskFreeRate Risk-free interest rate
 * @param volatility Annualized volatility
 * @param numPaths Number of simulation paths
 * @param numSteps Number of time steps
 * @param seed Optional random seed for reproducibility
 * @returns Complete Monte Carlo simulation result
 */
export function simulateGBM(
  spotPrice: number,
  strikePrice: number,
  timeToMaturity: number,
  riskFreeRate: number,
  volatility: number,
  numPaths: number = 1000,
  numSteps: number = 100,
  seed?: number
): MonteCarloResult {
  // Validate inputs
  if (spotPrice <= 0) throw new Error('Spot price must be positive');
  if (volatility <= 0) throw new Error('Volatility must be positive');
  if (timeToMaturity <= 0) throw new Error('Time to maturity must be positive');
  if (numPaths < 100) throw new Error('At least 100 paths required');
  if (numSteps < 10) throw new Error('At least 10 steps required');

  const dt = timeToMaturity / numSteps;
  const sqrtDt = Math.sqrt(dt);
  
  // Under risk-neutral measure, drift is r (not μ)
  const drift = riskFreeRate - 0.5 * volatility * volatility;
  const diffusion = volatility * sqrtDt;

  // Initialize random number generator
  const rng = new SeededRandom(seed);

  // Storage for all paths and terminal prices
  const paths: number[][] = Array(numPaths);
  const terminalPrices: number[] = [];

  // Generate all paths
  for (let pathIdx = 0; pathIdx < numPaths; pathIdx++) {
    const path = new Array(numSteps + 1);
    path[0] = spotPrice;

    for (let step = 1; step <= numSteps; step++) {
      const z = rng.nextGaussian();
      path[step] = path[step - 1] * Math.exp(drift * dt + diffusion * z);
    }

    paths[pathIdx] = path;
    terminalPrices.push(path[numSteps]);
  }

  // Calculate statistics at each time step
  const statistics: PathStatistics[] = [];
  const sortedTerminal = [...terminalPrices].sort((a, b) => a - b);

  for (let step = 0; step <= numSteps; step++) {
    const stepValues = paths.map((p) => p[step]).sort((a, b) => a - b);

    const mean = stepValues.reduce((a, b) => a + b, 0) / stepValues.length;
    const variance =
      stepValues.reduce((a, b) => a + (b - mean) ** 2, 0) / stepValues.length;
    const std = Math.sqrt(variance);
    const median = percentile(stepValues, 50);

    statistics.push({
      step,
      time: step * dt,
      mean,
      median,
      std,
      min: stepValues[0],
      max: stepValues[stepValues.length - 1],
      q1: percentile(stepValues, 25),
      q3: percentile(stepValues, 75),
      p05: percentile(stepValues, 5),
      p95: percentile(stepValues, 95),
      p01: percentile(stepValues, 1),
      p99: percentile(stepValues, 99),
    });
  }

  // Calculate terminal statistics
  const expectedValue = terminalPrices.reduce((a, b) => a + b, 0) / numPaths;
  const variance =
    terminalPrices.reduce((a, b) => a + (b - expectedValue) ** 2, 0) / numPaths;
  const std = Math.sqrt(variance);
  const standardError = std / Math.sqrt(numPaths);
  const confidence95: [number, number] = [
    expectedValue - 1.96 * standardError,
    expectedValue + 1.96 * standardError,
  ];

  // Calculate skewness and kurtosis
  const { skewness, kurtosis } = calculateMoments(terminalPrices);

  return {
    paths,
    statistics,
    terminalPrices,
    expectedValue,
    standardError,
    confidence95,
    skewness,
    kurtosis,
    metadata: {
      numPaths,
      numSteps,
      dt,
      seed,
    },
  };
}

/**
 * Calculate option price from simulated paths
 */
export function calculateOptionPrice(
  terminalPrices: number[],
  strikePrice: number,
  optionType: 'call' | 'put',
  riskFreeRate: number,
  timeToMaturity: number
): {
  price: number;
  standardError: number;
  confidence95: [number, number];
} {
  // Calculate payoff at maturity
  const payoffs = terminalPrices.map((price) => {
    if (optionType === 'call') {
      return Math.max(price - strikePrice, 0);
    } else {
      return Math.max(strikePrice - price, 0);
    }
  });

  // Discount back to present value
  const discountFactor = Math.exp(-riskFreeRate * timeToMaturity);
  const discountedPayoffs = payoffs.map((p) => p * discountFactor);

  // Calculate statistics
  const price =
    discountedPayoffs.reduce((a, b) => a + b, 0) / discountedPayoffs.length;
  const variance =
    discountedPayoffs.reduce((a, b) => a + (b - price) ** 2, 0) /
    discountedPayoffs.length;
  const std = Math.sqrt(variance);
  const standardError = std / Math.sqrt(discountedPayoffs.length);

  const confidence95: [number, number] = [
    price - 1.96 * standardError,
    price + 1.96 * standardError,
  ];

  return {
    price,
    standardError,
    confidence95,
  };
}

/**
 * Generate Greeks using finite differences from paths
 */
export function calculateGreeksFromPaths(
  spotPrice: number,
  strikePrice: number,
  timeToMaturity: number,
  riskFreeRate: number,
  volatility: number,
  optionType: 'call' | 'put',
  bump: number = 0.01
): {
  delta: number;
  gamma: number;
  vega: number;
  theta: number;
} {
  // Base case
  const baseResult = simulateGBM(
    spotPrice,
    strikePrice,
    timeToMaturity,
    riskFreeRate,
    volatility,
    500,
    50
  );
  const basePrice = calculateOptionPrice(
    baseResult.terminalPrices,
    strikePrice,
    optionType,
    riskFreeRate,
    timeToMaturity
  ).price;

  // Delta: sensitivity to spot price
  const upSpot = simulateGBM(
    spotPrice + bump,
    strikePrice,
    timeToMaturity,
    riskFreeRate,
    volatility,
    500,
    50
  );
  const upPrice = calculateOptionPrice(
    upSpot.terminalPrices,
    strikePrice,
    optionType,
    riskFreeRate,
    timeToMaturity
  ).price;

  const downSpot = simulateGBM(
    spotPrice - bump,
    strikePrice,
    timeToMaturity,
    riskFreeRate,
    volatility,
    500,
    50
  );
  const downPrice = calculateOptionPrice(
    downSpot.terminalPrices,
    strikePrice,
    optionType,
    riskFreeRate,
    timeToMaturity
  ).price;

  const delta = (upPrice - downPrice) / (2 * bump);
  const gamma = (upPrice - 2 * basePrice + downPrice) / (bump * bump);

  // Vega: sensitivity to volatility
  const upVol = simulateGBM(
    spotPrice,
    strikePrice,
    timeToMaturity,
    riskFreeRate,
    volatility + bump,
    500,
    50
  );
  const upVolPrice = calculateOptionPrice(
    upVol.terminalPrices,
    strikePrice,
    optionType,
    riskFreeRate,
    timeToMaturity
  ).price;

  const downVol = simulateGBM(
    spotPrice,
    strikePrice,
    timeToMaturity,
    riskFreeRate,
    volatility - bump,
    500,
    50
  );
  const downVolPrice = calculateOptionPrice(
    downVol.terminalPrices,
    strikePrice,
    optionType,
    riskFreeRate,
    timeToMaturity
  ).price;

  const vega = (upVolPrice - downVolPrice) / (2 * bump * 100); // Per 1% volatility

  // Theta: sensitivity to time decay
  const timeDecay = Math.min(timeToMaturity * 0.01, 0.01); // 1% or 1 day
  const upTime = simulateGBM(
    spotPrice,
    strikePrice,
    timeToMaturity - timeDecay,
    riskFreeRate,
    volatility,
    500,
    50
  );
  const upTimePrice = calculateOptionPrice(
    upTime.terminalPrices,
    strikePrice,
    optionType,
    riskFreeRate,
    timeToMaturity - timeDecay
  ).price;

  const theta = (upTimePrice - basePrice) / timeDecay; // Per day

  return {
    delta: parseFloat(delta.toFixed(4)),
    gamma: parseFloat(gamma.toFixed(6)),
    vega: parseFloat(vega.toFixed(4)),
    theta: parseFloat(theta.toFixed(4)),
  };
}

/**
 * Convergence analysis: test accuracy at different simulation sizes
 */
export function convergenceAnalysis(
  spotPrice: number,
  strikePrice: number,
  timeToMaturity: number,
  riskFreeRate: number,
  volatility: number,
  optionType: 'call' | 'put'
): Array<{
  numPaths: number;
  price: number;
  standardError: number;
  ci95: [number, number];
}> {
  const results = [];
  const pathCounts = [100, 250, 500, 1000, 2500, 5000, 10000];

  for (const numPaths of pathCounts) {
    const mc = simulateGBM(
      spotPrice,
      strikePrice,
      timeToMaturity,
      riskFreeRate,
      volatility,
      numPaths,
      50
    );
    const pricing = calculateOptionPrice(
      mc.terminalPrices,
      strikePrice,
      optionType,
      riskFreeRate,
      timeToMaturity
    );

    results.push({
      numPaths,
      price: pricing.price,
      standardError: pricing.standardError,
      ci95: pricing.confidence95,
    });
  }

  return results;
}
