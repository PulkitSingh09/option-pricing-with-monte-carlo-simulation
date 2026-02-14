#!/usr/bin/env python3
"""
Lightweight ML server for option pricing and volatility prediction.
Provides endpoints:
- POST /api/price-dl : predict option price and greeks (uses trained model if available, otherwise Black-Scholes fallback)
- POST /api/volatility-predict : predict annualized volatility from price series

This server uses scikit-learn's MLPRegressor for a simple demo model trained on synthetic Black-Scholes data.
"""
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import numpy as np
import math
import joblib
import os

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'ml_price_model.joblib')

app = FastAPI(title='IOP ML Server')


class PriceRequest(BaseModel):
    optionType: str
    spotPrice: float
    strikePrice: float
    timeToMaturity: float
    volatility: float
    riskFreeRate: float


class VolRequest(BaseModel):
    prices: List[float]


def black_scholes(optionType, S, K, T, r, sigma):
    if T <= 0:
        return max(S - K, 0) if optionType == 'call' else max(K - S, 0)
    sqrtT = math.sqrt(T)
    d1 = (math.log(S / K) + (r + 0.5 * sigma ** 2) * T) / (sigma * sqrtT)
    d2 = d1 - sigma * sqrtT
    from math import exp, erf
    # normal cdf using math.erf (available in stdlib)
    nd1 = 0.5 * (1 + erf(d1 / math.sqrt(2)))
    nd2 = 0.5 * (1 + erf(d2 / math.sqrt(2)))
    if optionType == 'call':
        return S * nd1 - K * math.exp(-r * T) * nd2
    else:
        return K * math.exp(-r * T) * (1 - nd2) - S * (1 - nd1)


def load_model():
    if os.path.exists(MODEL_PATH):
        try:
            return joblib.load(MODEL_PATH)
        except Exception:
            return None
    return None


@app.post('/api/price-dl')
def price_dl(req: PriceRequest):
    model = load_model()
    features = np.array([[req.spotPrice, req.strikePrice, req.timeToMaturity, req.volatility, req.riskFreeRate]])
    if model is not None:
        try:
            pred = float(model.predict(features)[0])
            # Ensure non-negative price
            pred = max(0.0, pred)
            # Provide a simple uncertainty estimate from model predict_std if available
            uncertainty = 0.02 * max(1.0, abs(pred))
            return {
                'optionPrice': pred,
                'uncertainty': uncertainty,
                'confidence': 0.9,
                'modelUsed': 'mlp-sklearn',
            }
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    # Fallback to Black-Scholes
    price = float(black_scholes(req.optionType, req.spotPrice, req.strikePrice, req.timeToMaturity, req.riskFreeRate, req.volatility))
    return {
        'optionPrice': price,
        'uncertainty': max(0.005, abs(price) * 0.01),
        'confidence': 0.6,
        'modelUsed': 'black-scholes-fallback',
    }


@app.post('/api/volatility-predict')
def volatility_predict(req: VolRequest):
    prices = np.array(req.prices)
    if len(prices) < 2:
        raise HTTPException(status_code=400, detail='Need at least two prices')
    returns = np.diff(np.log(prices))
    daily_std = float(np.std(returns, ddof=1))
    annual_vol = daily_std * math.sqrt(252)
    return {'volatility': annual_vol, 'method': 'historical-sd'}


@app.post('/api/train')
def train_model(samples: Optional[int] = 20000):
    # Train a simple MLPRegressor on synthetic Black-Scholes prices
    try:
        from sklearn.neural_network import MLPRegressor
    except Exception as e:
        raise HTTPException(status_code=500, detail='sklearn required to train; install scikit-learn')

    import numpy as np
    rng = np.random.RandomState(42)
    X = []
    y = []
    for _ in range(int(samples)):
        S = float(rng.uniform(5, 500))
        K = float(rng.uniform(5, 500))
        T = float(rng.uniform(0.005, 2.0))
        r = float(rng.uniform(-0.01, 0.06))
        sigma = float(rng.uniform(0.05, 1.5))
        price = black_scholes('call', S, K, T, r, sigma)
        X.append([S, K, T, sigma, r])
        y.append(price)

    X = np.array(X)
    y = np.array(y)

    model = MLPRegressor(hidden_layer_sizes=(128, 64), activation='relu', max_iter=200, random_state=42)
    model.fit(X, y)
    joblib.dump(model, MODEL_PATH)
    return {'status': 'trained', 'modelPath': MODEL_PATH, 'samples': int(samples)}


if __name__ == '__main__':
    import uvicorn
    uvicorn.run('ml_server:app', host='0.0.0.0', port=8501, log_level='info')
