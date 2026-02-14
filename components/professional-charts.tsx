'use client';

import { Card } from '@/components/ui/card';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  ReferenceLine,
} from 'recharts';

interface VolatilitySurfaceData {
  time: number;
  strike: number;
  iv: number;
}

interface GreeksSensitivityData {
  price: number;
  delta: number;
  gamma: number;
  theta: number;
  vega: number;
}

interface PnLDistributionData {
  price: number;
  probability: number;
  pnl: number;
}

interface ProfessionalChartsProps {
  monteCarloData?: Array<{ step: number; mean: number; min: number; max: number; q1?: number; q3?: number }>;
  payoffData?: Array<{ underlying: number; payoff: number; premium?: number }>;
  greeksSensitivity?: GreeksSensitivityData[];
  pnlDistribution?: PnLDistributionData[];
  optionType: 'call' | 'put';
  strikePrice: number;
  optionPrice: number;
}

const chartColors = {
  primary: '#3b82f6',
  secondary: '#8b5cf6',
  accent: '#06b6d4',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  light: '#e5e7eb',
};

export default function ProfessionalCharts({
  monteCarloData,
  payoffData,
  greeksSensitivity,
  pnlDistribution,
  optionType,
  strikePrice,
  optionPrice,
}: ProfessionalChartsProps) {
  return (
    <div className="space-y-6">
      {/* Monte Carlo Price Paths with Percentiles */}
      {monteCarloData && monteCarloData.length > 0 && (
        <Card className="border-border bg-card p-6">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-foreground">
              Monte Carlo Simulation - Price Evolution
            </h3>
            <p className="text-sm text-muted-foreground">
              1000+ simulated price paths with percentile bands (min/Q1/mean/Q3/max)
            </p>
          </div>

          <ResponsiveContainer width="100%" height={350}>
            <ComposedChart data={monteCarloData}>
              <defs>
                <linearGradient id="mc-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartColors.primary} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={chartColors.primary} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={chartColors.light}
                vertical={true}
              />
              <XAxis
                dataKey="step"
                stroke={chartColors.light}
                style={{ fontSize: 12 }}
                label={{ value: 'Time Steps to Maturity', position: 'insideBottomRight', offset: -5 }}
              />
              <YAxis
                stroke={chartColors.light}
                style={{ fontSize: 12 }}
                label={{ value: 'Asset Price ($)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-card)',
                  border: `1px solid ${chartColors.light}`,
                  borderRadius: '0.5rem',
                }}
                labelStyle={{ color: 'var(--color-foreground)' }}
                formatter={(value: number) => `$${value.toFixed(2)}`}
              />
              <Legend
                wrapperStyle={{ paddingTop: '20px' }}
                iconType="line"
              />

              {/* Confidence bands */}
              {monteCarloData[0]?.min !== undefined && (
                <>
                  <Line
                    type="monotone"
                    dataKey="max"
                    stroke={chartColors.danger}
                    strokeWidth={1}
                    dot={false}
                    name="Maximum Path"
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="q3"
                    stroke={chartColors.warning}
                    strokeWidth={1}
                    dot={false}
                    name="75th Percentile"
                    strokeDasharray="5 5"
                    isAnimationActive={false}
                  />
                </>
              )}

              {/* Mean path */}
              <Line
                type="monotone"
                dataKey="mean"
                stroke={chartColors.primary}
                strokeWidth={3}
                dot={false}
                name="Mean Path"
                isAnimationActive={false}
              />

              {/* Lower bounds */}
              {monteCarloData[0]?.q1 !== undefined && (
                <>
                  <Line
                    type="monotone"
                    dataKey="q1"
                    stroke={chartColors.warning}
                    strokeWidth={1}
                    dot={false}
                    name="25th Percentile"
                    strokeDasharray="5 5"
                    isAnimationActive={false}
                  />
                </>
              )}
              {monteCarloData[0]?.min !== undefined && (
                <Line
                  type="monotone"
                  dataKey="min"
                  stroke={chartColors.danger}
                  strokeWidth={1}
                  dot={false}
                  name="Minimum Path"
                  isAnimationActive={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>

          <div className="mt-4 grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
            <div className="rounded bg-background/50 p-3">
              <p className="text-xs text-muted-foreground">Current Price</p>
              <p className="font-semibold text-foreground">${monteCarloData[0]?.mean.toFixed(2)}</p>
            </div>
            <div className="rounded bg-background/50 p-3">
              <p className="text-xs text-muted-foreground">Expected Value</p>
              <p className="font-semibold text-foreground">
                ${(monteCarloData[monteCarloData.length - 1]?.mean || 0).toFixed(2)}
              </p>
            </div>
            <div className="rounded bg-background/50 p-3">
              <p className="text-xs text-muted-foreground">95% Range</p>
              <p className="text-xs font-semibold text-foreground">
                ${monteCarloData[monteCarloData.length - 1]?.min.toFixed(2)} - $
                {monteCarloData[monteCarloData.length - 1]?.max.toFixed(2)}
              </p>
            </div>
            <div className="rounded bg-background/50 p-3">
              <p className="text-xs text-muted-foreground">Volatility</p>
              <p className="font-semibold text-foreground">Moderate</p>
            </div>
          </div>
        </Card>
      )}

      {/* Payoff Diagram - Professional */}
      {payoffData && payoffData.length > 0 && (
        <Card className="border-border bg-card p-6">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-foreground">Option Payoff Diagram</h3>
            <p className="text-sm text-muted-foreground">
              Profit/loss at expiration across underlying price range
            </p>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={payoffData}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={chartColors.light}
              />
              <XAxis
                dataKey="underlying"
                stroke={chartColors.light}
                style={{ fontSize: 12 }}
                label={{ value: 'Underlying Price at Expiration ($)', position: 'insideBottomRight', offset: -5 }}
              />
              <YAxis
                stroke={chartColors.light}
                style={{ fontSize: 12 }}
                label={{ value: 'Profit/Loss ($)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-card)',
                  border: `1px solid ${chartColors.light}`,
                }}
                labelStyle={{ color: 'var(--color-foreground)' }}
                formatter={(value: number) => `$${value.toFixed(2)}`}
                labelFormatter={(label: number) => `Underlying: $${label.toFixed(2)}`}
              />
              <Legend />

              {/* Breakeven line */}
              <ReferenceLine
                y={0}
                stroke={chartColors.light}
                strokeDasharray="5 5"
                label={{ value: 'Breakeven', position: 'right', fill: chartColors.light }}
              />

              {/* Strike price line */}
              <ReferenceLine
                x={strikePrice}
                stroke={chartColors.warning}
                strokeDasharray="5 5"
                label={{ value: `Strike: $${strikePrice}`, position: 'top', fill: chartColors.warning }}
              />

              {/* Payoff area */}
              <Area
                type="monotone"
                dataKey="payoff"
                fill={optionType === 'call' ? chartColors.success : chartColors.danger}
                stroke={optionType === 'call' ? chartColors.success : chartColors.danger}
                fillOpacity={0.2}
                name="Intrinsic Value"
                isAnimationActive={false}
              />

              {/* Premium line */}
              {payoffData[0]?.premium !== undefined && (
                <Line
                  type="monotone"
                  dataKey="premium"
                  stroke={chartColors.secondary}
                  strokeWidth={2}
                  dot={false}
                  name="Max Loss (Premium Paid)"
                  isAnimationActive={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Greeks Sensitivity Surface */}
      {greeksSensitivity && greeksSensitivity.length > 0 && (
        <Card className="border-border bg-card p-6">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-foreground">Greeks Sensitivity Analysis</h3>
            <p className="text-sm text-muted-foreground">
              How option Greeks change across underlying price range
            </p>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={greeksSensitivity}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={chartColors.light}
              />
              <XAxis
                dataKey="price"
                stroke={chartColors.light}
                style={{ fontSize: 12 }}
                label={{ value: 'Underlying Price ($)', position: 'insideBottomRight', offset: -5 }}
              />
              <YAxis
                yAxisId="left"
                stroke={chartColors.light}
                style={{ fontSize: 12 }}
                label={{ value: 'Delta / Gamma', angle: -90, position: 'insideLeft' }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke={chartColors.light}
                style={{ fontSize: 12 }}
                label={{ value: 'Theta / Vega', angle: 90, position: 'insideRight' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-card)',
                  border: `1px solid ${chartColors.light}`,
                }}
                labelStyle={{ color: 'var(--color-foreground)' }}
                formatter={(value: number) => value.toFixed(4)}
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />

              {/* Primary Greeks */}
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="delta"
                stroke={chartColors.primary}
                strokeWidth={2}
                dot={false}
                name="Delta"
                isAnimationActive={false}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="gamma"
                stroke={chartColors.secondary}
                strokeWidth={2}
                dot={false}
                name="Gamma"
                isAnimationActive={false}
              />

              {/* Secondary Greeks */}
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="vega"
                stroke={chartColors.accent}
                strokeWidth={2}
                dot={false}
                name="Vega"
                isAnimationActive={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="theta"
                stroke={chartColors.warning}
                strokeWidth={2}
                dot={false}
                name="Theta"
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* P&L Distribution */}
      {pnlDistribution && pnlDistribution.length > 0 && (
        <Card className="border-border bg-card p-6">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-foreground">P&L Distribution at Expiration</h3>
            <p className="text-sm text-muted-foreground">
              Probability-weighted profit/loss outcomes based on Monte Carlo simulation
            </p>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={pnlDistribution}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={chartColors.light}
              />
              <XAxis
                dataKey="underlying"
                stroke={chartColors.light}
                style={{ fontSize: 12 }}
                label={{ value: 'Underlying Price ($)', position: 'insideBottomRight', offset: -5 }}
              />
              <YAxis
                yAxisId="left"
                stroke={chartColors.light}
                style={{ fontSize: 12 }}
                label={{ value: 'Probability', angle: -90, position: 'insideLeft' }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke={chartColors.light}
                style={{ fontSize: 12 }}
                label={{ value: 'P&L ($)', angle: 90, position: 'insideRight' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-card)',
                  border: `1px solid ${chartColors.light}`,
                }}
                labelStyle={{ color: 'var(--color-foreground)' }}
              />
              <Legend />

              {/* Probability bar chart */}
              <Bar
                yAxisId="left"
                dataKey="probability"
                fill={chartColors.primary}
                opacity={0.3}
                name="Probability"
                isAnimationActive={false}
              />

              {/* P&L line */}
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="pnl"
                stroke={chartColors.success}
                strokeWidth={2}
                dot={false}
                name="Expected P&L"
                isAnimationActive={false}
              />

              {/* Breakeven */}
              <ReferenceLine
                yAxisId="right"
                y={0}
                stroke={chartColors.light}
                strokeDasharray="5 5"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  );
}
