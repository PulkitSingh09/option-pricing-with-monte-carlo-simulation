/**
 * Deep Learning Option Pricing Integration
 * Handles communication with DL backend for fast inference
 * Includes model selection, batch processing, and uncertainty quantification
 */

export interface DLPricingRequest {
  optionType: 'call' | 'put';
  spotPrice: number;
  strikePrice: number;
  timeToMaturity: number;
  volatility: number;
  riskFreeRate: number;
  modelType?: 'transformer' | 'mlp' | 'ensemble';
  returnUncertainty?: boolean;
  batchSize?: number;
}

export interface DLPricingResponse {
  optionPrice: number;
  delta: number;
  gamma: number;
  vega: number;
  theta: number;
  rho: number;
  uncertainty?: number; // Estimated uncertainty (std dev)
  confidence: number; // 0-1 confidence score
  modelUsed: string;
  inferenceTimeMs: number;
  warnings: string[];
}

export interface DLBatchRequest {
  requests: DLPricingRequest[];
  returnIntermediates?: boolean;
}

export interface DLBatchResponse {
  results: DLPricingResponse[];
  processingTimeMs: number;
}

/**
 * Call Deep Learning model for option pricing
 * Automatically routes to appropriate model based on input parameters
 */
export async function pricingWithDeepLearning(
  request: DLPricingRequest
): Promise<DLPricingResponse> {
  const apiUrl = process.env.NEXT_PUBLIC_DL_API_URL || 'http://localhost:8001';
  // If a local ML server is present, prefer it
  const localMl = process.env.LOCAL_ML_API || 'http://localhost:8501';
  const preferredApi = process.env.USE_LOCAL_ML === '1' ? localMl : apiUrl;

  // Validate inputs
  const validation = validatePricingInputs(request);
  if (!validation.valid) {
    throw new Error(`Invalid pricing inputs: ${validation.errors.join(', ')}`);
  }

  const warnings: string[] = [];

  // Check for extreme parameters that might affect DL model
  if (request.timeToMaturity < 0.01) {
    warnings.push('Very short time to maturity - DL model may be less accurate for < 1 day options');
  }
  if (request.volatility > 1.5) {
    warnings.push('High volatility regime - DL model calibration assumes < 150%');
  }
  if (Math.abs(Math.log(request.spotPrice / request.strikePrice)) > 3) {
    warnings.push('Extreme moneyness - DL model trained on typical moneyness range');
  }

  try {
    const startTime = Date.now();

    const response = await fetch(`${preferredApi}/api/price-dl`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...request,
        modelType: request.modelType || 'ensemble',
        returnUncertainty: request.returnUncertainty ?? true,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`DL API Error: ${errorData.detail || response.statusText}`);
    }

    const data = await response.json();
    const inferenceTime = Date.now() - startTime;

    // Post-process response
    return {
      ...data,
      inferenceTimeMs: inferenceTime,
      warnings,
      confidence: calculateConfidence(request, data.uncertainty),
    };
  } catch (error) {
    console.error('Deep Learning pricing error:', error);
    throw error;
  }
}

/**
 * Batch pricing for multiple options
 * More efficient for processing multiple options simultaneously
 */
export async function batchPricingWithDeepLearning(
  batch: DLBatchRequest
): Promise<DLBatchResponse> {
  const apiUrl = process.env.NEXT_PUBLIC_DL_API_URL || 'http://localhost:8001';

  if (batch.requests.length === 0) {
    throw new Error('Batch request is empty');
  }

  if (batch.requests.length > 100) {
    throw new Error('Batch size exceeds limit of 100');
  }

  try {
    const startTime = Date.now();

    const response = await fetch(`${apiUrl}/api/batch-price-dl`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        options: batch.requests,
        returnIntermediates: batch.returnIntermediates ?? false,
      }),
    });

    if (!response.ok) {
      throw new Error(`Batch API Error: ${response.statusText}`);
    }

    const data = await response.json();
    const processingTime = Date.now() - startTime;

    return {
      results: data.results,
      processingTimeMs: processingTime,
    };
  } catch (error) {
    console.error('Deep Learning batch pricing error:', error);
    throw error;
  }
}

/**
 * Get Greeks directly from DL model
 */
export async function getGreeksFromDL(
  request: DLPricingRequest
): Promise<{
  delta: number;
  gamma: number;
  vega: number;
  theta: number;
  rho: number;
}> {
  const apiUrl = process.env.NEXT_PUBLIC_DL_API_URL || 'http://localhost:8001';

  try {
    const response = await fetch(`${apiUrl}/api/greeks-dl`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error(`Greeks API Error: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Deep Learning Greeks error:', error);
    throw error;
  }
}

/**
 * Validate pricing inputs
 */
function validatePricingInputs(request: DLPricingRequest): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (request.spotPrice <= 0) errors.push('Spot price must be positive');
  if (request.strikePrice <= 0) errors.push('Strike price must be positive');
  if (request.timeToMaturity <= 0) errors.push('Time to maturity must be positive');
  if (request.volatility <= 0 || request.volatility > 2) errors.push('Volatility must be between 0 and 2');
  if (request.riskFreeRate < -0.05 || request.riskFreeRate > 0.1) errors.push('Risk-free rate out of typical range');

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Calculate confidence score based on model uncertainty and input parameters
 */
function calculateConfidence(request: DLPricingRequest, uncertainty?: number): number {
  let confidence = 0.95; // Base confidence

  // Adjust for input characteristics
  if (request.timeToMaturity < 0.01) confidence -= 0.15; // Very short maturity
  if (request.volatility > 1.5) confidence -= 0.1; // High vol regime
  if (Math.abs(Math.log(request.spotPrice / request.strikePrice)) > 3) confidence -= 0.15; // Extreme moneyness

  // Adjust for model uncertainty
  if (uncertainty && uncertainty > 0.5) confidence -= 0.2;

  return Math.max(0.5, Math.min(0.99, confidence));
}

/**
 * Model performance metadata
 */
export const DLModelMetadata = {
  transformer: {
    name: 'Transformer Neural Network',
    description: 'State-of-the-art attention-based model',
    accuracy: 0.998,
    inferenceTimeMs: 45,
    trainingDataPoints: 5000000,
    supportedRanges: {
      spotPrice: [10, 500],
      strikePrice: [10, 500],
      timeToMaturity: [0.01, 2],
      volatility: [0.05, 1.5],
      riskFreeRate: [-0.02, 0.06],
    },
  },
  mlp: {
    name: 'Multi-Layer Perceptron',
    description: 'Fast feedforward neural network',
    accuracy: 0.995,
    inferenceTimeMs: 10,
    trainingDataPoints: 1000000,
    supportedRanges: {
      spotPrice: [10, 500],
      strikePrice: [10, 500],
      timeToMaturity: [0.01, 2],
      volatility: [0.05, 1.5],
      riskFreeRate: [-0.02, 0.06],
    },
  },
  ensemble: {
    name: 'Ensemble Model',
    description: 'Weighted combination of multiple models',
    accuracy: 0.999,
    inferenceTimeMs: 60,
    trainingDataPoints: 10000000,
    supportedRanges: {
      spotPrice: [10, 500],
      strikePrice: [10, 500],
      timeToMaturity: [0.01, 2],
      volatility: [0.05, 1.5],
      riskFreeRate: [-0.02, 0.06],
    },
  },
};

/**
 * Select appropriate model based on input parameters and requirements
 */
export function selectOptimalModel(
  request: DLPricingRequest,
  prioritySpeed: boolean = false
): 'transformer' | 'mlp' | 'ensemble' {
  if (request.modelType) return request.modelType;

  // If speed is priority, use MLP
  if (prioritySpeed) return 'mlp';

  // Check if inputs are within standard ranges
  const isStandard =
    request.spotPrice >= 10 &&
    request.spotPrice <= 500 &&
    request.strikePrice >= 10 &&
    request.strikePrice <= 500 &&
    request.timeToMaturity >= 0.01 &&
    request.timeToMaturity <= 2 &&
    request.volatility >= 0.05 &&
    request.volatility <= 1.5;

  // For standard inputs, use ensemble for best accuracy
  if (isStandard) return 'ensemble';

  // For edge cases, use transformer's better generalization
  return 'transformer';
}

/**
 * Compare pricing between DL and fallback method
 */
export function comparePricingMethods(
  dlPrice: number,
  fallbackPrice: number
): {
  difference: number;
  percentDifference: number;
  recommendation: string;
} {
  const difference = Math.abs(dlPrice - fallbackPrice);
  const percentDifference = (difference / Math.max(Math.abs(dlPrice), Math.abs(fallbackPrice))) * 100;

  let recommendation = 'Use DL price';
  if (percentDifference > 2) {
    recommendation = 'Prices diverge significantly - review assumptions';
  }
  if (percentDifference > 5) {
    recommendation = 'Large divergence - verify inputs and consider alternative pricing';
  }

  return {
    difference,
    percentDifference,
    recommendation,
  };
}
