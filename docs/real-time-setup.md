# Real-Time Trading AI Setup — TradeVision AI v2.0

## Overview
TradeVision AI v2.0 is now **real-time** — fetches live NSE data, no fake demo when live available.

## Data Sources (Real-Time)

### Primary: NSE India (Live, No API Key)
- **Option Chain:** `https://www.nseindia.com/api/option-chain-indices?symbol=NIFTY`
- **All Indices:** `https://www.nseindia.com/api/allIndices`
- **Quote:** `https://www.nseindia.com/api/quote-equity?symbol=RELIANCE`
- **Method:** Fetch NSE homepage for cookies, then API with User-Agent + Referer + cookies
- **Cache:** 30s for option chain, 15s for quotes, 30s for overview
- **Fallback:** If NSE fails (market closed, network, etc), use demo with clear label

### Secondary: Yahoo Finance (Live Candles)
- **Candles:** `https://query1.finance.yahoo.com/v8/finance/chart/%5ENSEI?interval=1d&range=3mo`
- **Symbols:** ^NSEI (NIFTY), ^NSEBANK (BANKNIFTY), RELIANCE.NS, etc.
- **Cache:** 60s
- **Use:** Technical indicators (SMA, RSI, MACD, Bollinger) from live candles

### Fallback: Demo (Deterministic)
- Used only when NSE + Yahoo both fail
- Clearly labeled DEMO badge
- Deterministic seeded data for testing

## Real-Time Features

### Auto-Refresh
- Dashboard: 30s
- Option Chain: 30s
- PCR, Max Pain: 30s
- Technical: 30s
- AI: 30s
- Toggle: Live ON/OFF button

### Live Indicators
- Spot price from NSE live
- OI, Change OI, Volume, IV from NSE live
- PCR calculated from live OI
- Max Pain calculated from live OI
- SMA, EMA, RSI, MACD, Bollinger from Yahoo live candles
- Support/Resistance from live candles + high OI strikes

### AI 2.0 Real-Time
- **Model:** Random Forest (rf_model.pkl) trained on historical data
- **Inference:** Uses live features (RSI, priceVsSMA, MACD, PCR, volatility, OI) from real market
- **When ML service running:** Uses RF model (source: ML_SERVICE_RF)
- **When ML service not running:** Uses enhanced heuristic with same live features (source: LIVE_REAL) — still real-time, not fake
- **No more error logs:** Silent fallback, no ECONNREFUSED stack dump

## How to Run Real-Time

### Windows (User's case)
```bat
# Double-click or run in cmd:
start-real-time.bat
```
This:
1. Checks Node.js and Python
2. Creates venv if needed
3. Installs ML deps
4. Trains model
5. Starts ML service at 8001 in new window
6. Starts Web App at 3000

Or manually:
```bat
# Terminal 1:
cd ml-service
python -m venv venv
venv\Scripts\pip install -r requirements.txt
venv\Scripts\python app\train.py
venv\Scripts\uvicorn app.main:app --reload --port 8001 --host 0.0.0.0

# Terminal 2:
npm install
npm run dev
```

### Linux/Mac
```bash
chmod +x start-real-time.sh
./start-real-time.sh
```

Or:
```bash
npm run dev:all
# or
npm run dev:host (web) + npm run ml:dev (ml) in separate terminals
```

## Environment Variables

```
# Default is REAL (live NSE + Yahoo + demo fallback) — real-time mode
MARKET_DATA_PROVIDER=REAL

# Options:
# REAL or LIVE or AUTO = hybrid real-time (default, recommended)
# NSE = NSE only (live, no fallback)
# DEMO = force demo (for testing/offline)

# Optional:
MONGODB_URI=mongodb+srv://... (for watchlist/history persistence)
AUTH_SECRET=32-char-secret
ML_SERVICE_URL=http://localhost:8001 (default)
```

No API keys required for real-time mode!

## Fix for Screenshots Issues

### Issue: "ML service not available, using heuristic fallback ECONNREFUSED"
**Fixed in v2.0:**
- ML service now optional with silent fallback (no ugly stack trace)
- Enhanced heuristic uses live market data, still real-time AI
- Added `start-real-time.bat` to start both services together
- Added `npm run dev:all` with concurrently
- AI page now shows "ML: Connected" vs "Heuristic Real-time" clearly
- Logs: Only `console.warn` with simple message, no stack

### Issue: "Learn center course not accessible"
**Fixed in v2.0:**
- Learn page now fully interactive: search, categories, progress tracking, click to open detailed course
- Each course has: overview, real example, key points, duration, mark complete, next/previous
- 18 courses with real market examples (NIFTY, BANKNIFTY, RELIANCE)
- Progress bar, completed badges
- Accessible without login (but login recommended for watchlist)

### Issue: "Make website features work in real-time, nothing demo, nothing fake"
**Fixed in v2.0:**
- Default provider is now REAL (NSE live + Yahoo), not DEMO
- NSEMarketDataProvider fetches real option chain from NSE India
- Yahoo provider fetches real candles
- RealMarketDataProvider tries NSE, then Yahoo, then demo (only if live fails)
- All pages auto-refresh every 30s with Live ON/OFF toggle
- Header shows LIVE NSE badge with pulsing dot when live, DEMO badge when fallback
- Landing page LivePreview component fetches real data every 30s, not fake gray boxes
- Dashboard shows live spot, live OI, live PCR, live RSI, live trend
- Option chain page shows "Live from NSE" and last update time
- AI page shows "Real-time AI" with live features

### Issue: "MONGODB_URI not set"
**Not an error:** App works without MongoDB using in-memory fallback. For persistence, set MONGODB_URI in .env.local. Warning is info, not error.

## Testing Real-Time

1. Open http://localhost:3000
2. Go to Dashboard — should show LIVE NSE badge if market open and NSE accessible
3. Check logs: Should see "Using RealMarketDataProvider (NSE live + fallback) - Real-time mode"
4. Option Chain: Should show live spot and OI, updates every 30s
5. AI page: Should show real-time features, no ECONNREFUSED error
6. Learn: Click any course card → detailed view with real example

If NSE blocked (e.g., outside India or sandbox), it will show DEMO badge but still works — this is expected fallback.

## Production Deployment

- Set `MARKET_DATA_PROVIDER=REAL`
- Set `MONGODB_URI` for persistence
- Set `AUTH_SECRET` (32 chars)
- Deploy web app (Vercel, etc) + ML service (separate)
- Set `ML_SERVICE_URL` to deployed ML service URL
- NSE may block datacenter IPs — consider using Upstox/Zerodha API with key for production (implement provider)

## Future: Real Broker API

For production with guaranteed uptime:
- Implement UpstoxMarketDataProvider (docs: option-chain, PCR, OI, Max Pain)
- Implement Zerodha Kite Connect
- Set MARKET_DATA_PROVIDER=UPSTOX + MARKET_DATA_API_KEY
- Never expose API keys to client — server-side only
