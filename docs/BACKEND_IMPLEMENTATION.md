# Backend Implementation Guide - FastAPI

This guide provides a reference implementation for the FastAPI backend that powers the option pricing platform.

## Project Structure

```
backend/
├── app/
│   ├── main.py              # FastAPI app setup
│   ├── api/
│   │   ├── pricing.py       # Pricing endpoints
│   │   ├── nlp.py          # NLP parsing endpoints
│   │   └── models.py       # Pydantic models
│   ├── services/
│   │   ├── monte_carlo.py  # Monte Carlo simulation
│   │   ├── deep_learning.py # DL model inference
│   │   ├── black_scholes.py # Black-Scholes formula
│   │   └── llm.py          # LLM integration
│   └── utils/
│       └── greeks.py       # Greeks calculation
├── requirements.txt
└── .env
```

## Setup

### 1. Install Dependencies

```bash
pip install fastapi uvicorn numpy scipy scikit-learn tensorflow torch

# For LLM support
pip install openai langchain

# For NLP parsing
pip install spacy transformers
```

### 2. FastAPI Application

**app/main.py:**
```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import pricing, nlp

app = FastAPI(title="Option Pricing API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://yourdomain.com"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(pricing.router)
app.include_router(nlp.router)

@app.get("/health")
def health_check():
    return {"status": "healthy"}
```

## Pricing Service Implementation

### 1. Black-Scholes Formula

**app/services/black_scholes.py:**
```python
import numpy as np
from scipy.stats import norm

def black_scholes(S, K, T, r, sigma, option_type='call'):
    """
    Calculate option price using Black-Scholes formula
    
    Args:
        S: Spot price
        K: Strike price
        T: Time to maturity (years)
        r: Risk-free rate
        sigma: Volatility
        option_type: 'call' or 'put'
    """
    d1 = (np.log(S / K) + (r + 0.5 * sigma ** 2) * T) / (sigma * np.sqrt(T))
    d2 = d1 - sigma * np.sqrt(T)
    
    if option_type == 'call':
        price = S * norm.cdf(d1) - K * np.exp(-r * T) * norm.cdf(d2)
    else:  # put
        price = K * np.exp(-r * T) * norm.cdf(-d2) - S * norm.cdf(-d1)
    
    return price

def calculate_greeks(S, K, T, r, sigma, option_type='call'):
    """Calculate option Greeks"""
    d1 = (np.log(S / K) + (r + 0.5 * sigma ** 2) * T) / (sigma * np.sqrt(T))
    d2 = d1 - sigma * np.sqrt(T)
    
    # Delta
    delta = norm.cdf(d1) if option_type == 'call' else norm.cdf(d1) - 1
    
    # Gamma
    gamma = norm.pdf(d1) / (S * sigma * np.sqrt(T))
    
    # Vega
    vega = S * norm.pdf(d1) * np.sqrt(T) / 100
    
    # Theta
    theta1 = -S * norm.pdf(d1) * sigma / (2 * np.sqrt(T))
    theta2 = r * K * np.exp(-r * T)
    if option_type == 'call':
        theta = theta1 - theta2
    else:
        theta = theta1 + theta2
    
    # Rho
    rho = K * T * np.exp(-r * T)
    if option_type == 'call':
        rho *= norm.cdf(d2)
    else:
        rho *= -norm.cdf(-d2)
    
    return {
        'delta': delta,
        'gamma': gamma,
        'vega': vega,
        'theta': theta,
        'rho': rho
    }
```

### 2. Monte Carlo Simulation

**app/services/monte_carlo.py:**
```python
import numpy as np

def monte_carlo_simulation(S, K, T, r, sigma, num_paths=1000, num_steps=252, option_type='call'):
    """
    Monte Carlo simulation for option pricing
    
    Args:
        S: Spot price
        K: Strike price
        T: Time to maturity
        r: Risk-free rate
        sigma: Volatility
        num_paths: Number of simulation paths
        num_steps: Number of time steps
        option_type: 'call' or 'put'
    """
    dt = T / num_steps
    paths = np.zeros((num_paths, num_steps + 1))
    paths[:, 0] = S
    
    # Generate paths
    for i in range(1, num_steps + 1):
        Z = np.random.standard_normal(num_paths)
        paths[:, i] = paths[:, i-1] * np.exp(
            (r - 0.5 * sigma ** 2) * dt + sigma * np.sqrt(dt) * Z
        )
    
    # Calculate payoffs
    if option_type == 'call':
        payoffs = np.maximum(paths[:, -1] - K, 0)
    else:
        payoffs = np.maximum(K - paths[:, -1], 0)
    
    # Discount and calculate statistics
    option_price = np.exp(-r * T) * np.mean(payoffs)
    std_error = np.std(payoffs) / np.sqrt(num_paths)
    confidence_interval = (
        option_price - 1.96 * std_error,
        option_price + 1.96 * std_error
    )
    
    # Payoff distribution
    bins = np.linspace(paths[:, -1].min(), paths[:, -1].max(), 20)
    hist, _ = np.histogram(paths[:, -1], bins=bins)
    
    return {
        'price': option_price,
        'confidence_interval': confidence_interval,
        'paths': paths.tolist(),
        'payoff_distribution': [
            {'bin': float(bins[i]), 'frequency': int(hist[i])}
            for i in range(len(hist))
        ],
        'std_error': std_error
    }
```

### 3. API Endpoints

**app/api/pricing.py:**
```python
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services import black_scholes, monte_carlo

router = APIRouter(prefix="/api")

class PricingRequest(BaseModel):
    optionType: str
    spotPrice: float
    strikePrice: float
    timeToMaturity: float
    volatility: float
    riskFreeRate: float

@router.post("/price")
async def price_option(request: PricingRequest):
    try:
        # Black-Scholes pricing
        bs_price = black_scholes.black_scholes(
            request.spotPrice,
            request.strikePrice,
            request.timeToMaturity,
            request.riskFreeRate,
            request.volatility,
            request.optionType
        )
        
        # Monte Carlo simulation
        mc_result = monte_carlo.monte_carlo_simulation(
            request.spotPrice,
            request.strikePrice,
            request.timeToMaturity,
            request.riskFreeRate,
            request.volatility,
            num_paths=1000,
            num_steps=252,
            option_type=request.optionType
        )
        
        # Greeks
        greeks = black_scholes.calculate_greeks(
            request.spotPrice,
            request.strikePrice,
            request.timeToMaturity,
            request.riskFreeRate,
            request.volatility,
            request.optionType
        )
        
        return {
            "optionPrice": mc_result['price'],
            "method": "both",
            "confidenceInterval": mc_result['confidence_interval'],
            "volatilityEffect": f"Vega: {greeks['vega']:.2f}",
            "maturityEffect": f"Theta: {greeks['theta']:.2f}",
            "strikeEffect": f"Delta: {greeks['delta']:.2f}",
            "explanation": f"This {request.optionType} option is priced at ${mc_result['price']:.2f}...",
            "monteCarloPaths": mc_result['paths'][:100],  # Send subset
            "payoffDistribution": mc_result['payoff_distribution'],
            "comparisonData": [
                {"method": "Monte Carlo", "price": mc_result['price']},
                {"method": "Black-Scholes", "price": bs_price}
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/greeks")
async def get_greeks(request: PricingRequest):
    try:
        greeks = black_scholes.calculate_greeks(
            request.spotPrice,
            request.strikePrice,
            request.timeToMaturity,
            request.riskFreeRate,
            request.volatility,
            request.optionType
        )
        return greeks
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
```

### 4. NLP Parsing

**app/api/nlp.py:**
```python
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import re

router = APIRouter(prefix="/api")

class NLPRequest(BaseModel):
    description: str

@router.post("/parse-nlp")
async def parse_nlp(request: NLPRequest):
    try:
        text = request.description.lower()
        
        # Extract parameters using regex
        spot_match = re.search(r'spot\s*(?:price)?\s*(?:of\s*)?[\$]?(\d+\.?\d*)', text)
        strike_match = re.search(r'strike\s*(?:price)?\s*(?:of\s*)?[\$]?(\d+\.?\d*)', text)
        time_match = re.search(r'(\d+\.?\d*)\s*(?:months?|years?)', text)
        vol_match = re.search(r'(?:volatility|vol)\s*(?:of\s*)?(\d+\.?\d*)\%?', text)
        
        # Determine option type
        option_type = 'call' if 'call' in text else 'put' if 'put' in text else 'call'
        
        # Parse maturity to years
        time_value = float(time_match.group(1)) if time_match else 1
        if 'month' in text:
            time_value /= 12
        
        return {
            "optionType": option_type,
            "spotPrice": float(spot_match.group(1)) if spot_match else 100,
            "strikePrice": float(strike_match.group(1)) if strike_match else 100,
            "timeToMaturity": time_value,
            "volatility": float(vol_match.group(1)) / 100 if vol_match else 0.2,
            "riskFreeRate": 0.05
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
```

## Running the Backend

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`

Documentation at `http://localhost:8000/docs`

## Production Deployment

1. Set environment variables for LLM API keys
2. Load pre-trained deep learning models
3. Configure proper error handling and logging
4. Enable request validation and rate limiting
5. Use a production ASGI server (Gunicorn, Uvicorn with workers)
6. Deploy to cloud platform (AWS, Google Cloud, Heroku, etc.)
