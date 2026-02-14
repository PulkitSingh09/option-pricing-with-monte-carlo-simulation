/**
 * Option Pricer Service
 * - Extracts parameters from text (if provided)
 * - Performs lightweight sentiment analysis on unstructured text
 * - Adjusts volatility based on sentiment
 * - Runs GBM Monte Carlo (from lib/monte-carlo-gbm)
 * - Optionally calls Deep Learning pricing (lib/deep-learning-pricing) and blends results
 * - Computes Greeks and confidence intervals
 * - Returns human-friendly explanations of NLP impact and limitations
 */

import {
  simulateGBM,
  calculateOptionPrice,
  calculateGreeksFromPaths,
  MonteCarloResult,
} from '../lib/monte-carlo-gbm';

import {
  pricingWithDeepLearning,
  getGreeksFromDL,
  DLPricingRequest,
} from '../lib/deep-learning-pricing';

import {
  extractOptionParametersFromText,
  validateFinancialSense,
  OptionParameters,
} from '../lib/nlp-engine';

// Small utility to compute historical volatility from a price series
function historicalVolatility(prices: number[]): number {
  if (!prices || prices.length < 2) throw new Error('Need at least two prices to compute historical volatility');

  const returns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    returns.push(Math.log(prices[i] / prices[i - 1]));
  }

  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / returns.length;
  const dailyStd = Math.sqrt(variance);

  // Annualize (assume 252 trading days)
  return dailyStd * Math.sqrt(252);
}

// Lightweight sentiment analyzer returning score in [-1, 1]
function analyzeSentiment(texts: string[] | string | undefined): number {
  if (!texts) return 0;
  const content = Array.isArray(texts) ? texts.join(' ') : texts;
  const t = content.toLowerCase();

  const positive = [
    'up', 'gained', 'gain', 'positive', 'beat', 'beats', 'record', 'strong', 'bull', 'bullish', 'outperform', 'upgrade', 'surge', 'rally'
  ];
  const negative = [
    'down', 'fell', 'miss', 'missed', 'weak', 'bear', 'bearish', 'downgrade', 'drop', 'decline', 'slump', 'loss', 'volatility spike', 'crash'
  ];

  let score = 0;
  for (const p of positive) {
    const re = new RegExp(`\\b${p}\\b`, 'g');
    const matches = (t.match(re) || []).length;
    score += 0.5 * matches;
  }
  for (const n of negative) {
    const re = new RegExp(`\\b${n}\\b`, 'g');
    const matches = (t.match(re) || []).length;
    score -= 0.6 * matches;
  }

  // Punctuation intensity
  const exclamations = (t.match(/!/g) || []).length;
  score += 0.2 * exclamations;

  // Normalize to [-1,1]
  if (score === 0) return 0;
  const normalized = Math.tanh(score / 3); // smooth mapping
  return Math.max(-1, Math.min(1, normalized));
}

export interface PricerInput {
  optionType?: 'call' | 'put';
  spotPrice?: number;
  strikePrice?: number;
  timeToMaturity?: number; // years
  riskFreeRate?: number;
  volatility?: number; // annual
  historicalPrices?: number[]; // optional
  numPaths?: number;
  numSteps?: number;
  texts?: string[] | string; // unstructured text
  useDL?: boolean; // whether to attempt DL pricing
}

export interface PricerOutput {
  price: number;
  confidenceInterval: [number, number];
  greeks: {
    delta?: number;
    vega?: number;
    gamma?: number;
    theta?: number;
  };
  mc: {
    price: number;
    se: number;
    numPaths: number;
  };
  dl?: {
    price: number;
    confidenceScore: number;
    uncertainty?: number;
    modelUsed?: string;
  };
  sentimentScore: number;
  explanation: string;
  assumptions: string[];
}

export async function priceOption(input: PricerInput): Promise<PricerOutput> {
  // 1) If text present and some fields missing, try to extract
  let extracted: OptionParameters | undefined;
  if (input.texts) {
    const parsed = extractOptionParametersFromText(Array.isArray(input.texts) ? input.texts.join('\n') : input.texts);
    if (parsed.success && parsed.parameters) {
      extracted = parsed.parameters;
    }
  }

  // Merge inputs: explicit input overrides extracted
  const optionType = input.optionType || extracted?.optionType || 'call';
  const spotPrice = input.spotPrice ?? extracted?.spotPrice;
  const strikePrice = input.strikePrice ?? extracted?.strikePrice;
  const timeToMaturity = input.timeToMaturity ?? extracted?.timeToMaturity;
  const riskFreeRate = input.riskFreeRate ?? extracted?.riskFreeRate ?? 0.01;
  let volatility = input.volatility ?? extracted?.volatility;

  if (!volatility && input.historicalPrices && input.historicalPrices.length >= 2) {
    volatility = historicalVolatility(input.historicalPrices);
  }

  if (spotPrice == null || strikePrice == null || timeToMaturity == null || volatility == null) {
    throw new Error('Missing required pricing inputs (spot, strike, T or volatility). Provide structured inputs or text containing them.');
  }

  // 2) Sentiment analysis
  const sentimentScore = analyzeSentiment(input.texts);

  // 3) Adjust volatility based on sentiment
  // Negative sentiment -> increase vol; Positive -> slightly reduce vol
  const sentimentEffectFactor = 0.25; // 25% max adjustment for extreme sentiment
  const adjustedVolatility = Math.max(0.0001, volatility * (1 + sentimentEffectFactor * -sentimentScore));

  // Record assumptions
  const assumptions: string[] = [];
  assumptions.push(`Base volatility used: ${(volatility * 100).toFixed(2)}%`);
  if (adjustedVolatility !== volatility) {
    assumptions.push(`Volatility adjusted to ${(adjustedVolatility * 100).toFixed(2)}% based on sentiment (score ${sentimentScore.toFixed(2)})`);
  }

  // 4) Run Monte Carlo
  const numPaths = input.numPaths ?? 2000;
  const numSteps = input.numSteps ?? 100;

  const mc: MonteCarloResult = simulateGBM(
    spotPrice,
    strikePrice,
    timeToMaturity,
    riskFreeRate,
    adjustedVolatility,
    numPaths,
    numSteps
  );

  const mcPricing = calculateOptionPrice(mc.terminalPrices, strikePrice, optionType, riskFreeRate, timeToMaturity);

  // 5) Try DL pricing and blend
  let dlResult: { price: number; confidenceScore: number; uncertainty?: number; modelUsed?: string } | undefined;
  let blendedPrice = mcPricing.price;
  let combinedSE = mcPricing.standardError;

  if (input.useDL ?? true) {
    try {
      const dlReq: DLPricingRequest = {
        optionType,
        spotPrice,
        strikePrice,
        timeToMaturity,
        volatility: adjustedVolatility,
        riskFreeRate,
        returnUncertainty: true,
      };

      const dl = await pricingWithDeepLearning(dlReq);

      dlResult = {
        price: dl.optionPrice,
        confidenceScore: dl.confidence ?? 0.8,
        uncertainty: dl.uncertainty,
        modelUsed: dl.modelUsed,
      };

      // Weight by DL confidence (0-1). If DL uncertainty exists, derive a standard error
      const w = Math.max(0, Math.min(1, dl.confidence));

      let dlSE = dl.uncertainty ?? Math.abs(dl.optionPrice) * (1 - dl.confidence);

      // Combined price is convex combination
      blendedPrice = w * dl.optionPrice + (1 - w) * mcPricing.price;

      // Combine standard errors conservatively
      combinedSE = Math.sqrt((1 - w) ** 2 * mcPricing.standardError ** 2 + w ** 2 * dlSE ** 2);
    } catch (err) {
      // DL call failed - keep MC result and note in assumptions
      assumptions.push('Deep Learning pricing unavailable or failed; using Monte Carlo fallback');
    }
  }

  // 6) Greeks: prefer DL greeks (if available) otherwise estimate from paths
  let greeks = { delta: undefined as number | undefined, vega: undefined as number | undefined, gamma: undefined as number | undefined, theta: undefined as number | undefined };

  try {
    if (dlResult) {
      const dlGreeks = await getGreeksFromDL({
        optionType,
        spotPrice,
        strikePrice,
        timeToMaturity,
        volatility: adjustedVolatility,
        riskFreeRate,
      });

      // Use DL greeks but still keep MC fallback
      greeks.delta = dlGreeks.delta;
      greeks.vega = dlGreeks.vega;
      greeks.gamma = dlGreeks.gamma;
      greeks.theta = dlGreeks.theta;
    } else {
      const mcGreeks = calculateGreeksFromPaths(
        spotPrice,
        strikePrice,
        timeToMaturity,
        riskFreeRate,
        adjustedVolatility,
        optionType
      );

      greeks.delta = mcGreeks.delta;
      greeks.vega = mcGreeks.vega;
      greeks.gamma = mcGreeks.gamma;
      greeks.theta = mcGreeks.theta;
    }
  } catch (err) {
    assumptions.push('Unable to compute DL Greeks; used Monte Carlo finite-difference estimation');
    try {
      const mcGreeks = calculateGreeksFromPaths(
        spotPrice,
        strikePrice,
        timeToMaturity,
        riskFreeRate,
        adjustedVolatility,
        optionType
      );

      greeks.delta = mcGreeks.delta;
      greeks.vega = mcGreeks.vega;
      greeks.gamma = mcGreeks.gamma;
      greeks.theta = mcGreeks.theta;
    } catch (err2) {
      // leave undefined
    }
  }

  // 7) Confidence interval
  const ciLower = blendedPrice - 1.96 * combinedSE;
  const ciUpper = blendedPrice + 1.96 * combinedSE;

  // 8) Compose explanation
  const explanationParts: string[] = [];
  explanationParts.push(`Monte Carlo price (adjusted vol ${(
    adjustedVolatility * 100
  ).toFixed(2)}%): $${mcPricing.price.toFixed(4)} (SE=${mcPricing.standardError.toExponential(2)})`);
  if (dlResult) {
    explanationParts.push(`Deep Learning model (${dlResult.modelUsed || 'unknown'}) price: $${dlResult.price.toFixed(4)} (confidence=${(
      dlResult.confidenceScore * 100
    ).toFixed(1)}%)`);
    explanationParts.push(`Blended price (DL weight=${(dlResult.confidenceScore * 100).toFixed(0)}%): $${blendedPrice.toFixed(4)}`);
  } else {
    explanationParts.push('Deep Learning pricing not used or unavailable; result is pure Monte Carlo.');
  }

  explanationParts.push(`Sentiment analysis produced score ${sentimentScore.toFixed(2)} on [-1,1]. This was used to adjust volatility by up to ${(sentimentEffectFactor * 100).toFixed(0)}% (positive sentiment lowers vol, negative increases vol).`);

  const explanation = explanationParts.join('\n');

  // 9) Return structured output
  const output: PricerOutput = {
    price: parseFloat(blendedPrice.toFixed(6)),
    confidenceInterval: [parseFloat(ciLower.toFixed(6)), parseFloat(ciUpper.toFixed(6))],
    greeks: {
      delta: greeks.delta ? parseFloat(greeks.delta.toFixed(4)) : undefined,
      vega: greeks.vega ? parseFloat(greeks.vega.toFixed(4)) : undefined,
      gamma: greeks.gamma ? parseFloat(greeks.gamma.toFixed(6)) : undefined,
      theta: greeks.theta ? parseFloat(greeks.theta.toFixed(4)) : undefined,
    },
    mc: {
      price: parseFloat(mcPricing.price.toFixed(6)),
      se: parseFloat(mcPricing.standardError.toFixed(6)),
      numPaths: mc.metadata.numPaths,
    },
    dl: dlResult
      ? {
          price: parseFloat(dlResult.price.toFixed(6)),
          confidenceScore: parseFloat(dlResult.confidenceScore.toFixed(3)),
          uncertainty: dlResult.uncertainty,
          modelUsed: dlResult.modelUsed,
        }
      : undefined,
    sentimentScore: parseFloat(sentimentScore.toFixed(3)),
    explanation,
    assumptions,
  };

  return output;
}
