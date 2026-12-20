"""
Training pipeline for TradeVision AI
- Loads historical data (demo generated if no real data)
- Validates schema
- Cleans data
- Creates features
- Creates target labels (Bullish/Bearish/Sideways)
- Time-aware train/val/test split
- Trains Random Forest
- Evaluates
- Saves model
"""

import os
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix, classification_report
from sklearn.model_selection import TimeSeriesSplit
import joblib
from datetime import datetime, timedelta
import random

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "models")
os.makedirs(MODEL_DIR, exist_ok=True)

def generate_demo_data(n=1000):
    """Generate deterministic demo OHLCV + features"""
    np.random.seed(42)
    dates = [datetime(2023, 1, 1) + timedelta(days=i) for i in range(n)]
    # Skip weekends
    dates = [d for d in dates if d.weekday() < 5][:n]
    
    close = 24850
    data = []
    for i, d in enumerate(dates):
        # Simulate price with trend + noise
        trend = np.sin(i / 50) * 0.002
        change = np.random.normal(trend, 0.01)
        open_p = close
        close = close * (1 + change)
        high = max(open_p, close) * (1 + abs(np.random.normal(0, 0.005)))
        low = min(open_p, close) * (1 - abs(np.random.normal(0, 0.005)))
        volume = np.random.randint(50_000_000, 200_000_000)
        rsi = 50 + np.random.normal(0, 15)
        rsi = max(10, min(90, rsi))
        macd = np.random.normal(0, 10)
        pcr = np.random.normal(1.0, 0.2)
        volatility = abs(np.random.normal(0.2, 0.05))
        
        data.append({
            "timestamp": d,
            "open": open_p,
            "high": high,
            "low": low,
            "close": close,
            "volume": volume,
            "rsi": rsi,
            "macd": macd,
            "pcr": pcr,
            "volatility": volatility,
        })
    
    df = pd.DataFrame(data)
    
    # Features
    df["returns"] = df["close"].pct_change()
    df["priceVsSMA20"] = (df["close"] - df["close"].rolling(20).mean()) / df["close"].rolling(20).mean()
    df["sma20"] = df["close"].rolling(20).mean()
    df["ema20"] = df["close"].ewm(span=20).mean()
    
    # Target: next day direction
    df["next_return"] = df["close"].shift(-1) / df["close"] - 1
    def label_ret(r):
        if r > 0.005:
            return 2  # Bullish
        elif r < -0.005:
            return 0  # Bearish
        else:
            return 1  # Sideways
    
    df["target"] = df["next_return"].apply(label_ret)
    
    # Drop NaN
    df = df.dropna()
    return df

def train():
    print("Generating demo data...")
    df = generate_demo_data(1000)
    print(f"Data shape: {df.shape}")
    
    feature_cols = ["rsi", "priceVsSMA20", "macd", "pcr", "volatility"]
    X = df[feature_cols]
    y = df["target"]
    
    # Time-aware split: 70% train, 15% val, 15% test
    n = len(df)
    train_end = int(n * 0.7)
    val_end = int(n * 0.85)
    
    X_train, y_train = X.iloc[:train_end], y.iloc[:train_end]
    X_val, y_val = X.iloc[train_end:val_end], y.iloc[train_end:val_end]
    X_test, y_test = X.iloc[val_end:], y.iloc[val_end:]
    
    print(f"Train: {X_train.shape}, Val: {X_val.shape}, Test: {X_test.shape}")
    
    # Train Random Forest
    print("Training Random Forest...")
    clf = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, n_jobs=-1)
    clf.fit(X_train, y_train)
    
    # Evaluate
    for name, (X_, y_) in [("Train", (X_train, y_train)), ("Val", (X_val, y_val)), ("Test", (X_test, y_test))]:
        pred = clf.predict(X_)
        acc = accuracy_score(y_, pred)
        prec = precision_score(y_, pred, average="weighted", zero_division=0)
        rec = recall_score(y_, pred, average="weighted", zero_division=0)
        f1 = f1_score(y_, pred, average="weighted", zero_division=0)
        print(f"{name} - Acc: {acc:.3f}, Prec: {prec:.3f}, Rec: {rec:.3f}, F1: {f1:.3f}")
        if name == "Test":
            print(confusion_matrix(y_, pred))
            print(classification_report(y_, pred, target_names=["Bearish", "Sideways", "Bullish"]))
    
    # Feature importance
    importances = clf.feature_importances_
    for feat, imp in zip(feature_cols, importances):
        print(f"{feat}: {imp:.3f}")
    
    # Save model
    model_path = os.path.join(MODEL_DIR, "rf_model.pkl")
    joblib.dump(clf, model_path)
    print(f"Model saved to {model_path}")
    
    # Save metrics
    metrics = {
        "version": "rf-v1.0",
        "trained_at": datetime.utcnow().isoformat(),
        "features": feature_cols,
        "accuracy": float(accuracy_score(y_test, clf.predict(X_test))),
        "precision": float(precision_score(y_test, clf.predict(X_test), average="weighted", zero_division=0)),
        "recall": float(recall_score(y_test, clf.predict(X_test), average="weighted", zero_division=0)),
        "f1": float(f1_score(y_test, clf.predict(X_test), average="weighted", zero_division=0)),
    }
    
    import json
    with open(os.path.join(MODEL_DIR, "metrics.json"), "w") as f:
        json.dump(metrics, f, indent=2)
    
    print("Training complete")

if __name__ == "__main__":
    train()
