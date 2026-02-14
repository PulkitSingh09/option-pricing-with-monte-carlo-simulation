/**
 * Model Governance & Confidence Routing
 *
 * This module implements intelligent model selection based on:
 * - Input parameter confidence (how reliably we can price this option)
 * - Model confidence scores (how confident each model is)
 * - Trade-off analysis (accuracy vs. speed requirements)
 *
 * Philosophy: Provide highest quality pricing while being transparent about limitations
 */

export interface ConfidenceMetrics {
  inputConfidence: number; // 0-1: How well-defined is the input?
  modelConfidence: number; // 0-1: How confident is the model?
  methodRecommendation: 'dl' | 'mc' | 'ensemble'; // Which method to use
  warnings: string[]; // User-facing warnings
  assumptions: string[]; // Key assumptions being made
}

export interface PricingGovernanceConfig {
  enableConfidenceRouting: boolean;
  dlConfidenceThreshold: number; // Use DL if confidence > this
  mcConfidenceThreshold: number; // Use MC if confidence > this
  enableEnsemble: boolean; // Use multiple methods for validation
  maxLatency: number; // Max acceptable latency in ms
}

export const DEFAULT_GOVERNANCE_CONFIG: PricingGovernanceConfig = {
  enableConfidenceRouting: true,
  dlConfidenceThreshold: 0.75,
  mcConfidenceThreshold: 0.65,
  enableEnsemble: true,
  maxLatency: 2000, // 2 second SLA for batch pricing
};

/**
 * Calculate input confidence based on parameter validity and reasonableness
 */
export function calculateInputConfidence(
  spot: number,
  strike: number,
  timeToMaturity: number,
  volatility: number,
  rate: number
): { confidence: number; issues: string[] } {
  const issues: string[] = [];
  let confidence = 1.0;

  // Check spot and strike prices
  if (spot <= 0 || strike <= 0) {
    issues.push('Spot and strike prices must be positive');
    confidence -= 0.3;
  }

  // Check moneyness (extreme moneyness = lower confidence)
  const moneyness = spot / strike;
  if (moneyness < 0.5 || moneyness > 2.0) {
    issues.push(`Extreme moneyness (${moneyness.toFixed(2)}): Deep OTM/ITM options have higher pricing uncertainty`);
    confidence -= 0.15;
  }

  // Check time to maturity
  if (timeToMaturity <= 0 || timeToMaturity > 10) {
    issues.push('Time to maturity should be between 0 and 10 years');
    confidence -= 0.2;
  }

  // Very short expiration - gamma risk and discrete pricing effects
  if (timeToMaturity < 1 / 365) {
    // Less than 1 day
    issues.push('Options expiring within 1 day: Extreme gamma risk, use with caution');
    confidence -= 0.25;
  }

  // Check volatility (should be 5% to 200%)
  if (volatility <= 0.01 || volatility > 2.0) {
    issues.push(`Unusual volatility (${(volatility * 100).toFixed(1)}%): Model trained on typical regimes`);
    confidence -= 0.2;
  }

  // Validate interest rate (should be -5% to 15%)
  if (rate < -0.05 || rate > 0.15) {
    issues.push(`Unusual interest rate (${(rate * 100).toFixed(1)}%): Outside typical ranges`);
    confidence -= 0.15;
  }

  // Black-Scholes assumes European options with no early exercise
  // This is OK for calls (rarely exercised early), but less ideal for puts
  issues.push('Note: Black-Scholes assumes European-style options (no early exercise)');

  return {
    confidence: Math.max(0, Math.min(1, confidence)),
    issues,
  };
}

/**
 * Calculate model-specific confidence scores
 */
export function calculateModelConfidence(
  spot: number,
  strike: number,
  timeToMaturity: number,
  volatility: number,
  rate: number
): { dl: number; mc: number; bs: number } {
  let dlConfidence = 0.85; // DL starts high due to ensemble training
  let mcConfidence = 0.9; // MC is unbiased but has statistical variance
  let bsConfidence = 0.95; // BS is analytical, highest confidence in its assumptions

  // Deep Learning: Lower confidence for extrapolation scenarios
  const moneyness = spot / strike;

  // DL extrapolation risk
  if (moneyness < 0.7 || moneyness > 1.3) {
    dlConfidence -= 0.1; // Less training data at extremes
  }

  // DL performs worse with very high/low volatility
  if (volatility < 0.05 || volatility > 0.5) {
    dlConfidence -= 0.05;
  }

  // DL performs worse near expiration (high gamma)
  if (timeToMaturity < 0.01) {
    // Less than ~3.65 days
    dlConfidence -= 0.15;
  }

  // MC: Always reliable but statistical variance
  // MC std error = O(1/sqrt(N)), so with 1000 paths typical error ~1%
  // Adjust based on confidence interval width
  mcConfidence = 0.9 - Math.max(0, 0.1 * Math.log(timeToMaturity + 1) / Math.log(10)); // Slightly lower for short-dated

  // BS: Lower confidence when assumptions violated
  // Assumes no dividends, European exercise, constant vol/rate
  // Moneyness doesn't affect BS confidence, but parameter reasonableness does
  if (Math.abs(rate) > 0.1) {
    bsConfidence -= 0.05; // Non-standard rates reduce applicability
  }

  if (volatility > 0.4) {
    bsConfidence -= 0.03; // High vol scenarios less stable
  }

  return {
    dl: Math.max(0, Math.min(1, dlConfidence)),
    mc: Math.max(0, Math.min(1, mcConfidence)),
    bs: Math.max(0, Math.min(1, bsConfidence)),
  };
}

/**
 * Main governance function: Recommend method and warnings
 */
export function evaluatePricingGovernance(
  spot: number,
  strike: number,
  timeToMaturity: number,
  volatility: number,
  rate: number,
  config: PricingGovernanceConfig = DEFAULT_GOVERNANCE_CONFIG
): ConfidenceMetrics {
  const inputConfidenceResult = calculateInputConfidence(spot, strike, timeToMaturity, volatility, rate);
  const modelConfidences = calculateModelConfidence(spot, strike, timeToMaturity, volatility, rate);

  const warnings: string[] = [];
  const assumptions: string[] = [];

  // Add input confidence issues as warnings
  warnings.push(...inputConfidenceResult.issues);

  // Add Black-Scholes assumption warnings
  assumptions.push('Assumes European-style options (no early exercise)');
  assumptions.push('Assumes no dividend payments');
  assumptions.push('Assumes constant volatility and interest rates');
  assumptions.push('Assumes no transaction costs or bid-ask spreads');
  assumptions.push('Assumes log-normal distribution of returns');

  // Router logic
  let methodRecommendation: 'dl' | 'mc' | 'ensemble' = 'ensemble'; // Default to ensemble

  if (
    config.enableConfidenceRouting &&
    inputConfidenceResult.confidence > 0.7 &&
    modelConfidences.dl > config.dlConfidenceThreshold
  ) {
    // High confidence scenario: use fast DL
    methodRecommendation = 'dl';
  } else if (
    config.enableConfidenceRouting &&
    modelConfidences.mc > config.mcConfidenceThreshold
  ) {
    // Medium confidence: use stable MC
    methodRecommendation = 'mc';
  } else {
    // Low confidence or extreme parameters: use ensemble with warnings
    methodRecommendation = 'ensemble';
    warnings.push('⚠️ Low confidence scenario detected: Using ensemble method for validation');
  }

  // Add specific model warnings
  if (modelConfidences.dl < 0.7) {
    warnings.push(`Deep Learning confidence low (${(modelConfidences.dl * 100).toFixed(0)}%): Consider Monte Carlo alternative`);
  }

  if (modelConfidences.bs < 0.9) {
    warnings.push(`Black-Scholes confidence reduced due to parameter extremes: ${(modelConfidences.bs * 100).toFixed(0)}%`);
  }

  // Extreme parameter warnings
  const moneyness = spot / strike;
  if (moneyness < 0.5 || moneyness > 2.0) {
    warnings.push('⚠️ Extreme moneyness: Pricing uncertainty elevated, verify model predictions');
  }

  if (timeToMaturity < 0.01) {
    warnings.push('⚠️ Near expiration: Gamma risk extreme, discrete price movements likely');
  }

  return {
    inputConfidence: inputConfidenceResult.confidence,
    modelConfidence: Math.max(modelConfidences.dl, modelConfidences.mc, modelConfidences.bs),
    methodRecommendation,
    warnings: [...new Set(warnings)], // Remove duplicates
    assumptions,
  };
}

/**
 * Format governance metrics for user display
 */
export function formatGovernanceForDisplay(metrics: ConfidenceMetrics): {
  confidenceScore: string;
  recommendedMethod: string;
  warnings: string[];
  disclaimers: string[];
} {
  const confidenceScore = `${(metrics.modelConfidence * 100).toFixed(0)}%`;

  const methodLabels = {
    dl: 'Deep Learning (Fast)',
    mc: 'Monte Carlo (Rigorous)',
    ensemble: 'Ensemble (Conservative)',
  };

  return {
    confidenceScore,
    recommendedMethod: methodLabels[metrics.methodRecommendation],
    warnings: metrics.warnings.map((w) => {
      // Format warnings with severity indicators
      if (w.includes('⚠️')) return w;
      if (w.includes('extrapolation') || w.includes('uncertainty')) return `⚠️ ${w}`;
      if (w.includes('Note:')) return `ℹ️ ${w}`;
      return w;
    }),
    disclaimers: metrics.assumptions.map((a) => `• ${a}`),
  };
}

/**
 * Risk disclosure statement
 */
export function generateRiskDisclosure(metrics: ConfidenceMetrics): string {
  const riskLevel =
    metrics.modelConfidence > 0.85
      ? 'LOW'
      : metrics.modelConfidence > 0.70
        ? 'MEDIUM'
        : 'HIGH';

  return `
PRICING RISK DISCLOSURE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Model Confidence: ${(metrics.modelConfidence * 100).toFixed(0)}%
Risk Level: ${riskLevel}
Method: ${metrics.methodRecommendation.toUpperCase()}

${metrics.warnings.length > 0 ? `Warnings:\n${metrics.warnings.map((w) => `• ${w}`).join('\n')}\n` : ''}

This pricing is provided for informational purposes only. It does not constitute
an offer to buy or sell securities. Actual market prices may differ materially.
Past performance does not guarantee future results.
  `.trim();
}
