# Monte Carlo GBM - Developer Quick Reference

## 30-Second Overview

Monte Carlo simulation for asset prices using Geometric Brownian Motion:
- 489-line core engine with Box-Muller sampling
- 236-line chart component with professional visualization
- Full reproducibility with seeded RNG
- Institutional-grade fintech styling

## File Locations

| Component | File | Lines | Purpose |
|-----------|------|-------|---------|
| Engine | `/lib/monte-carlo-gbm.ts` | 489 | Core GBM simulation |
| Chart | `/components/monte-carlo-paths-chart.tsx` | 236 | Visualization |
| Demo | `/app/monte-carlo-demo/page.tsx` | 363 | Interactive UI |
| Docs | `/docs/MONTE_CARLO_PATHS_VISUALIZATION.md` | 350 | Technical guide |

## Basic Usage (Copy-Paste)

### 1. Generate Paths

```typescript
import { simulateGBM } from '@/lib/monte-carlo-gbm';

const mcResult = simulateGBM({
  S0: 100,              // Initial spot price
  mu: 0.05,             // Drift (risk-free rate)
  sigma: 0.25,          // Volatility
  T: 1,                 // Time to maturity (years)
  numPaths: 500,        // Number of paths
  numSteps: 100,        // Time steps
  seed: 42,             // Reproducible (optional)
});
```

### 2. Visualize Paths

```typescript
import { MonteCarloPathsChart } from '@/components/monte-carlo-paths-chart';

<MonteCarloPathsChart
  mcResult={mcResult}
  spotPrice={100}
  strikePrice={105}
  showStrike={true}
/>
```

## API Reference

### `simulateGBM(options)`

**Input:**
```typescript
{
  S0: number;           // Initial spot price (required)
  mu: number;           // Drift coefficient (required)
  sigma: number;        // Volatility (required)
  T: number;            // Time to maturity in years (required)
  numPaths: number;     // Number of simulated paths (required)
  numSteps: number;     // Number of time steps (required)
  seed?: number;        // Optional: for reproducibility
}
```

**Output:**
```typescript
{
  paths: number[][];                    // All simulated paths [path][step]
  statistics: PathStatistics[];         // Per-step statistics
  terminalPrices: number[];            // Final prices at T
  expectedValue: number;                // Mean of terminal prices
  standardError: number;                // Standard error
  confidence95: [number, number];      // 95% confidence interval
  skewness: number;                     // Distribution skewness
  kurtosis: number;                     // Excess kurtosis
  metadata: {
    numPaths: number;
    numSteps: number;
    dt: number;
    seed?: number;
  };
}
```

### `MonteCarloPathsChart(props)`

**Props:**
```typescript
{
  mcResult: MonteCarloResult;      // From simulateGBM()
  spotPrice: number;                // Current spot price
  strikePrice?: number;             // Optional strike price
  showStrike?: boolean;             // Show strike line? (default: true)
}
```

## Common Patterns

### Pattern 1: Quick Preview

```typescript
const mcResult = simulateGBM({
  S0: 100,
  mu: 0.05,
  sigma: 0.25,
  T: 1,
  numPaths: 250,    // Fast
  numSteps: 50,     // Minimal
});
```

### Pattern 2: Research Grade

```typescript
const mcResult = simulateGBM({
  S0: 100,
  mu: 0.05,
  sigma: 0.25,
  T: 1,
  numPaths: 1000,   // Detailed
  numSteps: 150,    // Comprehensive
  seed: 42,         // Reproducible
});
```

### Pattern 3: Real-Time Dashboard

```typescript
const [params, setParams] = useState({
  S0: 100,
  mu: 0.05,
  sigma: 0.25,
  T: 1,
  numPaths: 500,
  numSteps: 100,
});

const mcResult = useMemo(
  () => simulateGBM(params),
  [params]
);
```

### Pattern 4: Option Pricing

```typescript
// Simulate paths
const mcResult = simulateGBM({ /* ... */ });

// Calculate call payoffs at maturity
const callPayoffs = mcResult.terminalPrices.map((S_T) =>
  Math.max(S_T - strikePrice, 0)
);

// Discounted option price
const callPrice =
  (callPayoffs.reduce((a, b) => a + b) / callPayoffs.length) *
  Math.exp(-riskFreeRate * T);
```

## Parameter Guidelines

### Spot Price (S₀)
- **Range**: Any positive number (typically 50-500)
- **Example**: 100
- **Impact**: All paths scale relative to this

### Drift (μ)
- **Typical**: Risk-free rate (0.05 for 5%)
- **Range**: -0.1 to 0.2
- **Impact**: Average upward/downward trend

### Volatility (σ)
- **Typical**: 0.2-0.3 (20-30%)
- **Range**: 0.01-1.0
- **Impact**: Path spread/variance

### Time to Maturity (T)
- **Unit**: Years
- **Range**: 0.01-5
- **Example**: 1 year = 365 days

### Number of Paths
- **Quick**: 250-500
- **Research**: 1000-2000
- **Production**: 5000-10000
- **Trade-off**: More = more accurate but slower

### Number of Steps
- **Quick**: 50
- **Research**: 100-150
- **Production**: 150-250
- **Rule**: 1 step per week = numSteps = ceil(52 × T)

## Output Interpretation

### terminalPrices

Array of final prices at time T. Use for:
- Option payoff calculation
- Distribution analysis
- Statistical testing

```typescript
// Call option value
const callValue = Math.max(terminalPrice - strike, 0);

// Put option value
const putValue = Math.max(strike - terminalPrice, 0);
```

### expectedValue & confidence95

```typescript
// Expected final price
console.log(mcResult.expectedValue);  // e.g., 110.5

// 95% confidence interval
console.log(mcResult.confidence95);   // e.g., [88.2, 132.8]
// 95% probability price ends in this range
```

### statistics (Per-step)

```typescript
// At each time step:
statistics[i] = {
  mean: 105.3,      // Average price
  median: 104.8,    // Middle price
  min: 90.2,        // Minimum price
  max: 125.7,       // Maximum price
  p05: 92.5,        // 5th percentile
  p95: 118.2,       // 95th percentile
  p01: 85.1,        // 1st percentile
  p99: 130.4,       // 99th percentile
  std: 8.5,         // Standard deviation
}
```

## Common Issues & Solutions

### Issue: Paths too scattered

**Solution**: Reduce volatility parameter
```typescript
sigma: 0.15  // Was 0.25 - now tighter
```

### Issue: Paths too clustered

**Solution**: Increase volatility parameter
```typescript
sigma: 0.35  // Was 0.25 - now more spread
```

### Issue: Simulation too slow

**Solution**: Reduce paths/steps
```typescript
numPaths: 250,    // Was 1000
numSteps: 50,     // Was 100
```

### Issue: Non-reproducible results

**Solution**: Add seed parameter
```typescript
simulateGBM({
  /* ... */
  seed: 42,  // Any fixed number
});
```

### Issue: Chart looks crowded

**Solution**: Render fewer paths or adjust opacity

In `/components/monte-carlo-paths-chart.tsx`:
```typescript
const colors = {
  path: 'rgba(59, 130, 246, 0.1)',  // Was 0.15 - more transparent
};
```

## Performance Tips

1. **Pre-compute heavy sims**: Cache results with useMemo
2. **Lazy load demo**: Use dynamic imports for demo page
3. **Batch calculations**: Process 1000+ paths efficiently
4. **Fixed seeds**: Greatly speeds up testing/debugging

## Color Palette (Professional Fintech)

```typescript
const colors = {
  primary: 'rgb(59, 130, 246)',          // Blue
  accent: 'rgb(6, 182, 212)',            // Cyan
  success: 'rgb(16, 185, 129)',          // Green
  danger: 'rgb(239, 68, 68)',            // Red
  warning: 'rgb(245, 158, 11)',          // Amber
  muted: 'rgb(156, 163, 175)',           // Gray
};
```

## Key Functions (Advanced)

### Box-Muller Normal Sampling

Generates accurate normal random variables:
```typescript
function boxMullerNormal(u1: number, u2: number): [number, number] {
  const r = Math.sqrt(-2 * Math.log(u1));
  const theta = 2 * Math.PI * u2;
  return [r * Math.cos(theta), r * Math.sin(theta)];
}
```

### Percentile Calculation

```typescript
function percentile(sorted: number[], p: number): number {
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;
  
  if (lower === upper) return sorted[lower];
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}
```

## Mathematical Formula (Reference)

GBM discrete formula implemented:

$$S_{t+\Delta t} = S_t \exp\left(\left(\mu - \frac{\sigma^2}{2}\right)\Delta t + \sigma\sqrt{\Delta t} \cdot Z\right)$$

Why this works:
- Ensures S > 0 always (log-normal property)
- Correct drift with -σ²/2 adjustment
- Proper variance scaling
- Matches theoretical properties

## Testing & Validation

### Quick Validation

```typescript
const mcResult = simulateGBM({
  S0: 100,
  mu: 0.05,
  sigma: 0.25,
  T: 1,
  numPaths: 1000,
  numSteps: 100,
  seed: 42,
});

// Expected: ~105
console.log(mcResult.expectedValue);

// Expected: ~26
console.log(Math.sqrt(mcResult.standardError ** 2 * 1000));
```

### Statistical Tests

```typescript
// Test log-normality
const sorted = [...mcResult.terminalPrices].sort((a, b) => a - b);
const logReturns = sorted.map((p, i) => Math.log(p / 100));

// Skewness should be positive (~0.38)
console.log(mcResult.skewness);

// Kurtosis should be low (~0.15 for normal)
console.log(mcResult.kurtosis);
```

## Integration Examples

### With React Context

```typescript
const MCContext = createContext<MonteCarloResult | null>(null);

export function MCProvider({ children }: { children: React.ReactNode }) {
  const mcResult = useMemo(() => simulateGBM({/* ... */}), []);
  return (
    <MCContext.Provider value={mcResult}>
      {children}
    </MCContext.Provider>
  );
}
```

### With Server Actions

```typescript
'use server'

export async function runMonteCarlo(params: any) {
  return simulateGBM(params);
}
```

## Resources

- **Full Docs**: `/docs/MONTE_CARLO_PATHS_VISUALIZATION.md`
- **Theory**: `/docs/MONTE_CARLO_GBM_GUIDE.md`
- **Integration**: `/docs/MONTE_CARLO_INTEGRATION.md`
- **Tests**: `/notebooks/03-monte-carlo-validation.ipynb`
- **Demo**: `/app/monte-carlo-demo`

---

*Last updated: 2026-02-01*
