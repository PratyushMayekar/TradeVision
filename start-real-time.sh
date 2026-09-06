#!/bin/bash
echo "Starting TradeVision AI - Real-Time Mode"
echo "========================================"
echo ""

echo "Checking Node.js..."
if ! command -v node &> /dev/null; then
  echo "Node.js not found! Install from https://nodejs.org"
  exit 1
fi
node --version

echo ""
echo "Installing dependencies if needed..."
if [ ! -d "node_modules" ]; then
  echo "Installing npm packages..."
  npm install
fi

echo ""
echo "Checking Python..."
PYTHON_CMD="python3"
if ! command -v python3 &> /dev/null; then
  if ! command -v python &> /dev/null; then
    echo "Python not found! Continuing without ML service - heuristic AI will be used"
    PYTHON_CMD=""
  else
    PYTHON_CMD="python"
  fi
fi

if [ -n "$PYTHON_CMD" ]; then
  echo "Setting up ML service..."
  cd ml-service
  if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    $PYTHON_CMD -m venv venv
  fi
  echo "Installing ML dependencies..."
  ./venv/bin/pip install -r requirements.txt
  echo "Training AI model..."
  ./venv/bin/python app/train.py
  cd ..
  
  echo ""
  echo "Starting ML service in background..."
  cd ml-service
  ./venv/bin/uvicorn app.main:app --reload --port 8001 --host 0.0.0.0 &
  ML_PID=$!
  cd ..
  echo "ML Service PID: $ML_PID at http://localhost:8001"
  sleep 3
fi

echo ""
echo "The app uses REAL-TIME data:"
echo "- NSE India live option chain (no API key needed)"
echo "- Yahoo Finance live candles"
echo "- Falls back to demo only when NSE unavailable"
echo ""
echo "For REAL-TIME mode, no API keys required!"
echo "For MongoDB (optional), set MONGODB_URI in .env.local"
echo ""
echo "Starting Web App at http://localhost:3000"
echo "Press Ctrl+C to stop both services"
echo ""

# Trap to kill ML service on exit
if [ -n "$ML_PID" ]; then
  trap "echo 'Stopping ML service...'; kill $ML_PID; exit" INT TERM
fi

npm run dev
