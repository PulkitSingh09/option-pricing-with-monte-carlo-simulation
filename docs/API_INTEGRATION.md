# Option Pricing Platform - API Integration Guide

## Overview

The frontend communicates with a FastAPI backend that implements Monte Carlo simulation, deep learning models, and LLM-based reasoning for option pricing.

## Environment Variables

Add the following to your `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

For production, use your deployed FastAPI backend URL.

## API Endpoints

### 1. Price Option

**Endpoint:** `POST /api/price`

**Request:**
```json
{
  "optionType": "call",
  "spotPrice": 100,
  "strikePrice": 100,
  "timeToMaturity": 1,
  "volatility": 0.2,
  "riskFreeRate": 0.05
}
```

**Response:**
```json
{
  "optionPrice": 10.45,
  "method": "both",
  "confidenceInterval": [8.87, 12.03],
  "volatilityEffect": "Higher volatility increases option value...",
  "maturityEffect": "More time to maturity increases option value...",
  "strikeEffect": "Strike price relative to spot price...",
  "explanation": "Based on the Black-Scholes framework...",
  "monteCarloPaths": [[100, 101.2, ...], ...],
  "payoffDistribution": [
    {"bin": 80, "frequency": 5},
    {"bin": 82, "frequency": 12},
    ...
  ],
  "comparisonData": [
    {"method": "Monte Carlo", "price": 10.45},
    {"method": "Deep Learning", "price": 10.46}
  ]
}
```

### 2. Parse Natural Language

**Endpoint:** `POST /api/parse-nlp`

**Request:**
```json
{
  "description": "Price a call option on Apple stock with spot price of $150, strike at $155, expiring in 3 months with 25% volatility"
}
```

**Response:**
```json
{
  "optionType": "call",
  "spotPrice": 150,
  "strikePrice": 155,
  "timeToMaturity": 0.25,
  "volatility": 0.25,
  "riskFreeRate": 0.05
}
```

### 3. Get Greeks

**Endpoint:** `POST /api/greeks`

**Request:**
```json
{
  "optionType": "call",
  "spotPrice": 100,
  "strikePrice": 100,
  "timeToMaturity": 1,
  "volatility": 0.2,
  "riskFreeRate": 0.05
}
```

**Response:**
```json
{
  "delta": 0.637,
  "gamma": 0.0099,
  "vega": 39.45,
  "theta": -6.41,
  "rho": 53.23
}
```

### 4. Monte Carlo Simulation

**Endpoint:** `POST /api/monte-carlo`

**Request:**
```json
{
  "optionType": "call",
  "spotPrice": 100,
  "strikePrice": 100,
  "timeToMaturity": 1,
  "volatility": 0.2,
  "riskFreeRate": 0.05,
  "num_paths": 1000,
  "num_steps": 252
}
```

**Response:**
```json
{
  "paths": [[100, 101.2, ...], ...],
  "statistics": {
    "mean_price": 110.45,
    "std_price": 15.23,
    "min_price": 87.32,
    "max_price": 145.67
  }
}
```

### 5. Compare Valuation Methods

**Endpoint:** `POST /api/compare-methods`

**Request:**
```json
{
  "optionType": "call",
  "spotPrice": 100,
  "strikePrice": 100,
  "timeToMaturity": 1,
  "volatility": 0.2,
  "riskFreeRate": 0.05
}
```

**Response:**
```json
{
  "methods": [
    {"name": "Monte Carlo", "price": 10.45, "time": 0.234},
    {"name": "Deep Learning", "price": 10.46, "time": 0.089},
    {"name": "Black-Scholes", "price": 10.44, "time": 0.001}
  ],
  "consensus": 0.987
}
```

### 6. Get LLM Explanation

**Endpoint:** `POST /api/explain`

**Request:**
```json
{
  "optionType": "call",
  "spotPrice": 100,
  "strikePrice": 100,
  "timeToMaturity": 1,
  "volatility": 0.2,
  "riskFreeRate": 0.05,
  "option_price": 10.45
}
```

**Response:**
```json
{
  "explanation": "Based on the Black-Scholes framework with Monte Carlo validation, this call option is priced at $10.45..."
}
```

## Frontend Usage

### Using the Hook

```typescript
import { usePricing } from '@/hooks/use-pricing';

function MyComponent() {
  const { pricingData, loading, error, priceOption } = usePricing();

  const handlePrice = async () => {
    await priceOption({
      optionType: 'call',
      spotPrice: 100,
      strikePrice: 100,
      timeToMaturity: 1,
      volatility: 0.2,
      riskFreeRate: 0.05,
    });
  };

  return (
    <div>
      <button onClick={handlePrice} disabled={loading}>
        {loading ? 'Pricing...' : 'Price Option'}
      </button>

      {error && <p>Error: {error}</p>}
      {pricingData && <p>Price: ${pricingData.optionPrice}</p>}
    </div>
  );
}
```

### Direct API Usage

```typescript
import { pricingAPI } from '@/services/pricing-api';

const result = await pricingAPI.priceOption({
  optionType: 'call',
  spotPrice: 100,
  strikePrice: 100,
  timeToMaturity: 1,
  volatility: 0.2,
  riskFreeRate: 0.05,
});
```

## Error Handling

All API calls include error handling. Errors are caught and returned as strings:

```typescript
try {
  const result = await pricingAPI.priceOption(request);
} catch (error) {
  console.error('Pricing failed:', error.message);
}
```

## Backend Requirements

Your FastAPI backend should:

1. **Implement Monte Carlo Simulation**
   - Support configurable number of paths and steps
   - Return price paths and payoff distribution

2. **Implement Deep Learning Model**
   - Train on historical option data
   - Provide fast inference for validation

3. **Implement NLP Parsing**
   - Parse natural language option descriptions
   - Extract parameters (spot, strike, maturity, volatility, rate)

4. **Generate LLM Explanations**
   - Provide plain-English explanations of pricing
   - Explain Greeks and risk factors
   - Generate error messages

5. **CORS Support**
   - Enable CORS for frontend domain
   - Handle OPTIONS requests

## Performance Considerations

- Monte Carlo simulations (1000 paths × 252 steps) typically take 200-500ms
- Deep learning inference usually completes in 50-200ms
- NLP parsing takes 100-300ms depending on LLM backend
- Cache results when possible

## Testing

Use the provided API service to test endpoints:

```typescript
import { pricingAPI } from '@/services/pricing-api';

// Test pricing
const price = await pricingAPI.priceOption({
  optionType: 'call',
  spotPrice: 100,
  strikePrice: 100,
  timeToMaturity: 1,
  volatility: 0.2,
  riskFreeRate: 0.05,
});

// Test NLP parsing
const parsed = await pricingAPI.parseNaturalLanguage(
  'Price a call option with spot 100, strike 100, 1 year maturity'
);
```
