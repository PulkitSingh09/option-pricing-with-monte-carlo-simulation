'use client';

import { useMemo } from 'react';
import {
  ComposedChart,
  LineChart,
  AreaChart,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Line,
  Area,
  Bar,
  ReferenceLine,
} from 'recharts';
import { Card } from '@/components/ui/card';
import type { MonteCarloResult, PathStatistics } from '@/lib/monte-carlo-gbm';

interface MonteCarloVisualizationProps {
  mcResult: MonteCarloResult;
  spotPrice: number;
  strikePrice: number;
  optionType: 'call' | 'put';
}

// Professional fintech color palette
const colors = {
  primary: 'rgb(59, 130, 246)', // Blue
  secondary: 'rgb(139, 92, 246)', // Purple
  accent: 'rgb(6, 182, 212)', // Cyan
  success: 'rgb(16, 185, 129)', // Green
  warning: 'rgb(245, 158, 11)', // Amber
  danger: 'rgb(239, 68, 68)', // Red
  muted: 'rgb(156, 163, 175)', // Gray
  background: 'rgb(255, 255, 255)',
  gridline: 'rgb(229, 231, 235)',
};

export function MonteCarloVisualization({
  mcResult,
  spotPrice,
  strikePrice,
  optionType,
}: MonteCarloVisualizationProps) {
  // Prepare data for Monte Carlo paths chart
  const monteCarloChartData = useMemo(() => {
    return mcResult.statistics.map((stat) => ({
      time: (stat.time * 365).toFixed(1), // Convert to days
      timeValue: stat.time,
      mean: stat.mean,
      median: stat.median,
      min: stat.min,
      max: stat.max,
      q1: stat.q1,
      q3: stat.q3,
      p05: stat.p05,
      p95: stat.p95,
      p01: stat.p01,
      p99: stat.p99,
      std: stat.std,
    }));
  }, [mcResult.statistics]);

  // Prepare data for terminal price distribution
  const terminalDistribution = useMemo(() => {
    const sorted = [...mcResult.terminalPrices].sort((a, b) => a - b);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const range = max - min;
    const binCount = Math.min(50, Math.floor(Math.sqrt(sorted.length)));
    const binSize = range / binCount;

    const bins = Array(binCount)
      .fill(0)
      .map((_, i) => {
        const binStart = min + i * binSize;
        const binEnd = binStart + binSize;
        const count = sorted.filter(
          (p) => p >= binStart && p < binEnd
        ).length;
        return {
          binCenter: binStart + binSize / 2,
          binStart,
          binEnd,
          count,
          percentage: (count / sorted.length) * 100,
        };
      });

    return bins;
  }, [mcResult.terminalPrices]);

  // Prepare data for quantile evolution
  const quantileChartData = useMemo(() => {
    return mcResult.statistics.map((stat) => ({
      time: (stat.time * 365).toFixed(1),
      p01: stat.p01,
      p05: stat.p05,
      q1: stat.q1,
      median: stat.median,
      q3: stat.q3,
      p95: stat.p95,
      p99: stat.p99,
    }));
  }, [mcResult.statistics]);

  // Calculate payoff statistics at terminal date
  const terminalStats = useMemo(() => {
    const terminalPrices = mcResult.terminalPrices;
    const payoffs = terminalPrices.map((price) => {
      if (optionType === 'call') {
        return Math.max(price - strikePrice, 0);
      } else {
        return Math.max(strikePrice - price, 0);
      }
    });

    const itm = payoffs.filter((p) => p > 0).length;
    const itmProbability = (itm / payoffs.length) * 100;
    const maxPayoff = Math.max(...payoffs);
    const avgPayoff = payoffs.reduce((a, b) => a + b, 0) / payoffs.length;

    return {
      itmProbability,
      maxPayoff,
      avgPayoff,
      terminalMean: mcResult.expectedValue,
    };
  }, [mcResult.terminalPrices, strikePrice, optionType]);

  const CustomTooltip = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: Array<{ name: string; value: number; color: string }>;
  }) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-border bg-card p-3 shadow-lg">
          {payload.map((entry, idx) => (
            <p key={idx} style={{ color: entry.color }} className="text-xs font-medium">
              {entry.name}: ${(entry.value as number).toFixed(2)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Main Monte Carlo Price Paths */}
      <Card className="border-border bg-card p-6">
        <div className="mb-6 space-y-1">
          <h3 className="text-lg font-semibold text-foreground">
            Monte Carlo Price Paths (GBM)
          </h3>
          <p className="text-sm text-muted-foreground">
            {mcResult.metadata.numPaths.toLocaleString()} simulated paths with
            statistical percentile bands
          </p>
        </div>

        <ResponsiveContainer width="100%" height={400}>
          <ComposedChart
            data={monteCarloChartData}
            margin={{ top: 5, right: 30, left: 0, bottom: 40 }}
          >
            <defs>
              <linearGradient
                id="confidence-band"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={colors.primary} stopOpacity={0.2} />
                <stop offset="100%" stopColor={colors.primary} stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke={colors.gridline}
              vertical={true}
            />
            <XAxis
              dataKey="time"
              stroke={colors.muted}
              style={{ fontSize: 11 }}
              label={{
                value: 'Days to Maturity',
                position: 'insideBottomRight',
                offset: -10,
                fill: colors.muted,
              }}
            />
            <YAxis
              stroke={colors.muted}
              style={{ fontSize: 11 }}
              label={{
                value: 'Asset Price ($)',
                angle: -90,
                position: 'insideLeft',
                fill: colors.muted,
              }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ paddingTop: '20px' }}
              iconType="line"
              height={40}
            />

            {/* Confidence intervals as subtle background bands */}
            <Line
              type="monotone"
              dataKey="p99"
              stroke="transparent"
              dot={false}
              name="99th Percentile"
            />
            <Line
              type="monotone"
              dataKey="p01"
              stroke="transparent"
              dot={false}
              name="1st Percentile"
            />

            {/* Percentile lines */}
            <Line
              type="monotone"
              dataKey="p99"
              stroke={colors.danger}
              strokeWidth={1.5}
              dot={false}
              name="99th Percentile (Upper)"
              opacity={0.6}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="p95"
              stroke={colors.warning}
              strokeWidth={1.5}
              dot={false}
              name="95th Percentile (Upper)"
              strokeDasharray="4 4"
              opacity={0.6}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="q3"
              stroke={colors.secondary}
              strokeWidth={1.5}
              dot={false}
              name="75th Percentile (Q3)"
              strokeDasharray="2 2"
              opacity={0.7}
              isAnimationActive={false}
            />

            {/* Mean and median */}
            <Line
              type="monotone"
              dataKey="mean"
              stroke={colors.primary}
              strokeWidth={2.5}
              dot={false}
              name="Mean Path"
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="median"
              stroke={colors.accent}
              strokeWidth={2}
              dot={false}
              name="Median Path"
              strokeDasharray="6 3"
              isAnimationActive={false}
            />

            {/* Lower percentiles */}
            <Line
              type="monotone"
              dataKey="q1"
              stroke={colors.secondary}
              strokeWidth={1.5}
              dot={false}
              name="25th Percentile (Q1)"
              strokeDasharray="2 2"
              opacity={0.7}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="p05"
              stroke={colors.warning}
              strokeWidth={1.5}
              dot={false}
              name="5th Percentile (Lower)"
              strokeDasharray="4 4"
              opacity={0.6}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="p01"
              stroke={colors.danger}
              strokeWidth={1.5}
              dot={false}
              name="1st Percentile (Lower)"
              opacity={0.6}
              isAnimationActive={false}
            />

            {/* Reference lines */}
            <ReferenceLine
              y={spotPrice}
              stroke={colors.success}
              strokeDasharray="5 5"
              strokeWidth={1.5}
              label={{
                value: `Spot: $${spotPrice.toFixed(2)}`,
                position: 'left',
                fill: colors.success,
                fontSize: 11,
                offset: 10,
              }}
            />
            <ReferenceLine
              y={strikePrice}
              stroke={colors.danger}
              strokeDasharray="8 2"
              strokeWidth={1.5}
              label={{
                value: `Strike: $${strikePrice.toFixed(2)}`,
                position: 'left',
                fill: colors.danger,
                fontSize: 11,
                offset: 10,
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>

        {/* Statistics summary */}
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Expected Terminal Price
            </p>
            <p className="text-lg font-bold text-foreground">
              ${mcResult.expectedValue.toFixed(2)}
            </p>
            <p className="text-xs text-muted-foreground">
              ±${mcResult.standardError.toFixed(2)} SE
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              95% Confidence Interval
            </p>
            <p className="text-sm font-semibold text-foreground">
              ${mcResult.confidence95[0].toFixed(2)} - $
              {mcResult.confidence95[1].toFixed(2)}
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Terminal Price Range
            </p>
            <p className="text-lg font-bold text-foreground">
              ${Math.min(...mcResult.terminalPrices).toFixed(2)} - $
              {Math.max(...mcResult.terminalPrices).toFixed(2)}
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Volatility (Realized)
            </p>
            <p className="text-lg font-bold text-foreground">
              {((mcResult.statistics[mcResult.statistics.length - 1].std /
                mcResult.expectedValue) *
                100).toFixed(2)}
              %
            </p>
          </div>
        </div>
      </Card>

      {/* Terminal Price Distribution */}
      <Card className="border-border bg-card p-6">
        <div className="mb-6 space-y-1">
          <h3 className="text-lg font-semibold text-foreground">
            Terminal Price Distribution
          </h3>
          <p className="text-sm text-muted-foreground">
            Histogram of final asset prices across all simulation paths
          </p>
        </div>

        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={terminalDistribution}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={colors.gridline}
              vertical={false}
            />
            <XAxis
              dataKey="binCenter"
              stroke={colors.muted}
              style={{ fontSize: 11 }}
              tickFormatter={(value: number) => `$${value.toFixed(0)}`}
              label={{
                value: 'Terminal Price ($)',
                position: 'insideBottomRight',
                offset: -10,
                fill: colors.muted,
              }}
            />
            <YAxis
              stroke={colors.muted}
              style={{ fontSize: 11 }}
              label={{
                value: 'Frequency',
                angle: -90,
                position: 'insideLeft',
                fill: colors.muted,
              }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-card)',
                border: `1px solid ${colors.gridline}`,
                borderRadius: '0.5rem',
              }}
              labelStyle={{ color: 'var(--color-foreground)' }}
              formatter={(value: number) =>
                `${value} paths (${((value / mcResult.metadata.numPaths) * 100).toFixed(1)}%)`
              }
            />
            <Bar
              dataKey="count"
              fill={colors.accent}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
            <ReferenceLine
              x={spotPrice}
              stroke={colors.success}
              strokeDasharray="5 5"
              label={{
                value: `Spot: $${spotPrice.toFixed(0)}`,
                position: 'top',
                fill: colors.success,
                fontSize: 11,
              }}
            />
            <ReferenceLine
              x={strikePrice}
              stroke={colors.danger}
              strokeDasharray="8 2"
              label={{
                value: `Strike: $${strikePrice.toFixed(0)}`,
                position: 'top',
                fill: colors.danger,
                fontSize: 11,
              }}
            />
          </BarChart>
        </ResponsiveContainer>

        {/* Payoff statistics */}
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              In-The-Money Probability
            </p>
            <p className="text-lg font-bold text-foreground">
              {terminalStats.itmProbability.toFixed(1)}%
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Max Payoff at Expiry
            </p>
            <p className="text-lg font-bold text-foreground">
              ${terminalStats.maxPayoff.toFixed(2)}
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Avg Payoff at Expiry
            </p>
            <p className="text-lg font-bold text-foreground">
              ${terminalStats.avgPayoff.toFixed(2)}
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Simulation Paths
            </p>
            <p className="text-lg font-bold text-foreground">
              {mcResult.metadata.numPaths.toLocaleString()}
            </p>
          </div>
        </div>
      </Card>

      {/* Quantile Evolution */}
      <Card className="border-border bg-card p-6">
        <div className="mb-6 space-y-1">
          <h3 className="text-lg font-semibold text-foreground">
            Percentile Evolution Over Time
          </h3>
          <p className="text-sm text-muted-foreground">
            Price uncertainty bands: 1%, 5%, 25%, 50% (median), 75%, 95%, 99%
          </p>
        </div>

        <ResponsiveContainer width="100%" height={300}>
          <AreaChart
            data={quantileChartData}
            margin={{ top: 5, right: 30, left: 0, bottom: 40 }}
          >
            <defs>
              <linearGradient
                id="q99-gradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={colors.danger} stopOpacity={0.15} />
                <stop offset="100%" stopColor={colors.danger} stopOpacity={0} />
              </linearGradient>
              <linearGradient
                id="q95-gradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={colors.warning} stopOpacity={0.15} />
                <stop offset="100%" stopColor={colors.warning} stopOpacity={0} />
              </linearGradient>
              <linearGradient
                id="q75-gradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={colors.secondary} stopOpacity={0.15} />
                <stop offset="100%" stopColor={colors.secondary} stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke={colors.gridline}
              vertical={false}
            />
            <XAxis
              dataKey="time"
              stroke={colors.muted}
              style={{ fontSize: 11 }}
              label={{
                value: 'Days to Maturity',
                position: 'insideBottomRight',
                offset: -10,
                fill: colors.muted,
              }}
            />
            <YAxis
              stroke={colors.muted}
              style={{ fontSize: 11 }}
              label={{
                value: 'Asset Price ($)',
                angle: -90,
                position: 'insideLeft',
                fill: colors.muted,
              }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ paddingTop: '20px' }}
              height={40}
              iconType="line"
            />

            {/* Outer confidence bands */}
            <Area
              type="monotone"
              dataKey="p99"
              fill={colors.danger}
              stroke="none"
              fillOpacity={0.1}
              name="99th Percentile Band"
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="p01"
              fill={colors.danger}
              stroke="none"
              fillOpacity={0}
              name=""
              isAnimationActive={false}
            />

            {/* Middle confidence bands */}
            <Area
              type="monotone"
              dataKey="p95"
              fill={colors.warning}
              stroke="none"
              fillOpacity={0.1}
              name="95th Percentile Band"
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="p05"
              fill={colors.warning}
              stroke="none"
              fillOpacity={0}
              name=""
              isAnimationActive={false}
            />

            {/* Inner confidence band */}
            <Area
              type="monotone"
              dataKey="q3"
              fill={colors.secondary}
              stroke="none"
              fillOpacity={0.1}
              name="Interquartile Range (Q1-Q3)"
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="q1"
              fill={colors.secondary}
              stroke="none"
              fillOpacity={0}
              name=""
              isAnimationActive={false}
            />

            {/* Median line */}
            <Line
              type="monotone"
              dataKey="median"
              stroke={colors.accent}
              strokeWidth={2}
              dot={false}
              name="Median (50th %ile)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {/* Statistical Summary */}
      <Card className="border-border bg-card p-6">
        <div className="mb-4 space-y-1">
          <h3 className="text-lg font-semibold text-foreground">
            Terminal Distribution Statistics
          </h3>
          <p className="text-sm text-muted-foreground">
            Statistical properties of simulated terminal prices
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="space-y-2 rounded-lg border border-border p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Skewness
            </p>
            <p className="text-2xl font-bold text-foreground">
              {mcResult.skewness.toFixed(3)}
            </p>
            <p className="text-xs text-muted-foreground">
              {Math.abs(mcResult.skewness) < 0.5
                ? 'Approximately symmetric'
                : mcResult.skewness > 0
                  ? 'Right-skewed (positive skew)'
                  : 'Left-skewed (negative skew)'}
            </p>
          </div>
          <div className="space-y-2 rounded-lg border border-border p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Excess Kurtosis
            </p>
            <p className="text-2xl font-bold text-foreground">
              {mcResult.kurtosis.toFixed(3)}
            </p>
            <p className="text-xs text-muted-foreground">
              {Math.abs(mcResult.kurtosis) < 0.5
                ? 'Approximately normal'
                : mcResult.kurtosis > 0
                  ? 'Fat-tailed distribution'
                  : 'Thin-tailed distribution'}
            </p>
          </div>
          <div className="space-y-2 rounded-lg border border-border p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Num Simulations
            </p>
            <p className="text-2xl font-bold text-foreground">
              {mcResult.metadata.numPaths.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">
              {mcResult.metadata.numSteps} steps each
            </p>
          </div>
          <div className="space-y-2 rounded-lg border border-border p-4">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Standard Error
            </p>
            <p className="text-2xl font-bold text-foreground">
              ${mcResult.standardError.toFixed(2)}
            </p>
            <p className="text-xs text-muted-foreground">
              Price estimate uncertainty
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
