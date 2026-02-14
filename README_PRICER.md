# Option Pricer Service

This small utility demonstrates the `services/option_pricer.ts` pipeline in this repository. It:

- Extracts parameters from structured inputs or unstructured text
- Runs simple sentiment analysis to adjust volatility
- Simulates GBM Monte Carlo paths using `lib/monte-carlo-gbm.ts`
- Optionally calls a Deep Learning pricing API via `lib/deep-learning-pricing.ts` and blends results
- Returns price, confidence interval, and Greeks (Delta, Vega, Gamma, Theta)

Files added:

- `services/option_pricer.ts` - Main pricer implementation
- `services/ml_server.py` - Optional local ML server (FastAPI) for price and volatility predictions
- `services/train_ml.py` - Helper script to trigger training on the ML server
- `scripts/run_pricer_simple.js` - Example runner script (Node)

How to run (development):

1. (Optional) Start the local ML server (Python 3.9+, FastAPI, scikit-learn, joblib required):

```bash
python -m venv .venv
source .venv/bin/activate    # on Windows use: .venv\Scripts\activate
pip install fastapi uvicorn scikit-learn joblib mpmath requests
python services/ml_server.py
```

2. Train the model (optional):

```bash
python services/train_ml.py --samples 20000
```

3. Start mock DL and RAG servers (if not already running):

```bash
node services/dl_mock_server.js &
node services/rag_server.js &
```

4. Run the sample pricer (uses the mock DL by default; to use local ML set env `USE_LOCAL_ML=1`):

```bash
# Use mock DL (default)
node scripts/run_pricer_simple.js

# Use the local ML server for DL pricing
USE_LOCAL_ML=1 node scripts/run_pricer_simple.js
```

Notes:

- The ML server listens on port 8501 by default and exposes `/api/price-dl` and `/api/volatility-predict`.
- Training uses synthetic Black–Scholes samples and trains a small MLP; this is only for demonstration and will not match a production-grade DL model.

*** End of README ***