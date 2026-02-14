'use client';

import { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MonteCarloPathsChart } from '@/components/monte-carlo-paths-chart';
import { simulateGBM } from '@/lib/monte-carlo-gbm';

interface SimulationParams {
  spotPrice: number;
  strikePrice: number;
  volatility: number;
  riskFreeRate: number;
  timeToMaturity: number;
  numPaths: number;
  numSteps: number;
}

const DEFAULT_PARAMS: SimulationParams = {
  spotPrice: 100,
  strikePrice: 105,
  volatility: 0.25,
  riskFreeRate: 0.05,
  timeToMaturity: 1,
  numPaths: 500,
  numSteps: 100,
};

const PRESETS = {
  quick: {
    label: 'Quick (Fast)',
    numPaths: 250,
    numSteps: 50,
  },
  standard: {
    label: 'Standard (Balanced)',
    numPaths: 500,
    numSteps: 100,
  },
  detailed: {
    label: 'Detailed (Accurate)',
    numPaths: 1000,
    numSteps: 150,
  },
  research: {
    label: 'Research (Rigorous)',
    numPaths: 5000,
    numSteps: 250,
  },
};

export default function MonteCarloDemo() {
  const [params, setParams] = useState<SimulationParams>(DEFAULT_PARAMS);
  const [isSimulating, setIsSimulating] = useState(false);

  // Run simulation
  const mcResult = useMemo(() => {
    if (isSimulating) return null;
    return simulateGBM({
      S0: params.spotPrice,
      mu: params.riskFreeRate,
      sigma: params.volatility,
      T: params.timeToMaturity,
      numPaths: params.numPaths,
      numSteps: params.numSteps,
      seed: 42, // Fixed seed for reproducibility
    });
  }, [params, isSimulating]);

  const handlePreset = (preset: keyof typeof PRESETS) => {
    setParams((prev) => ({
      ...prev,
      ...PRESETS[preset],
    }));
  };

  const handleRun = async () => {
    setIsSimulating(true);
    // Simulate async operation
    await new Promise((resolve) => setTimeout(resolve, 500));
    setIsSimulating(false);
  };

  return (
    <main className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">
            Monte Carlo Simulator
          </h1>
          <p className="text-muted-foreground">
            Generate and visualize GBM-based price paths for options pricing and risk analysis
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Control Panel */}
          <div className="space-y-4 lg:col-span-1">
            <Card className="border-border bg-card p-6">
              <h2 className="mb-4 text-lg font-semibold text-foreground">
                Simulation Parameters
              </h2>

              {/* Quick Presets */}
              <div className="mb-6 space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Quick Presets
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(PRESETS).map(([key, preset]) => (
                    <Button
                      key={key}
                      variant="outline"
                      size="sm"
                      onClick={() => handlePreset(key as keyof typeof PRESETS)}
                      className="h-8 text-xs"
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Parameter Inputs */}
              <div className="space-y-4">
                {/* Spot Price */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">
                    Spot Price ($)
                  </label>
                  <input
                    type="number"
                    value={params.spotPrice}
                    onChange={(e) =>
                      setParams((prev) => ({
                        ...prev,
                        spotPrice: parseFloat(e.target.value),
                      }))
                    }
                    className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>

                {/* Strike Price */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">
                    Strike Price ($)
                  </label>
                  <input
                    type="number"
                    value={params.strikePrice}
                    onChange={(e) =>
                      setParams((prev) => ({
                        ...prev,
                        strikePrice: parseFloat(e.target.value),
                      }))
                    }
                    className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>

                {/* Volatility */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">
                    Volatility (σ) - {(params.volatility * 100).toFixed(1)}%
                  </label>
                  <input
                    type="range"
                    min="0.01"
                    max="1"
                    step="0.01"
                    value={params.volatility}
                    onChange={(e) =>
                      setParams((prev) => ({
                        ...prev,
                        volatility: parseFloat(e.target.value),
                      }))
                    }
                    className="mt-1 w-full"
                  />
                </div>

                {/* Risk-free Rate */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">
                    Risk-free Rate (r) - {(params.riskFreeRate * 100).toFixed(2)}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="0.1"
                    step="0.001"
                    value={params.riskFreeRate}
                    onChange={(e) =>
                      setParams((prev) => ({
                        ...prev,
                        riskFreeRate: parseFloat(e.target.value),
                      }))
                    }
                    className="mt-1 w-full"
                  />
                </div>

                {/* Time to Maturity */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">
                    Time to Maturity (years)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    max="5"
                    step="0.1"
                    value={params.timeToMaturity}
                    onChange={(e) =>
                      setParams((prev) => ({
                        ...prev,
                        timeToMaturity: parseFloat(e.target.value),
                      }))
                    }
                    className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>

                {/* Number of Paths */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">
                    Number of Paths: {params.numPaths.toLocaleString()}
                  </label>
                  <input
                    type="range"
                    min="100"
                    max="5000"
                    step="100"
                    value={params.numPaths}
                    onChange={(e) =>
                      setParams((prev) => ({
                        ...prev,
                        numPaths: parseFloat(e.target.value),
                      }))
                    }
                    className="mt-1 w-full"
                  />
                </div>

                {/* Number of Steps */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">
                    Number of Steps: {params.numSteps}
                  </label>
                  <input
                    type="range"
                    min="10"
                    max="500"
                    step="10"
                    value={params.numSteps}
                    onChange={(e) =>
                      setParams((prev) => ({
                        ...prev,
                        numSteps: parseFloat(e.target.value),
                      }))
                    }
                    className="mt-1 w-full"
                  />
                </div>
              </div>

              {/* Run Button */}
              <Button
                onClick={handleRun}
                disabled={isSimulating}
                className="mt-6 w-full"
              >
                {isSimulating ? 'Simulating...' : 'Run Simulation'}
              </Button>
            </Card>

            {/* Summary Statistics */}
            {mcResult && (
              <Card className="border-border bg-card p-6">
                <h3 className="mb-4 text-sm font-semibold text-foreground">
                  Summary Statistics
                </h3>
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-muted-foreground">Expected Value</p>
                    <p className="font-semibold text-foreground">
                      ${mcResult.expectedValue.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Standard Error</p>
                    <p className="font-semibold text-foreground">
                      ${mcResult.standardError.toFixed(4)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Skewness</p>
                    <p className="font-semibold text-foreground">
                      {mcResult.skewness.toFixed(4)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Excess Kurtosis</p>
                    <p className="font-semibold text-foreground">
                      {mcResult.kurtosis.toFixed(4)}
                    </p>
                  </div>
                </div>
              </Card>
            )}
          </div>

          {/* Chart */}
          <div className="lg:col-span-2">
            {mcResult ? (
              <MonteCarloPathsChart
                mcResult={mcResult}
                spotPrice={params.spotPrice}
                strikePrice={params.strikePrice}
              />
            ) : (
              <Card className="flex h-96 items-center justify-center border-border bg-card p-6">
                <div className="text-center">
                  <p className="text-lg font-semibold text-foreground">
                    Ready to simulate
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Adjust parameters and click "Run Simulation" to begin
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>

        {/* Information Section */}
        <Card className="border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold text-foreground">
            About Monte Carlo GBM Simulation
          </h2>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              This simulator uses the Geometric Brownian Motion (GBM) model to generate realistic price paths for an underlying asset. The GBM model assumes that the logarithm of asset returns follows a normal distribution, which is consistent with observed financial market behavior.
            </p>
            <p>
              <strong className="text-foreground">Key Features:</strong>
              <ul className="mt-2 space-y-1 pl-4">
                <li>• Statistically correct price paths based on GBM stochastic differential equations</li>
                <li>• Reproducible results with fixed random seeds</li>
                <li>• Efficient computation using Box-Muller normal distribution sampling</li>
                <li>• Professional visualization with clear time and price axes</li>
                <li>• Support for 100 to 5,000 simulated paths</li>
              </ul>
            </p>
          </div>
        </Card>
      </div>
    </main>
  );
}
