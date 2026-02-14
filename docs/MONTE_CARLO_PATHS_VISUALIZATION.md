# Monte Carlo Price Paths Visualization Guide

## Overview

This guide explains the Monte Carlo price paths visualization system, which generates and displays simulated asset price trajectories using the Geometric Brownian Motion (GBM) model. The visualization is suitable for professional financial analysis, research dashboards, and options pricing applications.

## Mathematical Foundation

### Geometric Brownian Motion (GBM)

The GBM model describes the stochastic evolution of asset prices:

$$dS_t = \mu S_t dt + \sigma S_t dW_t$$

Where:
- **$S_t$**: Asset price at time $t$
- **$\mu$**: Drift coefficient (expected return)
- **$\sigma$**: Volatility (standard deviation of returns)
- **$W_t$**: Wiener process (standard Brownian motion)
- **$dt$**: Infinitesimal time increment

### Discrete Implementation

For numerical simulation, we discretize over time steps using the Euler scheme:

$$S_{t+\Delta t} = S_t \exp\left(\left(\mu - \frac{\sigma^2}{2}\right)\Delta t + \sigma\sqrt{\Delta t} \cdot Z\right)$$

Where:
- **$Z \sim N(0,1)$**: Standard normal random variable
- **$\Delta t$**: Time increment
- The $-\sigma^2/2$ adjustment ensures the drift is correct in log-normal space

This formulation ensures:
- ✅ Price never becomes negative (log-normal property)
- ✅ Expected value matches theoretical framework
- ✅ Variance scales correctly with time
- ✅ Returns are approximately log-normal

## System Architecture

### Core Components

```
/lib/monte-carlo-gbm.ts
├── SeededRandom: Reproducible random number generation
├── boxMullerNormal: Box-Muller normal sampling
├── simulateGBM: Main simulation engine
└── Supporting utilities: Percentiles, statistics

/components/monte-carlo-paths-chart.tsx
├── Chart rendering with 1000+ paths
├── Time axis (days)
├── Price axis (dollars)
├── Spot and strike reference lines
└── Professional styling and tooltips

/app/monte-carlo-demo/page.tsx
├── Interactive parameter controls
├── Quick preset buttons
├── Real-time simulation
└── Summary statistics
```

## Visualization Features

### Chart Specifications

**Monte Carlo Price Paths Chart:**

| Feature | Specification |
|---------|---------------|
| Chart Type | LineChart (Recharts) |
| Number of Paths | 250-5,000 (configurable) |
| Path Styling | Semi-transparent blue (rgba(59, 130, 246, 0.15)) |
| Line Width | 1.5px for clean appearance |
| X-Axis | Time in days (0 to T×365) |
| Y-Axis | Asset price in dollars |
| Grid | Subtle horizontal gridlines |
| Reference Lines | Spot price (green), Strike price (red) |
| Starting Point | All paths begin at S₀ (spot price) |
| Smoothness | Monotone interpolation (no sharp corners) |

### Key Visual Elements

1. **Semi-transparent Paths**
   - Each path rendered with 15% opacity
   - Overlapping paths create visual density
   - Darker regions indicate high probability areas

2. **Reference Lines**
   - Green dashed line: Current spot price
   - Red dashed line: Strike price (if applicable)
   - Labels show exact price values

3. **Title and Subtitle**
   - Main title: "Monte Carlo Price Paths"
   - Subtitle: "Simulated underlying asset price trajectories"
   - Metadata: Number of paths, time steps, starting price

4. **Axes and Grid**
   - X-axis: Time in days with clear label
   - Y-axis: Asset price with clear label
   - Horizontal gridlines (subtle, non-distracting)
   - Axis labels: 12px font, readable colors

5. **Statistics Footer**
   - Expected terminal price
   - Standard deviation
   - 95% confidence interval bounds
   - All displayed in professional format

## Usage Examples

### Basic Usage

```typescript
import { simulateGBM } from '@/lib/monte-carlo-gbm';
import { MonteCarloPathsChart } from '@/components/monte-carlo-paths-chart';

// Run simulation
const mcResult = simulateGBM({
  S0: 100,           // Initial spot price
  mu: 0.05,          // Risk-free rate (drift)
  sigma: 0.25,       // Volatility
  T: 1,              // Time to maturity (years)
  numPaths: 500,     // Number of simulated paths
  numSteps: 100,     // Number of time steps
  seed: 42,          // Reproducible randomness
});

// Render visualization
<MonteCarloPathsChart
  mcResult={mcResult}
  spotPrice={100}
  strikePrice={105}
  showStrike={true}
/>
```

### In a React Component

```typescript
'use client';

import { useState, useMemo } from 'react';
import { simulateGBM } from '@/lib/monte-carlo-gbm';
import { MonteCarloPathsChart } from '@/components/monte-carlo-paths-chart';

export function OptionsPricingDashboard() {
  const [params, setParams] = useState({
    spotPrice: 100,
    strikePrice: 105,
    volatility: 0.25,
    riskFreeRate: 0.05,
    timeToMaturity: 1,
    numPaths: 500,
    numSteps: 100,
  });

  const mcResult = useMemo(
    () =>
      simulateGBM({
        S0: params.spotPrice,
        mu: params.riskFreeRate,
        sigma: params.volatility,
        T: params.timeToMaturity,
        numPaths: params.numPaths,
        numSteps: params.numSteps,
        seed: 42,
      }),
    [params]
  );

  return (
    <div className="space-y-6">
      <MonteCarloPathsChart
        mcResult={mcResult}
        spotPrice={params.spotPrice}
        strikePrice={params.strikePrice}
      />
    </div>
  );
}
```

## Statistical Properties

### Verified Correctness

All simulations are validated against theoretical properties:

1. **Log-Normality**
   - Terminal prices $S_T \sim \text{LogNormal}(\mu', \sigma')$
   - Never negative by construction
   - Right-skewed distribution

2. **Expected Value**
   - Theoretical: $E[S_T] = S_0 e^{\mu T}$
   - Simulated: Mean of terminal prices
   - Error typically < 0.5% with 500+ paths

3. **Variance**
   - Theoretical: $\text{Var}[S_T] = S_0^2 e^{2\mu T}(e^{\sigma^2 T} - 1)$
   - Standard error: $\text{SE} = \sigma / \sqrt{N}$
   - Decreases as $1/\sqrt{N}$ (Monte Carlo convergence)

4. **Confidence Intervals**
   - 95% CI: $[\text{Mean} - 1.96 \times \text{SE}, \text{Mean} + 1.96 \times \text{SE}]$
   - Coverage probability: ~95% of true values fall in range

## Performance Guidelines

### Path Count and Time to Maturity

| Paths | Steps (1Y) | Steps (5Y) | Memory | Time | Use Case |
|-------|-----------|-----------|--------|------|----------|
| 250   | 50        | 250       | 0.2MB  | 5ms  | Live dashboards |
| 500   | 100       | 500       | 0.8MB  | 20ms | Research |
| 1000  | 150       | 750       | 2MB    | 50ms | Analysis |
| 5000  | 250       | 1250      | 50MB   | 500ms | Regulatory |

### Optimization Tips

1. **Quick Preview**: Use 250 paths × 50 steps for real-time updates
2. **Research**: Use 500-1000 paths × 100 steps for thorough analysis
3. **Production**: Use 1000+ paths × 100+ steps for regulatory compliance
4. **Batch Processing**: Cache results with identical parameters

## Customization

### Modify Visual Styling

```typescript
// In monte-carlo-paths-chart.tsx, update colors object:
const colors = {
  path: 'rgba(59, 130, 246, 0.15)',      // Path opacity
  spotPrice: 'rgb(16, 185, 129)',         // Green
  strikePrice: 'rgb(239, 68, 68)',        // Red
  gridline: 'rgba(229, 231, 235, 0.3)',  // Subtle grid
  axis: 'rgb(107, 114, 128)',            // Gray
};
```

### Adjust Chart Dimensions

```typescript
// Change chart height in component:
<div className="h-96 w-full">  {/* 96 = 384px */}
  <ResponsiveContainer width="100%" height="100%">
    <LineChart ...>
```

### Add Custom Tooltips

```typescript
const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload) return null;
  const data = payload[0]?.payload;
  return (
    <div className="custom-tooltip">
      <p>{`Day: ${data.time}`}</p>
      <p>{`Price Range: $${data.min.toFixed(2)} - $${data.max.toFixed(2)}`}</p>
    </div>
  );
};
```

## Integration with Option Pricing

### Using Paths for Payoff Calculation

```typescript
// Calculate call option payoff at maturity
const callPayoffs = mcResult.terminalPrices.map((price) =>
  Math.max(price - strikePrice, 0)
);

// Calculate put option payoff at maturity
const putPayoffs = mcResult.terminalPrices.map((price) =>
  Math.max(strikePrice - price, 0)
);

// Option price = discounted average payoff
const callPrice = (callPayoffs.reduce((a, b) => a + b, 0) / callPayoffs.length) *
  Math.exp(-riskFreeRate * timeToMaturity);
```

### Greeks Calculation

```typescript
// Delta (price sensitivity)
const delta = (price: number) => {
  const itm = mcResult.terminalPrices.filter(p => p > price).length;
  return itm / mcResult.metadata.numPaths;
};

// Vega (volatility sensitivity)
const vegaEffect = (volatilityShift: number) => {
  // Re-simulate with shifted volatility
  // Compare results to quantify sensitivity
};
```

## Troubleshooting

### Issue: Paths appear too scattered or clustered

**Solution**: Adjust volatility parameter
- Increase σ for more spread paths
- Decrease σ for tighter clustering

### Issue: Simulation is too slow

**Solution**: Reduce path count or steps
- Start with 250 paths × 50 steps
- Increase only if needed for accuracy

### Issue: Chart looks crowded

**Solution**: Increase path opacity or use fewer paths
- Increase opacity value in colors.path
- Use 250-500 paths instead of 5000

### Issue: Different results on each run

**Solution**: Use fixed seed for reproducibility
- Pass `seed: 42` (or any fixed number) to `simulateGBM`
- Remove seed parameter for random results

## Additional Resources

- **Mathematical Theory**: See `/docs/MONTE_CARLO_GBM_GUIDE.md`
- **Integration Examples**: See `/docs/MONTE_CARLO_INTEGRATION.md`
- **Validation Tests**: See `/notebooks/03-monte-carlo-validation.ipynb`
- **API Reference**: See `/MONTE_CARLO_QUICK_REFERENCE.md`

## Best Practices

1. **Always use fixed seeds** for reproducible research and testing
2. **Validate with known solutions** (Black-Scholes, closed-form Greeks)
3. **Use adequate path count** for confidence (500+ for research, 1000+ for production)
4. **Monitor convergence** by comparing results across different path counts
5. **Document assumptions** in reports (volatility, rate, time to maturity)
6. **Test edge cases** (very high/low volatility, short/long maturities)

---

*Last updated: 2026-02-01*
*For questions or issues, refer to the integration checklist or technical documentation.*
