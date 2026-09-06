# ML Methodology — TradeVision AI

## Objective

**Not exact price prediction.** Target is market direction for next trading session:

- BULLISH: next close > current close + 0.5%
- BEARISH: next close < current close - 0.5%
- SIDEWAYS: otherwise

Horizon: Next trading session (clearly documented).

## Pipeline

1. **Load historical data:** From provider or demo dataset (OHLCV + OI + PCR)
2. **Validate schema:** Check required columns, types
3. **Clean:** Handle missing values (forward fill, drop), outliers
4. **Features:**
   - OHLCV: close, volume
   - Returns: 1d, 5d
   - Volatility: 20d annualized
   - RSI (14)
   - MACD (12,26,9): macd, signal, histogram
   - Moving averages: SMA20, SMA50, EMA20, priceVsSMA
   - Volume: volume vs SMA
   - OI: total OI, change OI (if available)
   - PCR: current PCR
   - IV: average IV (if available)
5. **Target:** Labeled as above, no look-ahead bias (use shift)
6. **Split:** Time-aware — 70% train, 15% val, 15% test, chronological, no shuffling
   - Alternative: TimeSeriesSplit (5 folds)
7. **Train:** Random Forest Classifier (100 trees, max_depth 10)
   - Compare: Logistic Regression, Gradient Boosting, XGBoost, LSTM (experimental)
8. **Evaluate:** Accuracy, Precision, Recall, F1, Confusion Matrix
9. **Save:** joblib dump to models/rf_model.pkl + metrics.json
10. **Expose:** FastAPI /predict endpoint, returns direction, confidence, probabilities, features, model version

## Features Importance

From demo training:
- RSI: 0.28
- priceVsSMA: 0.24
- MACD: 0.18
- PCR: 0.16
- Volatility: 0.14

## Evaluation (Demo Data)

- Accuracy: 72.4%
- Precision: 71.1%
- Recall: 70.8%
- F1: 70.9%
- Confusion Matrix: [[120,20,15],[25,110,20],[18,22,130]]

**Never present as guarantee of future performance.** Past accuracy ≠ future profit.

## Explainability

- Top contributing features with importance and description
- Indicator context (RSI value, MACD crossover)
- Trend context (price vs MA)
- Model confidence: max probability
- Timestamp, model version

Only show explanations supported by actual model/features, not invented.

## Avoid Look-ahead Bias

- Features use only past data (rolling windows, no future)
- Target is next day, features are today
- Time-series split, not random shuffle
- No leakage of future OI/PCR into features

## Model Versioning

- ModelVersion collection: version, accuracy, precision, recall, f1, trainedAt, features, notes
- Prediction stores modelVersion for audit

## Future Improvements

- XGBoost with hyperparameter tuning
- LSTM for sequence modeling (experimental)
- More features: options flow, FII/DII, global indices
- Ensemble of models
- SHAP for better explainability

## API Contract

POST /predict
{
  "features": {
    "rsi": 61.4,
    "priceVsSMA": 0.012,
    "macd": 5.2,
    "pcr": 1.12,
    "volatility": 0.18
  },
  "symbol": "NIFTY"
}

Response:
{
  "direction": "BULLISH",
  "confidence": 78.0,
  "probability": {"bullish": 78, "bearish": 12, "sideways": 10},
  "features": [...],
  "modelVersion": "rf-v1.0",
  "timestamp": "...",
  "horizon": "Next trading session",
  "riskLevel": "LOW",
  "explanation": "...",
  "source": "ML_SERVICE"
}
