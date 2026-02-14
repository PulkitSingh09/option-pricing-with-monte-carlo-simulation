'use client';

import { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { Card } from '@/components/ui/card';
import type { MonteCarloResult } from '@/lib/monte-carlo-gbm';

interface MonteCarloPathsChartProps {
  mcResult: MonteCarloResult;
  spotPrice: number;
  strikePrice?: number;
  showStrike?: boolean;
}

// Professional fintech color palette
const colors = {
  path: 'rgba(59, 130, 246, 0.15)', // Semi-transparent blue
  spotPrice: 'rgb(16, 185, 129)', // Green
  strikePrice: 'rgb(239, 68, 68)', // Red
  gridline: 'rgba(229, 231, 235, 0.3)', // Subtle grid
  axis: 'rgb(107, 114, 128)', // Gray for axes
};

export function MonteCarloPathsChart({
  mcResult,
  spotPrice,
  strikePrice,
  showStrike = true,
}: MonteCarloPathsChartProps) {
  // Transform paths data for Recharts
  // Each data point represents a time step with all paths at that step
  const chartData = useMemo(() => {
    const numSteps = mcResult.paths[0]?.length || 0;
    const timeValues = Array.from({ length: numSteps }, (_, i) => {
      const t = (i / (numSteps - 1)) * (mcResult.metadata.dt * mcResult.metadata.numSteps);
      return (t * 365).toFixed(1); // Convert to days
    });

    return timeValues.map((timeStr, stepIndex) => {
      const dataPoint: Record<string, any> = {
        step: stepIndex,
        time: timeStr,
        timeValue: stepIndex,
      };

      // Add all paths as separate series at this time step
      mcResult.paths.forEach((path, pathIndex) => {
        dataPoint[`path${pathIndex}`] = path[stepIndex];
      });

      return dataPoint;
    });
  }, [mcResult.paths, mcResult.metadata.dt, mcResult.metadata.numSteps]);

  // Custom tooltip with clean formatting
  const CustomTooltip = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: any[];
  }) => {
    if (!active || !payload) return null;

    const data = payload[0]?.payload;
    if (!data) return null;

    return (
      <div className="rounded-lg border border-border bg-card p-3 shadow-lg">
        <p className="text-xs font-semibold text-foreground">
          Day: {data.time}
        </p>
        <p className="text-xs text-muted-foreground">
          Spot: ${spotPrice.toFixed(2)}
        </p>
        {showStrike && strikePrice && (
          <p className="text-xs text-muted-foreground">
            Strike: ${strikePrice.toFixed(2)}
          </p>
        )}
      </div>
    );
  };

  return (
    <Card className="border-border bg-card p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-foreground">
          Monte Carlo Price Paths
        </h2>
        <p className="text-sm text-muted-foreground">
          Simulated underlying asset price trajectories
        </p>
      </div>

      {/* Simulation Metadata */}
      <div className="mb-4 flex items-center gap-4 text-xs text-muted-foreground">
        <span>
          {mcResult.metadata.numPaths.toLocaleString()} paths
        </span>
        <span>•</span>
        <span>
          {mcResult.metadata.numSteps} time steps
        </span>
        <span>•</span>
        <span>Starting price: ${spotPrice.toFixed(2)}</span>
      </div>

      {/* Chart Container */}
      <div className="h-96 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 5, right: 30, left: 0, bottom: 20 }}
          >
            {/* Grid - subtle and professional */}
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={colors.gridline}
              vertical={false}
            />

            {/* Axes with clear labels */}
            <XAxis
              dataKey="time"
              stroke={colors.axis}
              style={{ fontSize: '12px' }}
              label={{
                value: 'Time (Days)',
                position: 'insideBottomRight',
                offset: -10,
                style: { fontSize: '12px', fontWeight: 500 },
              }}
            />
            <YAxis
              stroke={colors.axis}
              style={{ fontSize: '12px' }}
              label={{
                value: 'Asset Price ($)',
                angle: -90,
                position: 'insideLeftTop',
                offset: 10,
                style: { fontSize: '12px', fontWeight: 500 },
              }}
              domain={['dataMin - 5', 'dataMax + 5']}
            />

            {/* Tooltip */}
            <Tooltip content={<CustomTooltip />} />

            {/* Reference lines for spot and strike prices */}
            <ReferenceLine
              y={spotPrice}
              stroke={colors.spotPrice}
              strokeDasharray="5 5"
              label={{
                value: `Spot: $${spotPrice.toFixed(2)}`,
                position: 'right',
                fill: colors.spotPrice,
                fontSize: 12,
              }}
            />

            {showStrike && strikePrice && (
              <ReferenceLine
                y={strikePrice}
                stroke={colors.strikePrice}
                strokeDasharray="5 5"
                label={{
                  value: `Strike: $${strikePrice.toFixed(2)}`,
                  position: 'right',
                  fill: colors.strikePrice,
                  fontSize: 12,
                }}
              />
            )}

            {/* Render each path as a semi-transparent line */}
            {mcResult.paths.map((_, pathIndex) => (
              <Line
                key={`path-${pathIndex}`}
                type="monotone"
                dataKey={`path${pathIndex}`}
                stroke={colors.path}
                dot={false}
                isAnimationActive={false}
                strokeWidth={1.5}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Statistics Footer */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-border/50 bg-muted/30 p-3">
          <p className="text-xs text-muted-foreground">Expected Terminal</p>
          <p className="text-lg font-semibold text-foreground">
            ${mcResult.expectedValue.toFixed(2)}
          </p>
        </div>
        <div className="rounded-lg border border-border/50 bg-muted/30 p-3">
          <p className="text-xs text-muted-foreground">Std Deviation</p>
          <p className="text-lg font-semibold text-foreground">
            ${mcResult.terminalPrices.reduce((sum, p) => sum + (p - mcResult.expectedValue) ** 2, 0) > 0 
              ? Math.sqrt(mcResult.terminalPrices.reduce((sum, p) => sum + (p - mcResult.expectedValue) ** 2, 0) / (mcResult.terminalPrices.length - 1)).toFixed(2)
              : '0.00'}
          </p>
        </div>
        <div className="rounded-lg border border-border/50 bg-muted/30 p-3">
          <p className="text-xs text-muted-foreground">95% CI Lower</p>
          <p className="text-lg font-semibold text-foreground">
            ${mcResult.confidence95[0].toFixed(2)}
          </p>
        </div>
        <div className="rounded-lg border border-border/50 bg-muted/30 p-3">
          <p className="text-xs text-muted-foreground">95% CI Upper</p>
          <p className="text-lg font-semibold text-foreground">
            ${mcResult.confidence95[1].toFixed(2)}
          </p>
        </div>
      </div>
    </Card>
  );
}
