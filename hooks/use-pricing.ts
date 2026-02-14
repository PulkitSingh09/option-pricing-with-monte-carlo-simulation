'use client';

import { useState, useCallback } from 'react';
import { pricingAPI } from '@/services/pricing-api';

interface PricingData {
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

interface UsePricingReturn {
  pricingData: PricingData | null;
  loading: boolean;
  error: string | null;
  priceOption: (formData: any) => Promise<void>;
  parseNaturalLanguage: (description: string) => Promise<void>;
  clearData: () => void;
}

/**
 * Hook for managing option pricing state and API calls
 */
export function usePricing(): UsePricingReturn {
  const [pricingData, setPricingData] = useState<PricingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const priceOption = useCallback(async (formData: any) => {
    setLoading(true);
    setError(null);

    try {
      // Call the pricing API
      const result = await pricingAPI.priceOption({
        optionType: formData.optionType,
        spotPrice: formData.spotPrice,
        strikePrice: formData.strikePrice,
        timeToMaturity: formData.timeToMaturity,
        volatility: formData.volatility,
        riskFreeRate: formData.riskFreeRate,
      });

      setPricingData(result);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to price option';
      setError(errorMessage);
      console.error('Pricing error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const parseAndPrice = useCallback(async (description: string) => {
    setLoading(true);
    setError(null);

    try {
      // Parse the natural language input
      const parsedRequest = await pricingAPI.parseNaturalLanguage(description);

      // Price the option with parsed parameters
      const result = await pricingAPI.priceOption(parsedRequest);

      setPricingData(result);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to parse and price';
      setError(errorMessage);
      console.error('Parse and price error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const clearData = useCallback(() => {
    setPricingData(null);
    setError(null);
  }, []);

  return {
    pricingData,
    loading,
    error,
    priceOption,
    parseNaturalLanguage: parseAndPrice,
    clearData,
  };
}
