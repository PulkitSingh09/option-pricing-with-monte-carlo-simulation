# Monte Carlo GBM - Quick Reference Card

## One-Liner Usage

```typescript
// Generate 10k paths, calculate option price, show 4 professional charts
const mc = simulateGBM(100, 105, 0.25, 0.05, 0.20, 10000, 100);
const price = calculateOptionPrice(mc.terminalPrices, 105, 'call', 0.05, 0.25);
// → <MonteCarloVisualization mcResult={mc} spotPrice={100} strikePrice={105} optionType="call" />
```

## Import Statements

```typescript
// Core engine
import {
  simulateGBM,
  calculateOptionPrice,
  calculateGreeksFromPaths,
  convergenceAnalysis,
  type MonteCarloResult,
  type PathStatistics,
} from '@/lib/monte-carlo-gbm';

// Visualization
import { MonteCarloVisualization } from '@/components/monte-carlo-visualization';
```

## API Reference

### `simulateGBM()`

```typescript
simulateGBM(
  spotPrice: number,              // Current asset price
  strikePrice: number,            // Strike (not used in simulation, for validation)
  timeToMaturity: number,         // Years to expiration
  riskFreeRate: number,           // Annual risk-free rate
  volatility: number,             // Annual volatility
  numPaths: number = 1000,        // Number of simulation paths
  numSteps: number = 100,         // Time steps per path
  seed?: number                   // Optional random seed
): MonteCarloResult

// Returns
{
  paths: number[][],              // All simulated paths
  statistics: PathStatistics[],   // Stats at each time step
  terminalPrices: number[],       // Final prices
  expectedValue: number,          // Mean terminal price
  standardError: number,          // SE of estimate
  confidence95: [number, number], // 95% CI
  skewness: number,               // Distribution skewness
  kurtosis: number,               // Distribution kurtosis
  metadata: { numPaths, numSteps, dt, seed }
}
```

### `calculateOptionPrice()`

```typescript
calculateOptionPrice(
  terminalPrices: number[],       // From simulateGBM().terminalPrices
  strikePrice: number,            // Strike price
  optionType: 'call' | 'put',     // Option type
  riskFreeRate: number,           // Annual risk-free rate
  timeToMaturity: number          // Years to expiration
): {
  price: number,                  // Option price
  standardError: number,          // Estimation uncertainty
  confidence95: [number, number]  // 95% confidence interval
}
```

### `calculateGreeksFromPaths()`

```typescript
calculateGreeksFromPaths(
  spotPrice: number,
  strikePrice: number,
  timeToMaturity: number,
  riskFreeRate: number,
  volatility: number,
  optionType: 'call' | 'put',
  bump: number = 0.01            // Perturbation size
): {
  delta: number,                  // Price sensitivity to spot
  gamma: number,                  // Delta sensitivity (curvature)
  vega: number,                   // Sensitivity to volatility
  theta: number                   // Time decay
}
```

### `convergenceAnalysis()`

```typescript
convergenceAnalysis(
  spotPrice: number,
  strikePrice: number,
  timeToMaturity: number,
  riskFreeRate: number,
  volatility: number,
  optionType: 'call' | 'put'
): Array<{
  numPaths: number,
  price: number,
  standardError: number,
  ci95: [number, number]
}>
// Tests [100, 250, 500, 1000, 2500, 5000, 10000] paths
```

## Parameter Guidelines

### Time to Maturity
```typescript
1 day     = 1/365 = 0.00274
1 week    = 7/365 = 0.01918
1 month   = 30/365 = 0.08219
3 months  = 90/365 = 0.25
6 months  = 180/365 = 0.49
1 year    = 1.0
```

### Volatility (Annualized)
```typescript
10%  = 0.10    // Very stable, bonds
20%  = 0.20    // Stable stock
30%  = 0.30    // Moderate volatility
50%  = 0.50    // High volatility, tech stock
80%  = 0.80    // Very high volatility, growth stock
```

### Interest Rates (Annual)
```typescript
0%    = 0.00
1%    = 0.01
2%    = 0.02
5%    = 0.05
10%   = 0.10
```

## Configuration Presets

### Preset 1: Quick Preview (≈ 10ms)
```typescript
simulateGBM(spot, strike, T, r, sigma, 
  numPaths = 500,
  numSteps = 25)
```
✅ Fast | ⚠️ Noisy | ❌ Not for production

### Preset 2: Research (≈ 50ms)
```typescript
simulateGBM(spot, strike, T, r, sigma, 
  numPaths = 5000,
  numSteps = 100)
```
✅ Good balance | ✅ Acceptable accuracy | ✅ Development

### Preset 3: Production (≈ 200ms)
```typescript
simulateGBM(spot, strike, T, r, sigma, 
  numPaths = 10000,
  numSteps = 150,
  seed = 12345)
```
✅ Production ready | ✅ Reproducible | ✅ Trading

### Preset 4: Regulatory (≈ 3s)
```typescript
simulateGBM(spot, strike, T, r, sigma, 
  numPaths = 50000,
  numSteps = 250,
  seed = 12345)
```
✅ Audit-grade | ✅ Full precision | ⚠️ Slow

## Common Patterns

### Pattern 1: Basic Call Option Pricing
```typescript
const mc = simulateGBM(100, 100, 0.25, 0.05, 0.20, 5000, 100);
const callPrice = calculateOptionPrice(mc.terminalPrices, 100, 'call', 0.05, 0.25);
console.log(`Call: $${callPrice.price.toFixed(2)}`);
```

### Pattern 2: Greeks for Hedging
```typescript
const greeks = calculateGreeksFromPaths(100, 100, 0.25, 0.05, 0.20, 'call');
console.log(`Buy ${Math.abs(1/greeks.delta)} shares to delta-hedge`);
```

### Pattern 3: Accuracy Verification
```typescript
const results = convergenceAnalysis(100, 100, 0.25, 0.05, 0.20, 'call');
console.table(results);
// Shows price converges as N increases
```

### Pattern 4: Display in React
```typescript
export function PricingDisplay() {
  const mc = simulateGBM(100, 105, 0.25, 0.05, 0.20, 5000);
  return (
    <MonteCarloVisualization
      mcResult={mc}
      spotPrice={100}
      strikePrice={105}
      optionType="call"
    />
  );
}
```

## Validation Checklist

- [ ] Expected terminal ≈ S₀·exp(r·T)?
- [ ] Standard error decreases as 1/√N?
- [ ] Terminal prices never negative?
- [ ] Skewness > 0 (right-skewed)?
- [ ] Call Delta in (0, 1)?
- [ ] Put Delta in (-1, 0)?
- [ ] Gamma always positive?
- [ ] Same seed → identical results?

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| "Time to maturity must be positive" | T = 0 | Use T > 0, e.g., T = 1/365 |
| "Volatility must be positive" | σ = 0 | Use σ > 0, e.g., σ = 0.20 |
| "Spot price must be positive" | S₀ ≤ 0 | Use S₀ > 0 |
| "At least 100 paths required" | N < 100 | Use N ≥ 100 |
| Prices explode | σ too high | Check units (should be 0.20 not 20) |

## Performance Tips

1. **Reduce path count for quick feedback**
   ```typescript
   // Fast preview: 500 paths instead of 5000
   ```

2. **Increase steps for longer maturities**
   ```typescript
   numSteps = Math.ceil(50 * T / 0.1)  // ~50 steps per 0.1 year
   ```

3. **Cache results for repeated parameters**
   ```typescript
   const cache = new Map();
   const key = `${S}-${K}-${T}`;
   if (cache.has(key)) return cache.get(key);
   ```

4. **Use web worker for heavy simulations**
   ```typescript
   const worker = new Worker('mc-worker.js');
   // Move simulateGBM() to worker thread
   ```

## Mathematical Reference

### GBM Formula
$$S_T = S_0 \exp\left(\left(r - \frac{\sigma^2}{2}\right)T + \sigma\sqrt{T}Z\right)$$

### Expected Terminal Price
$$E[S_T] = S_0 e^{rT}$$

### Standard Error
$$SE = \frac{\sigma}{\sqrt{N}}$$

### Confidence Interval (95%)
$$[E - 1.96 \times SE, E + 1.96 \times SE]$$

## File Locations

| File | Purpose | Size |
|------|---------|------|
| `/lib/monte-carlo-gbm.ts` | Core engine | 489 lines |
| `/components/monte-carlo-visualization.tsx` | 4 charts | 745 lines |
| `/docs/MONTE_CARLO_GBM_GUIDE.md` | Theory & best practices | 388 lines |
| `/docs/MONTE_CARLO_INTEGRATION.md` | Implementation guide | 398 lines |
| `/notebooks/03-monte-carlo-validation.ipynb` | Validation tests | 295 lines |

## Recommended Reading Order

1. This quick reference (5 min)
2. `/docs/MONTE_CARLO_INTEGRATION.md` - Complete example (15 min)
3. `/docs/MONTE_CARLO_GBM_GUIDE.md` - Theory deep dive (30 min)
4. `/notebooks/03-monte-carlo-validation.ipynb` - Run tests (20 min)

## Still Have Questions?

1. Check inline code comments in `/lib/monte-carlo-gbm.ts`
2. Review parameter validation in the source
3. Run convergence analysis to understand behavior
4. Compare with analytical Black-Scholes for sanity checks
