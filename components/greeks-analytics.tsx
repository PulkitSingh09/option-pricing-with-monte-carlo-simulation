'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import React from 'react';

interface GreeksAnalyticsProps {
  delta: number;
  gamma: number;
  vega: number;
  theta: number;
  rho: number;
  optionType: 'call' | 'put';
  timeToMaturity: number;
  explanations?: Record<string, string>;
  isLoading?: boolean;
}

interface GreekMetrics {
  name: string;
  symbol: string;
  value: number;
  interpretation: string;
  riskLevel: 'low' | 'medium' | 'high';
  formula: string;
  color: string;
  icon: React.ReactNode;
}

export default function GreeksAnalytics({
  delta,
  gamma,
  vega,
  theta,
  rho,
  optionType,
  timeToMaturity,
  explanations,
  isLoading = false,
}: GreeksAnalyticsProps) {
  const getGreekMetrics = (): GreekMetrics[] => {
    return [
      {
        name: 'Delta',
        symbol: 'Δ',
        value: delta,
        interpretation: interpretDelta(delta, optionType),
        riskLevel: getRiskLevel(Math.abs(delta), [0.2, 0.5, 1]),
        formula: '∂Price/∂S',
        color: 'from-blue-500 to-blue-600',
        icon: '→',
      },
      {
        name: 'Gamma',
        symbol: 'Γ',
        value: gamma,
        interpretation: interpretGamma(gamma),
        riskLevel: getRiskLevel(gamma, [0.01, 0.05, 0.1]),
        formula: '∂Delta/∂S',
        color: 'from-purple-500 to-purple-600',
        icon: '∧',
      },
      {
        name: 'Vega',
        symbol: 'ν',
        value: vega,
        interpretation: interpretVega(vega, optionType),
        riskLevel: getRiskLevel(Math.abs(vega), [0.1, 0.3, 1]),
        formula: '∂Price/∂σ',
        color: 'from-cyan-500 to-cyan-600',
        icon: '≈',
      },
      {
        name: 'Theta',
        symbol: 'Θ',
        value: theta,
        interpretation: interpretTheta(theta, optionType, timeToMaturity),
        riskLevel: getRiskLevel(Math.abs(theta), [0.01, 0.05, 0.1]),
        formula: '∂Price/∂T',
        color: 'from-amber-500 to-amber-600',
        icon: '⏱',
      },
      {
        name: 'Rho',
        symbol: 'ρ',
        value: rho,
        interpretation: interpretRho(rho),
        riskLevel: getRiskLevel(Math.abs(rho), [0.05, 0.2, 0.5]),
        formula: '∂Price/∂r',
        color: 'from-emerald-500 to-emerald-600',
        icon: '%',
      },
    ];
  };

  const riskLevelColors = {
    low: 'bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800',
    medium: 'bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-800',
    high: 'bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-800',
  };

  const riskLevelBadgeVariants = {
    low: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    medium: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
    high: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  };

  const metrics = getGreekMetrics();

  return (
    <div className="space-y-6">
      {/* Greeks Overview Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
        {metrics.map((metric) => (
          <Card
            key={metric.name}
            className={`border-l-4 p-4 transition-all ${riskLevelColors[metric.riskLevel]}`}
          >
            <div className="space-y-2">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-primary">{metric.symbol}</span>
                  <div>
                    <h4 className="font-semibold text-foreground">{metric.name}</h4>
                    <p className="font-mono text-xs text-muted-foreground">{metric.formula}</p>
                  </div>
                </div>
                <Badge className={riskLevelBadgeVariants[metric.riskLevel]}>
                  {metric.riskLevel === 'low'
                    ? 'Low'
                    : metric.riskLevel === 'medium'
                      ? 'Med'
                      : 'High'}
                </Badge>
              </div>

              {/* Value */}
              <div className="rounded bg-background/50 p-2">
                <p className="text-xs text-muted-foreground">Current Value</p>
                <p className="font-mono text-lg font-bold text-foreground">
                  {metric.value.toFixed(4)}
                </p>
              </div>

              {/* Interpretation */}
              <p className="text-xs leading-relaxed text-muted-foreground">
                {metric.interpretation}
              </p>
            </div>
          </Card>
        ))}
      </div>

      {/* Detailed Greeks Analysis */}
      <Card className="border-border bg-card p-6">
        <h3 className="mb-4 text-lg font-semibold text-foreground">Detailed Greeks Analysis</h3>

        <div className="space-y-6">
          {metrics.map((metric) => (
            <div key={metric.name} className="border-b border-border pb-4 last:border-b-0">
              <div className="mb-3 flex items-center gap-3">
                <div className={`rounded-lg bg-gradient-to-br ${metric.color} p-3 text-white`}>
                  <span className="text-xl font-bold">{metric.symbol}</span>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground">{metric.name}</h4>
                  <p className="font-mono text-xs text-muted-foreground">{metric.formula}</p>
                </div>
                <Badge variant="outline" className="ml-auto">
                  {metric.value.toFixed(4)}
                </Badge>
              </div>

              <div className="ml-12 space-y-2">
                <div>
                  <p className="text-sm font-medium text-foreground">Interpretation:</p>
                  <p className="text-sm text-muted-foreground">{metric.interpretation}</p>
                </div>

                {/* Practical implication */}
                <div>
                  <p className="text-sm font-medium text-foreground">Practical Implication:</p>
                  <p className="text-sm text-muted-foreground">
                    {getPracticalImplication(metric.name, metric.value, optionType)}
                  </p>
                </div>

                {/* Risk factor */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-foreground">Risk Level:</span>
                  <Badge className={riskLevelBadgeVariants[metric.riskLevel]}>
                    {metric.riskLevel === 'low'
                      ? '• Low'
                      : metric.riskLevel === 'medium'
                        ? '• Medium'
                        : '• High'}
                  </Badge>
                </div>

                {/* LLM Explanation if available */}
                {explanations?.[metric.name.toLowerCase()] && (
                  <div className="mt-2 rounded bg-background/50 p-3">
                    <p className="text-xs text-muted-foreground">
                      {explanations[metric.name.toLowerCase()]}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Greeks Hedging Strategies */}
      <Card className="border-border bg-card p-6">
        <h3 className="mb-4 text-lg font-semibold text-foreground">Risk Management & Hedging</h3>

        <div className="space-y-3">
          {getHedgingStrategies(delta, gamma, vega, theta, optionType).map(
            (strategy, index) => (
              <div key={index} className="rounded-lg border border-border/50 bg-background/30 p-3">
                <p className="font-medium text-foreground">{strategy.title}</p>
                <p className="text-sm text-muted-foreground">{strategy.description}</p>
              </div>
            )
          )}
        </div>
      </Card>

      {/* Greeks Sensitivity Table */}
      <Card className="border-border bg-card p-6">
        <h3 className="mb-4 text-lg font-semibold text-foreground">Greeks Summary</h3>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-4 py-2 text-left font-semibold text-foreground">Greek</th>
                <th className="px-4 py-2 text-left font-semibold text-foreground">Value</th>
                <th className="px-4 py-2 text-left font-semibold text-foreground">Meaning</th>
                <th className="px-4 py-2 text-left font-semibold text-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((metric) => (
                <tr key={metric.name} className="border-b border-border/50">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {metric.symbol} {metric.name}
                  </td>
                  <td className="font-mono text-foreground">{metric.value.toFixed(4)}</td>
                  <td className="text-muted-foreground">{getGreekMeaning(metric.name, metric.value)}</td>
                  <td className="text-sm font-medium">
                    <span className="rounded bg-primary/10 px-2 py-1 text-primary">
                      {getHedgingAction(metric.name, metric.value, optionType)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// Helper functions
function interpretDelta(delta: number, optionType: 'call' | 'put'): string {
  if (optionType === 'call') {
    if (delta < 0.25) return 'Far out-of-the-money. Low probability of profit.';
    if (delta < 0.5) return 'Out-of-the-money. Moderate probability of profit.';
    if (delta < 0.75) return 'Near-the-money. High probability of profit.';
    return 'Deep in-the-money. Very high probability of profit.';
  } else {
    if (delta > -0.25) return 'Far out-of-the-money. Low probability of profit.';
    if (delta > -0.5) return 'Out-of-the-money. Moderate probability of profit.';
    if (delta > -0.75) return 'Near-the-money. High probability of profit.';
    return 'Deep in-the-money. Very high probability of profit.';
  }
}

function interpretGamma(gamma: number): string {
  if (gamma < 0.005) return 'Very low. Delta changes slowly with underlying price moves.';
  if (gamma < 0.02) return 'Low. Stable delta, suitable for directional trades.';
  if (gamma < 0.05) return 'Moderate. Delta accelerates as underlying moves.';
  return 'High. Delta highly sensitive to price changes. High gamma risk.';
}

function interpretVega(vega: number, optionType: 'call' | 'put'): string {
  const absVega = Math.abs(vega);
  if (absVega < 0.1) return 'Low vol sensitivity. Option value stable in vol changes.';
  if (absVega < 0.3) return 'Moderate vol sensitivity. Benefits from volatility moves.';
  if (absVega < 1) return 'High vol sensitivity. Strong position on volatility.';
  return 'Very high vol sensitivity. Significant volatility exposure.';
}

function interpretTheta(theta: number, optionType: 'call' | 'put', timeToMaturity: number): string {
  if (timeToMaturity > 0.5) {
    return theta > 0
      ? 'Time decay benefits this position (long volatility).'
      : 'Time decay hurts this position. Daily loss from passage of time.';
  }
  if (Math.abs(theta) < 0.01) return 'Minimal daily time decay.';
  if (Math.abs(theta) < 0.05) return 'Moderate daily decay. ~$0.01-0.05 loss/day.';
  return 'Rapid time decay. Significant daily loss approaching expiration.';
}

function interpretRho(rho: number): string {
  const absRho = Math.abs(rho);
  if (absRho < 0.05) return 'Low interest rate sensitivity.';
  if (absRho < 0.2) return 'Moderate interest rate sensitivity.';
  return 'High interest rate sensitivity for longer-dated options.';
}

function getRiskLevel(value: number, thresholds: [number, number, number]): 'low' | 'medium' | 'high' {
  if (value <= thresholds[0]) return 'low';
  if (value <= thresholds[1]) return 'medium';
  return 'high';
}

function getPracticalImplication(greekName: string, value: number, optionType: string): string {
  const implications: Record<string, string> = {
    Delta: `For every $1 move in underlying, option moves ~$${Math.abs(value).toFixed(2)}`,
    Gamma: `Delta changes by ${(value * 100).toFixed(2)}% for $1 move in underlying`,
    Vega: `For every 1% change in volatility, option moves ~$${Math.abs(value).toFixed(2)}`,
    Theta: `Option loses ~$${Math.abs(value).toFixed(4)} per day from time decay`,
    Rho: `For every 1% change in rates, option moves ~$${Math.abs(value).toFixed(2)}`,
  };
  return implications[greekName] || '';
}

function getGreekMeaning(greekName: string, value: number): string {
  const meanings: Record<string, string> = {
    Delta: 'Directional exposure to underlying price',
    Gamma: 'Acceleration of delta changes',
    Vega: 'Volatility exposure',
    Theta: 'Time decay impact',
    Rho: 'Interest rate exposure',
  };
  return meanings[greekName] || '';
}

function getHedgingAction(greekName: string, value: number, optionType: string): string {
  // Simplified hedging recommendations
  const absValue = Math.abs(value);
  if (absValue > 0.5) return 'Consider hedge';
  return 'Monitor';
}

function getHedgingStrategies(
  delta: number,
  gamma: number,
  vega: number,
  theta: number,
  optionType: string
): Array<{ title: string; description: string }> {
  const strategies: Array<{ title: string; description: string }> = [];

  // Delta hedging
  if (Math.abs(delta) > 0.3) {
    strategies.push({
      title: 'Delta Hedging',
      description: `Offset ${Math.abs(delta).toFixed(2)} delta exposure with ${Math.abs(delta) > 0.5 ? 'significant' : 'moderate'} underlying position.`,
    });
  }

  // Gamma management
  if (gamma > 0.03) {
    strategies.push({
      title: 'Gamma Risk Management',
      description: 'High gamma acceleration detected. Implement dynamic hedging and monitor volatility.',
    });
  }

  // Vega strategies
  if (Math.abs(vega) > 0.3) {
    strategies.push({
      title: 'Volatility Hedging',
      description: `${vega > 0 ? 'Long' : 'Short'} volatility position. Consider vol hedges or spreads.`,
    });
  }

  // Theta strategies
  if (theta < -0.05) {
    strategies.push({
      title: 'Time Decay Mitigation',
      description: 'Significant negative theta. Consider rolling to later dates or closing position.',
    });
  }

  if (strategies.length === 0) {
    strategies.push({
      title: 'Position Neutral',
      description: 'Greeks indicate a relatively balanced position. Monitor for significant market moves.',
    });
  }

  return strategies.slice(0, 3); // Return top 3 strategies
}
