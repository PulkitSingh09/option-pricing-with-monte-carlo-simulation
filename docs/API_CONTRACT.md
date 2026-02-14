# Intelligent Option Pricing Platform - API Contract

## Overview

This document specifies the complete API contract for the Intelligent Option Pricing Platform, including:
- Request/response schemas
- Error handling
- Data validation
- Example payloads
- Natural language to structured parameter mapping

---

## Base URL

```
http://localhost:8000  (development)
https://api.pricing-platform.example.com  (production)
```

---

## Authentication

Currently uses API key in headers (production implementation):

```
Authorization: Bearer YOUR_API_KEY
```

---

## Request/Response Format

All requests and responses use JSON format with proper Content-Type headers:

```
Content-Type: application/json
```

---

## 1. Price Option

### Endpoint

```
POST /api/price
```

### Purpose

Calculate fair market value of an option using multiple methods (Monte Carlo, Deep Learning, Black-Scholes).

### Request Schema

```typescript
{
  "optionType": "call" | "put",        // required: "call" or "put"
  "spotPrice": number,                 // required: current stock price (>0)
  "strikePrice": number,               // required: strike price (>0)
  "timeToMaturity": number,            // required: years until expiration (>0, ≤10)
  "volatility": number,                // required: annualized volatility (0.01-2.0)
  "riskFreeRate": number,              // optional: risk-free rate, default 0.05 (-0.05 to 0.15)
  "pricingMethod": "dl" | "mc" | "ensemble",  // optional: default "ensemble"
  "numPaths": number,                  // optional: MC simulation paths, default 1000
  "numSteps": number                   // optional: MC time steps, default 252
}
```

### Request Validation

```json
{
  "constraints": {
    "optionType": "must be 'call' or 'put'",
    "spotPrice": "must be > 0",
    "strikePrice": "must be > 0",
    "timeToMaturity": "must be > 0 and ≤ 10 years",
    "volatility": "should be 0.01 (1%) to 2.0 (200%)",
    "riskFreeRate": "should be -5% to 15%"
  }
}
```

### Response Schema (Success 200)

```typescript
{
  "success": true,
  "timestamp": "2026-02-01T10:30:00Z",
  "request": {
    // Echo of input request
  },
  "pricing": {
    "optionPrice": number,              // Fair value in dollars
    "currency": "USD",
    "method": "dl" | "mc" | "ensemble", // Method used
    "confidence": number                // 0-1: Model confidence
  },
  "riskMetrics": {
    "delta": number,                    // Rate of change with spot price
    "gamma": number,                    // Rate of change of delta
    "vega": number,                     // Sensitivity to volatility (per 1% change)
    "theta": number,                    // Daily time decay
    "rho": number                       // Sensitivity to interest rate
  },
  "uncertainty": {
    "confidenceInterval95": [
      number,                           // Lower bound
      number                            // Upper bound
    ],
    "standardError": number,
    "methodology": "95% CI from Monte Carlo simulation"
  },
  "methodology": {
    "description": "Pricing based on Black-Scholes framework with Monte Carlo validation",
    "assumptions": [
      "European-style option (no early exercise)",
      "Log-normal distribution of returns",
      "Constant volatility",
      "No dividend payments",
      "No transaction costs"
    ]
  },
  "explanation": "LLM-generated explanation in plain English",
  "governanceWarnings": [
    "Optional warnings about input extremes or model limitations"
  ]
}
```

### Example Request

```bash
curl -X POST http://localhost:8000/api/price \
  -H "Content-Type: application/json" \
  -d '{
    "optionType": "call",
    "spotPrice": 150,
    "strikePrice": 155,
    "timeToMaturity": 0.25,
    "volatility": 0.25,
    "riskFreeRate": 0.05,
    "pricingMethod": "ensemble",
    "numPaths": 5000
  }'
```

### Example Response

```json
{
  "success": true,
  "timestamp": "2026-02-01T10:30:00Z",
  "pricing": {
    "optionPrice": 4.523,
    "currency": "USD",
    "method": "ensemble",
    "confidence": 0.89
  },
  "riskMetrics": {
    "delta": 0.456,
    "gamma": 0.0234,
    "vega": 12.34,
    "theta": -0.045,
    "rho": 8.92
  },
  "uncertainty": {
    "confidenceInterval95": [4.12, 4.92],
    "standardError": 0.1045,
    "methodology": "95% CI from Monte Carlo simulation with 5000 paths"
  },
  "explanation": "This call option with spot $150, strike $155, 3-month expiration, and 25% volatility is priced at $4.52. The delta of 0.46 indicates the option will gain approximately $0.46 for every $1 increase in the underlying stock price. With vega of 12.34, a 1% increase in implied volatility would increase the option price by $0.12. Time decay (theta) is -$0.045 per day, meaning the option loses value daily as expiration approaches.",
  "governanceWarnings": []
}
```

---

## 2. Parse Natural Language

### Endpoint

```
POST /api/parse-nlp
```

### Purpose

Convert natural language option descriptions to structured parameters.

### Request Schema

```typescript
{
  "description": string,               // Natural language option description
  "context": {                         // optional context
    "defaultSpot": number,             // Default spot price if not specified
    "defaultRate": number,             // Default risk-free rate
    "marketConditions": string         // e.g., "bullish", "bearish", "neutral"
  }
}
```

### Response Schema (Success 200)

```typescript
{
  "success": true,
  "timestamp": "2026-02-01T10:30:00Z",
  "parsed": {
    "optionType": "call" | "put",
    "spotPrice": number,
    "strikePrice": number,
    "timeToMaturity": number,
    "volatility": number,
    "riskFreeRate": number
  },
  "confidence": number,                // 0-1: Parse confidence
  "interpretations": [                 // Alternative interpretations if ambiguous
    {
      "optionType": "call",
      "spotPrice": 150,
      "confidence": 0.95
    }
  ],
  "ambiguities": [                     // Fields that were inferred/assumed
    "Spot price inferred from context as $150",
    "Option type specified as call"
  ]
}
```

### Example Request

```bash
curl -X POST http://localhost:8000/api/parse-nlp \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Price a 3-month call option on Apple stock. Spot is 150, strike at 155, assuming 25% volatility and 5% interest rate."
  }'
```

### Example Response

```json
{
  "success": true,
  "timestamp": "2026-02-01T10:30:00Z",
  "parsed": {
    "optionType": "call",
    "spotPrice": 150,
    "strikePrice": 155,
    "timeToMaturity": 0.25,
    "volatility": 0.25,
    "riskFreeRate": 0.05
  },
  "confidence": 0.98,
  "interpretations": [],
  "ambiguities": []
}
```

---

## 3. Get Greeks

### Endpoint

```
POST /api/greeks
```

### Purpose

Calculate option sensitivity metrics (Greeks).

### Request Schema

```typescript
{
  "optionType": "call" | "put",
  "spotPrice": number,
  "strikePrice": number,
  "timeToMaturity": number,
  "volatility": number,
  "riskFreeRate": number
}
```

### Response Schema (Success 200)

```typescript
{
  "success": true,
  "timestamp": "2026-02-01T10:30:00Z",
  "greeks": {
    "delta": number,      // ∂V/∂S: Change per $1 stock move
    "gamma": number,      // ∂²V/∂S²: Convexity (1/day)
    "vega": number,       // ∂V/∂σ: Sensitivity to 1% volatility change
    "theta": number,      // ∂V/∂t: Daily time decay
    "rho": number         // ∂V/∂r: Per 1% rate change
  },
  "greeksDescription": {
    "delta": "This option will gain/lose this amount for each $1 move in the underlying stock",
    "gamma": "Higher gamma means delta changes faster as stock moves",
    "vega": "Sensitivity to implied volatility changes",
    "theta": "Daily time decay - negative theta means value decreases each day",
    "rho": "Sensitivity to interest rate changes"
  }
}
```

### Example Response

```json
{
  "success": true,
  "timestamp": "2026-02-01T10:30:00Z",
  "greeks": {
    "delta": 0.456,
    "gamma": 0.0234,
    "vega": 12.34,
    "theta": -0.045,
    "rho": 8.92
  },
  "greeksDescription": {
    "delta": "For every $1 the stock rises, this option gains approximately $0.46",
    "gamma": "Delta will increase by 0.0234 for each $1 stock move",
    "vega": "A 1% increase in volatility increases the option value by $0.12",
    "theta": "The option loses $0.045 in value each day (time decay)",
    "rho": "A 1% increase in interest rates increases option value by $0.089"
  }
}
```

---

## 4. Monte Carlo Simulation

### Endpoint

```
POST /api/monte-carlo
```

### Purpose

Run Monte Carlo simulation for option pricing with detailed path outputs.

### Request Schema

```typescript
{
  "optionType": "call" | "put",
  "spotPrice": number,
  "strikePrice": number,
  "timeToMaturity": number,
  "volatility": number,
  "riskFreeRate": number,
  "numPaths": number,        // Number of simulation paths (default: 1000)
  "numSteps": number,        // Time steps per path (default: 252)
  "returnPaths": boolean     // Include full paths in response? (default: false)
}
```

### Response Schema (Success 200)

```typescript
{
  "success": true,
  "timestamp": "2026-02-01T10:30:00Z",
  "simulation": {
    "optionPrice": number,
    "stdError": number,
    "confidenceInterval95": [number, number],
    "statistics": {
      "meanTerminalPrice": number,
      "stdDevTerminalPrice": number,
      "minTerminalPrice": number,
      "maxTerminalPrice": number
    }
  },
  "payoffDistribution": [
    {
      "binCenter": number,
      "frequency": number,
      "probability": number
    }
  ],
  "paths": [                 // Optional, if returnPaths=true
    [100, 101.23, 102.45, ...],  // Path 1
    [100, 99.87, 100.12, ...]    // Path 2
  ]
}
```

---

## 5. Compare Methods

### Endpoint

```
POST /api/compare-methods
```

### Purpose

Compare option prices from multiple valuation methods.

### Request Schema

```typescript
{
  "optionType": "call" | "put",
  "spotPrice": number,
  "strikePrice": number,
  "timeToMaturity": number,
  "volatility": number,
  "riskFreeRate": number
}
```

### Response Schema (Success 200)

```typescript
{
  "success": true,
  "timestamp": "2026-02-01T10:30:00Z",
  "methods": [
    {
      "name": "Black-Scholes",
      "price": number,
      "latency": number,  // milliseconds
      "confidence": number,  // 0-1
      "notes": "Analytical solution, assumes European option"
    },
    {
      "name": "Monte Carlo",
      "price": number,
      "latency": number,
      "confidence": number,
      "standardError": number,
      "notes": "1000 paths, 252 steps"
    },
    {
      "name": "Deep Learning",
      "price": number,
      "latency": number,
      "confidence": number,
      "notes": "Neural network trained on historical data"
    }
  ],
  "consensus": number,  // 0-1: Agreement between methods
  "recommendation": "string"  // Which method to use
}
```

---

## Error Responses

### 400 Bad Request

Invalid input parameters:

```json
{
  "success": false,
  "error": "VALIDATION_ERROR",
  "message": "spotPrice must be greater than 0",
  "details": {
    "field": "spotPrice",
    "value": -100,
    "constraint": "must be > 0"
  }
}
```

### 422 Unprocessable Entity

Input out of normal range (but still processable):

```json
{
  "success": false,
  "error": "OUT_OF_RANGE",
  "message": "Input parameters outside typical trading range",
  "warnings": [
    "Spot/strike ratio is extreme (0.1)",
    "Option expires in less than 1 day"
  ],
  "canProceed": true
}
```

### 429 Too Many Requests

Rate limit exceeded:

```json
{
  "success": false,
  "error": "RATE_LIMIT_EXCEEDED",
  "message": "Too many requests",
  "retryAfter": 60
}
```

### 500 Internal Server Error

Server error:

```json
{
  "success": false,
  "error": "INTERNAL_ERROR",
  "message": "An unexpected error occurred",
  "requestId": "req_abc123def456",
  "timestamp": "2026-02-01T10:30:00Z"
}
```

---

## Batch Processing

### Endpoint

```
POST /api/batch-price
```

### Purpose

Price multiple options in a single request.

### Request Schema

```typescript
{
  "options": [
    {
      "id": "opt_1",
      "optionType": "call",
      "spotPrice": 100,
      "strikePrice": 100,
      "timeToMaturity": 1,
      "volatility": 0.2,
      "riskFreeRate": 0.05
    },
    // ... more options
  ]
}
```

### Response Schema (Success 200)

```typescript
{
  "success": true,
  "timestamp": "2026-02-01T10:30:00Z",
  "results": [
    {
      "id": "opt_1",
      "pricing": { /* same as /api/price response */ }
    }
  ],
  "statistics": {
    "totalProcessed": number,
    "totalSuccessful": number,
    "totalFailed": number,
    "avgLatency": number
  }
}
```

---

## Rate Limiting

- **Tier 1 (Free)**: 100 requests/hour
- **Tier 2 (Professional)**: 10,000 requests/hour
- **Tier 3 (Enterprise)**: Unlimited

Headers included in all responses:

```
X-RateLimit-Limit: 10000
X-RateLimit-Remaining: 9987
X-RateLimit-Reset: 1706780400
```

---

## Versioning

Current API version: **v1.0**

All requests should include:

```
Accept: application/json;version=1.0
```

---

## Authentication Errors

### Invalid or Missing API Key

```json
{
  "success": false,
  "error": "UNAUTHORIZED",
  "message": "Invalid or missing API key"
}
```

### Expired API Key

```json
{
  "success": false,
  "error": "FORBIDDEN",
  "message": "API key has expired. Please refresh your credentials."
}
```

---

## Best Practices

1. **Always validate input parameters client-side** before making requests
2. **Use ensemble method** for production pricing (provides validation via multiple approaches)
3. **Cache results** when possible (pricing doesn't change frequently)
4. **Monitor confidence scores** - flags model limitations
5. **Handle governance warnings** - inform users of limitations
6. **Implement exponential backoff** for rate limit errors (429)
7. **Log request IDs** for debugging and support

---

## Testing Endpoint

```
GET /api/health
```

Quick test to verify API availability:

```json
{
  "status": "healthy",
  "version": "1.0.0",
  "timestamp": "2026-02-01T10:30:00Z"
}
```
