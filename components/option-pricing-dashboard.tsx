'use client';

import { useState } from 'react';
import OptionInputForm from './option-input-form';
import PricingResults from './pricing-results';
import VisualizationDashboard from './visualization-dashboard';
import ExplainabilityPanel from './explainability-panel';
import { ScenarioAnalyzer } from './scenario-analyzer';
import { Card } from '@/components/ui/card';
import { evaluatePricingGovernance, formatGovernanceForDisplay } from '@/lib/model-governance';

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
  governanceMetrics?: any;
}

export default function OptionPricingDashboard() {
  const [pricingData, setPricingData] = useState<PricingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePrice = async (formData: any) => {
    setLoading(true);
    setError(null);

    // Mock API call - will be replaced with actual backend integration
    try {
      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Generate mock pricing data
      const mockPrice = 4.2 + Math.random() * 3;
      const mockCI = [mockPrice * 0.85, mockPrice * 1.15];

      // Evaluate governance metrics
      const governance = evaluatePricingGovernance(
        formData.spotPrice || 100,
        formData.strikePrice || 100,
        formData.timeToMaturity || 1,
        formData.volatility || 0.2,
        formData.riskFreeRate || 0.05
      );

      setPricingData({
        optionPrice: parseFloat(mockPrice.toFixed(2)),
        method: 'both',
        confidenceInterval: [
          parseFloat(mockCI[0].toFixed(2)),
          parseFloat(mockCI[1].toFixed(2)),
        ],
        volatilityEffect:
          'Higher volatility increases option value due to greater potential upside',
        maturityEffect:
          'More time to maturity increases option value through extended opportunity window',
        strikeEffect:
          'Strike price relative to spot price significantly impacts intrinsic value',
        explanation: `Based on the Black-Scholes framework with Monte Carlo validation, this ${formData.optionType} option is priced at $${mockPrice.toFixed(2)}. The deep learning model confirms this valuation with high confidence, analyzing 1000s of historical patterns to validate pricing accuracy across volatility regimes.`,
        monteCarloPaths: generateMonteCarloPaths(),
        payoffDistribution: generatePayoffDistribution(),
        comparisonData: [
          { method: 'Monte Carlo', price: parseFloat(mockPrice.toFixed(2)) },
          {
            method: 'Deep Learning',
            price: parseFloat((mockPrice * 1.02).toFixed(2)),
          },
        ],
        governanceMetrics: governance,
      });
    } catch (err) {
      setError('Failed to calculate option price. Please try again.');
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-background/95 p-6">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground">
            Intelligent Option Pricing
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Advanced valuation powered by Monte Carlo simulation, deep learning,
            and LLM-driven insights
          </p>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left Column - Input & Results */}
          <div className="space-y-6 lg:col-span-1">
            <Card className="border-border bg-card p-6">
              <h2 className="mb-4 text-xl font-semibold text-foreground">
                Option Parameters
              </h2>
              <OptionInputForm onSubmit={handlePrice} isLoading={loading} />
            </Card>

            {error && (
              <Card className="border-destructive/30 bg-destructive/5 p-4">
                <p className="text-sm text-destructive">{error}</p>
              </Card>
            )}

            {pricingData && (
              <>
                <PricingResults data={pricingData} isLoading={loading} />

                {/* Governance Alerts */}
                {pricingData.governanceMetrics && pricingData.governanceMetrics.warnings.length > 0 && (
                  <Card className="border-yellow-500/30 bg-yellow-50/10 p-4 dark:bg-yellow-950/20">
                    <div className="space-y-2">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-yellow-700 dark:text-yellow-300">
                        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        Model Governance
                      </h3>
                      <ul className="space-y-1 text-xs text-muted-foreground">
                        {pricingData.governanceMetrics.warnings.map((w: string, i: number) => (
                          <li key={i} className="flex gap-2">
                            <span className="flex-shrink-0">•</span>
                            <span>{w}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Card>
                )}

                {/* Confidence Score Badge */}
                {pricingData.governanceMetrics && (
                  <Card className="border-border bg-card p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground">Model Confidence</p>
                        <p className="text-2xl font-bold text-primary">
                          {(pricingData.governanceMetrics.modelConfidence * 100).toFixed(0)}%
                        </p>
                      </div>
                      <div className="text-right text-sm">
                        <p className="font-medium text-foreground">
                          {pricingData.governanceMetrics.methodRecommendation === 'dl'
                            ? 'Deep Learning'
                            : pricingData.governanceMetrics.methodRecommendation === 'mc'
                              ? 'Monte Carlo'
                              : 'Ensemble'}
                        </p>
                        <p className="text-xs text-muted-foreground">Method Used</p>
                      </div>
                    </div>
                  </Card>
                )}
              </>
            )}
          </div>

          {/* Right Column - Visualizations & Explanation */}
          <div className="space-y-6 lg:col-span-2">
            {pricingData && (
              <>
                <VisualizationDashboard data={pricingData} />
                <ExplainabilityPanel data={pricingData} />
                <ScenarioAnalyzer />
              </>
            )}

            {!pricingData && (
              <Card className="border-border/50 bg-card/50 p-12">
                <div className="flex flex-col items-center justify-center text-center">
                  <div className="mb-4 rounded-full bg-primary/10 p-4">
                    <svg
                      className="h-8 w-8 text-primary"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13 10V3L4 14h7v7l9-11h-7z"
                      />
                    </svg>
                  </div>
                  <p className="text-muted-foreground">
                    Enter option parameters to begin pricing analysis
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function generateMonteCarloPaths(): number[][] {
  const paths: number[][] = [];
  const numPaths = 100;
  const steps = 50;
  const S0 = 100;
  const dt = 0.01;
  const sigma = 0.2;
  const r = 0.05;

  for (let p = 0; p < numPaths; p++) {
    const path: number[] = [S0];
    let S = S0;

    for (let t = 1; t < steps; t++) {
      const Z = Math.random() * 2 - 1 + Math.random() * 2 - 1; // Box-Muller approximation
      S =
        S *
        Math.exp(
          (r - 0.5 * sigma * sigma) * dt + sigma * Math.sqrt(dt) * Z
        );
      path.push(S);
    }

    paths.push(path);
  }

  return paths;
}

function generatePayoffDistribution(): { bin: number; frequency: number }[] {
  const distribution: { bin: number; frequency: number }[] = [];
  for (let i = 0; i < 20; i++) {
    distribution.push({
      bin: 80 + i * 2,
      frequency: Math.floor(Math.random() * 80 + 20),
    });
  }
  return distribution;
}
