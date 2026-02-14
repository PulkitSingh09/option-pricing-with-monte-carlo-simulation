/**
 * Pricing API Service
 * Handles communication with FastAPI backend for option pricing
 */

interface PricingRequest {
  optionType: 'call' | 'put';
  spotPrice: number;
  strikePrice: number;
  timeToMaturity: number;
  volatility: number;
  riskFreeRate: number;
  inputMethod?: 'form' | 'nlp';
  naturalLanguageInput?: string;
}

interface PricingResponse {
  optionPrice: number;
  method: 'monte-carlo' | 'deep-learning' | 'both';
  confidenceInterval?: [number, number];
  volatilityEffect: string;
  maturityEffect: string;
  strikeEffect: string;
  explanation: string;
  monteCarloPaths?: number[][];
  payoffDistribution?: { bin: number; frequency: number }[];
  comparisonData?: { method: string; price: number }[];
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * Price an option using structured input
 */
export async function priceOption(
  request: PricingRequest
): Promise<PricingResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/price`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Pricing API error:', error);
    throw error;
  }
}

/**
 * Parse natural language input for option parameters
 */
export async function parseNaturalLanguage(
  description: string
): Promise<PricingRequest> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/parse-nlp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ description }),
    });

    if (!response.ok) {
      throw new Error(`Parse API Error: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('NLP Parse API error:', error);
    throw error;
  }
}

/**
 * Get Greeks (delta, gamma, vega, theta, rho) for an option
 */
export async function getGreeks(request: PricingRequest): Promise<{
  delta: number;
  gamma: number;
  vega: number;
  theta: number;
  rho: number;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/greeks`, {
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
    console.error('Greeks API error:', error);
    throw error;
  }
}

/**
 * Generate Monte Carlo simulation paths
 */
export async function generateMonteCarloSimulation(
  request: PricingRequest,
  numPaths: number = 1000,
  numSteps: number = 252
): Promise<{ paths: number[][]; statistics: any }> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/monte-carlo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...request,
        num_paths: numPaths,
        num_steps: numSteps,
      }),
    });

    if (!response.ok) {
      throw new Error(`Monte Carlo API Error: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Monte Carlo API error:', error);
    throw error;
  }
}

/**
 * Compare multiple valuation methods
 */
export async function compareValuationMethods(
  request: PricingRequest
): Promise<{
  methods: { name: string; price: number; time: number }[];
  consensus: number;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/compare-methods`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error(`Comparison API Error: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Comparison API error:', error);
    throw error;
  }
}

/**
 * Get LLM-generated explanation for pricing
 */
export async function getExplanation(
  request: PricingRequest,
  price: number
): Promise<string> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/explain`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...request,
        option_price: price,
      }),
    });

    if (!response.ok) {
      throw new Error(`Explanation API Error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.explanation;
  } catch (error) {
    console.error('Explanation API error:', error);
    throw error;
  }
}

export const pricingAPI = {
  priceOption,
  parseNaturalLanguage,
  getGreeks,
  generateMonteCarloSimulation,
  compareValuationMethods,
  getExplanation,
};
