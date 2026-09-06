@echo off
echo Starting TradeVision AI - Real-Time Mode
echo ========================================
echo.

echo Checking Node.js...
node --version
if %errorlevel% neq 0 (
  echo Node.js not found! Install from https://nodejs.org
  pause
  exit /b 1
)

echo.
echo Installing dependencies if needed...
if not exist node_modules (
  echo Installing npm packages...
  call npm install
)

echo.
echo Checking Python...
python --version
if %errorlevel% neq 0 (
  echo Python not found! Trying python3...
  python3 --version
  if %errorlevel% neq 0 (
    echo Python not found! Install from https://python.org
    echo Continuing without ML service - heuristic AI will be used
    goto :start_web
  )
  set PYTHON=python3
) else (
  set PYTHON=python
)

echo.
echo Setting up ML service...
cd ml-service
if not exist venv (
  echo Creating virtual environment...
  %PYTHON% -m venv venv
)
echo Installing ML dependencies...
call venv\Scripts\pip install -r requirements.txt
echo Training AI model...
call venv\Scripts\python app\train.py
cd ..

:start_web
echo.
echo Starting services...
echo Web App: http://localhost:3000
echo ML Service: http://localhost:8001
echo.
echo The app uses REAL-TIME data:
echo - NSE India live option chain (no API key needed)
echo - Yahoo Finance live candles
echo - Falls back to demo only when NSE unavailable
echo.
echo For REAL-TIME mode, no API keys required!
echo For MongoDB (optional), set MONGODB_URI in .env.local
echo.

echo Starting ML service in background...
start "TradeVision ML" cmd /k "cd ml-service && venv\Scripts\uvicorn app.main:app --reload --port 8001 --host 0.0.0.0"

echo Waiting 3 seconds for ML service...
timeout /t 3 /nobreak >nul

echo Starting Web App...
echo Open http://localhost:3000 in your browser
echo.
call npm run dev

pause
