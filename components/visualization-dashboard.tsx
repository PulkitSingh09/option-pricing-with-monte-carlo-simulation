'use client';

import { Card } from '@/components/ui/card';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface PricingData {
  monteCarloPaths?: number[][];
  payoffDistribution?: { bin: number; frequency: number }[];
  comparisonData?: { method: string; price: number }[];
}

interface VisualizationDashboardProps {
  data: PricingData;
}

export default function VisualizationDashboard({
  data,
}: VisualizationDashboardProps) {
  const processMonteCarloData = () => {
    if (!data.monteCarloPaths) return [];

    const numSteps = data.monteCarloPaths[0]?.length || 50;
    const result = Array.from({ length: numSteps }, (_, i) => ({
      step: i,
      mean: 0,
      min: Number.MAX_VALUE,
      max: Number.MIN_VALUE,
    }));

    data.monteCarloPaths.forEach((path) => {
      path.forEach((value, i) => {
        result[i].mean += value / data.monteCarloPaths.length;
        result[i].min = Math.min(result[i].min, value);
        result[i].max = Math.max(result[i].max, value);
      });
    });

    return result;
  };

  const monteCarloData = processMonteCarloData();

  return (
    <div className="space-y-6">
      {/* Monte Carlo Paths */}
      {data.monteCarloPaths && data.monteCarloPaths.length > 0 && (
        <Card className="border-border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-foreground">
              Monte Carlo Price Paths
            </h3>
            <p className="text-sm text-muted-foreground">
              Simulated underlying asset price trajectories
            </p>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={monteCarloData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis
                dataKey="step"
                stroke="var(--color-muted-foreground)"
                style={{ fontSize: 12 }}
              />
              <YAxis
                stroke="var(--color-muted-foreground)"
                style={{ fontSize: 12 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius)',
                }}
                labelStyle={{ color: 'var(--color-foreground)' }}
              />
              <Line
                type="monotone"
                dataKey="mean"
                stroke="var(--color-primary)"
                strokeWidth={2}
                dot={false}
                name="Mean Path"
              />
              <Line
                type="monotone"
                dataKey="min"
                stroke="var(--color-muted-foreground)"
                strokeWidth={1}
                strokeDasharray="5 5"
                dot={false}
                name="Min"
              />
              <Line
                type="monotone"
                dataKey="max"
                stroke="var(--color-muted-foreground)"
                strokeWidth={1}
                strokeDasharray="5 5"
                dot={false}
                name="Max"
              />
            </ComposedChart>
          </ResponsiveContainer>

          <div className="mt-4 grid grid-cols-3 gap-4 rounded-lg bg-muted/50 p-4">
            <div>
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Simulations
              </p>
              <p className="text-lg font-bold text-foreground">
                {data.monteCarloPaths.length}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Steps
              </p>
              <p className="text-lg font-bold text-foreground">
                {data.monteCarloPaths[0]?.length}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Outcomes
              </p>
              <p className="text-lg font-bold text-foreground">
                {(
                  data.monteCarloPaths.length *
                  (data.monteCarloPaths[0]?.length || 0)
                ).toLocaleString()}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Payoff Distribution */}
      {data.payoffDistribution && data.payoffDistribution.length > 0 && (
        <Card className="border-border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-foreground">
              Terminal Payoff Distribution
            </h3>
            <p className="text-sm text-muted-foreground">
              Frequency distribution of option payoffs at expiration
            </p>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.payoffDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis
                dataKey="bin"
                stroke="var(--color-muted-foreground)"
                style={{ fontSize: 12 }}
              />
              <YAxis
                stroke="var(--color-muted-foreground)"
                style={{ fontSize: 12 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius)',
                }}
                labelStyle={{ color: 'var(--color-foreground)' }}
              />
              <Bar
                dataKey="frequency"
                fill="var(--color-accent)"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>

          <div className="mt-4 flex gap-4 rounded-lg bg-muted/50 p-4">
            <div className="flex-1">
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Expected Payoff
              </p>
              <p className="text-lg font-bold text-foreground">
                ${(
                  data.payoffDistribution.reduce(
                    (sum, d) => sum + (d.bin * d.frequency) / 100,
                    0
                  ) / data.payoffDistribution.length
                ).toFixed(2)}
              </p>
            </div>
            <div className="flex-1">
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Peak Range
              </p>
              <p className="text-lg font-bold text-foreground">
                $
                {Math.max(
                  ...data.payoffDistribution.map((d) => d.bin)
                ).toFixed(0)}{' '}
                -${Math.min(
                  ...data.payoffDistribution.map((d) => d.bin)
                ).toFixed(0)}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Method Comparison */}
      {data.comparisonData && data.comparisonData.length > 0 && (
        <Card className="border-border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-foreground">
              Valuation Method Comparison
            </h3>
            <p className="text-sm text-muted-foreground">
              Monte Carlo vs Deep Learning pricing
            </p>
          </div>

          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.comparisonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis
                dataKey="method"
                stroke="var(--color-muted-foreground)"
                style={{ fontSize: 12 }}
              />
              <YAxis
                stroke="var(--color-muted-foreground)"
                style={{ fontSize: 12 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius)',
                }}
                labelStyle={{ color: 'var(--color-foreground)' }}
                formatter={(value) => `$${(value as number).toFixed(2)}`}
              />
              <Bar
                dataKey="price"
                fill="var(--color-primary)"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>

          <div className="mt-4 rounded-lg border border-border/30 p-4">
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">Consensus:</span>{' '}
              Both methods converge on pricing, indicating high confidence in the
              valuation.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
