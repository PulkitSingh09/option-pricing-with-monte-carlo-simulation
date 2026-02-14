/**
 * NLP Engine for Option Pricing
 * Handles natural language parsing, validation, and intelligent extraction
 */

import { z } from 'zod';

export interface OptionParameters {
  optionType: 'call' | 'put';
  spotPrice: number;
  strikePrice: number;
  timeToMaturity: number;
  volatility: number;
  riskFreeRate: number;
  underlyingAsset?: string;
  confidence: number;
  extractedFields: string[];
  warnings: string[];
}

export interface NLPParsingResult {
  success: boolean;
  parameters?: OptionParameters;
  validationErrors: string[];
  suggestions: string[];
  rawExtraction?: Record<string, any>;
  // For convenience the extractor sometimes returns these at the top-level
  extractedFields?: string[];
  warnings?: string[];
}

// Validation schemas
const optionParametersSchema = z.object({
  optionType: z.enum(['call', 'put']),
  spotPrice: z.number().positive(),
  strikePrice: z.number().positive(),
  timeToMaturity: z.number().positive(),
  volatility: z.number().min(0.01).max(2),
  riskFreeRate: z.number().min(-0.05).max(0.1),
});

/**
 * Extract option parameters from raw text using pattern matching and heuristics
 * This works client-side without requiring LLM calls
 */
export function extractOptionParametersFromText(text: string): NLPParsingResult {
  const warnings: string[] = [];
  const extractedFields: string[] = [];
  const rawExtraction: Record<string, any> = {};

  let optionType: 'call' | 'put' | null = null;
  let spotPrice: number | null = null;
  let strikePrice: number | null = null;
  let timeToMaturity: number | null = null;
  let volatility: number | null = null;
  let riskFreeRate: number = 0.05; // Default rate
  let underlyingAsset: string | null = null;

  const lowerText = text.toLowerCase();
  const numberPattern = /(\d+\.?\d*)/g;

  // Extract option type
  if (lowerText.includes('call')) {
    optionType = 'call';
    extractedFields.push('optionType');
  } else if (lowerText.includes('put')) {
    optionType = 'put';
    extractedFields.push('optionType');
  } else {
    warnings.push('Option type not specified. Assuming CALL option.');
    optionType = 'call';
  }

  // Extract underlying asset
  const assetMatch = text.match(/(?:on|for|underlying:?)\s+([A-Z]{1,5})(?:\s|$|,)/i);
  if (assetMatch) {
    underlyingAsset = assetMatch[1].toUpperCase();
    extractedFields.push('underlyingAsset');
    rawExtraction.underlyingAsset = underlyingAsset;
  }

  // Extract spot price (current/current price/spot)
  const spotMatch = text.match(
    /(?:spot|current|stock|underlying)\s+(?:price|at|=|:)?\s*(\d+\.?\d*)/i
  );
  if (spotMatch) {
    spotPrice = parseFloat(spotMatch[1]);
    extractedFields.push('spotPrice');
    rawExtraction.spotPrice = spotPrice;
  }

  // Extract strike price
  const strikeMatch = text.match(
    /(?:strike|strike\s+price|exercise|strike\s+at)\s+(?:=|:)?\s*(\d+\.?\d*)/i
  );
  if (strikeMatch) {
    strikePrice = parseFloat(strikeMatch[1]);
    extractedFields.push('strikePrice');
    rawExtraction.strikePrice = strikePrice;
  }

  // Extract time to maturity (in days, months, years)
  const timeMatch = text.match(
    /(\d+\.?\d*)\s*(day|week|month|year|d|w|m|y)s?(?:\s+to\s+)?(?:maturity|expiration|expiry)/i
  );
  if (timeMatch) {
    const amount = parseFloat(timeMatch[1]);
    const unit = timeMatch[2].toLowerCase();
    const dayMultipliers: Record<string, number> = {
      d: 1,
      day: 1,
      w: 7,
      week: 7,
      m: 30,
      month: 30,
      y: 365,
      year: 365,
    };
    timeToMaturity = (amount * (dayMultipliers[unit] || 30)) / 365;
    extractedFields.push('timeToMaturity');
    rawExtraction.timeToMaturity = { days: amount * (dayMultipliers[unit] || 30), years: timeToMaturity };
  }

  // Extract volatility (annualized percentage or decimal)
  const volMatch = text.match(
    /(?:volatility|vol|σ|sigma|iv|implied\s+vol)\s*(?:=|:)?\s*(\d+\.?\d*)%?/i
  );
  if (volMatch) {
    let vol = parseFloat(volMatch[1]);
    // Convert percentage to decimal if likely percentage
    if (vol > 1) {
      vol = vol / 100;
      warnings.push(`Volatility interpreted as ${(vol * 100).toFixed(1)}%`);
    }
    volatility = Math.min(vol, 2); // Cap at 200%
    extractedFields.push('volatility');
    rawExtraction.volatility = volatility;
  }

  // Extract risk-free rate
  const rateMatch = text.match(
    /(?:rate|r|risk-free|risk\s+free)\s*(?:=|:)?\s*(\d+\.?\d*)%?/i
  );
  if (rateMatch) {
    let rate = parseFloat(rateMatch[1]);
    if (rate > 0.1) {
      rate = rate / 100;
    }
    riskFreeRate = rate;
    extractedFields.push('riskFreeRate');
    rawExtraction.riskFreeRate = riskFreeRate;
  }

  // Validate required fields
  const validationErrors: string[] = [];
  if (spotPrice === null) validationErrors.push('Spot price is required');
  if (strikePrice === null) validationErrors.push('Strike price is required');
  if (timeToMaturity === null) validationErrors.push('Time to maturity is required');
  if (volatility === null) validationErrors.push('Volatility is required');

  // Generate suggestions if fields are missing
  const suggestions: string[] = [];
  if (extractedFields.length < 4) {
    suggestions.push('Try specifying: "1-month call option on SPY with spot $450, strike $460, volatility 25%"');
  }

  if (validationErrors.length > 0) {
    return {
      success: false,
      validationErrors,
      suggestions,
      rawExtraction,
      extractedFields,
    };
  }

  try {
    const parsed = optionParametersSchema.parse({
      optionType,
      spotPrice,
      strikePrice,
      timeToMaturity,
      volatility,
      riskFreeRate,
    });

    // Calculate confidence score based on extracted fields
    const confidenceScore = Math.min(1, extractedFields.length / 6);

    const finalParameters: OptionParameters = {
      optionType: parsed.optionType,
      spotPrice: parsed.spotPrice,
      strikePrice: parsed.strikePrice,
      timeToMaturity: parsed.timeToMaturity,
      volatility: parsed.volatility,
      riskFreeRate: parsed.riskFreeRate,
      underlyingAsset: underlyingAsset || 'Unknown',
      confidence: confidenceScore,
      extractedFields,
      warnings,
    };

    return {
      success: true,
      parameters: finalParameters,
      validationErrors: [],
      suggestions,
      rawExtraction,
    };
  } catch (error) {
    return {
      success: false,
      validationErrors: [`Validation failed: ${error}`],
      suggestions,
      rawExtraction,
      extractedFields,
    };
  }
}

/**
 * Format extracted parameters for display
 */
export function formatExtractedParameters(params: OptionParameters): string {
  return `
    Option Type: ${params.optionType.toUpperCase()}
    Spot Price: $${params.spotPrice.toFixed(2)}
    Strike Price: $${params.strikePrice.toFixed(2)}
    Time to Maturity: ${(params.timeToMaturity * 365).toFixed(0)} days (${params.timeToMaturity.toFixed(3)} years)
    Volatility: ${(params.volatility * 100).toFixed(2)}%
    Risk-Free Rate: ${(params.riskFreeRate * 100).toFixed(2)}%
    Confidence: ${(params.confidence * 100).toFixed(0)}%
  `.trim();
}

/**
 * Validate that extracted parameters make financial sense
 */
export function validateFinancialSense(params: OptionParameters): string[] {
  const issues: string[] = [];

  // Check for extreme moneyness
  const moneyness = params.spotPrice / params.strikePrice;
  if (Math.abs(Math.log(moneyness)) > 3) {
    issues.push(
      `Extreme moneyness (${moneyness.toFixed(2)}x). Option may be far out-of-the-money.`
    );
  }

  // Check for very short time to maturity
  if (params.timeToMaturity < 0.001) {
    issues.push('Time to maturity is extremely short (< 1 day). Result may be inaccurate.');
  }

  // Check for unusual volatility
  if (params.volatility > 1.5) {
    issues.push(
      `Volatility is very high (${(params.volatility * 100).toFixed(0)}%). Verify this is correct.`
    );
  }

  if (params.volatility < 0.05) {
    issues.push(
      `Volatility is very low (${(params.volatility * 100).toFixed(1)}%). Typical range is 10-50%.`
    );
  }

  return issues;
}
