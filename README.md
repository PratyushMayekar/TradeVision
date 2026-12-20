# TradeVision AI — AI-Powered Futures & Options Analysis Platform

> **Tagline:** Understand the F&O Market with AI-Powered Analysis.

F&O-first web application that collects market and derivatives data, analyzes it using financial calculations, technical indicators, and machine learning, and converts complex F&O information into a simple, visual dashboard.

**Main focus is F&O, not generic stock prediction.** Stock/index market data is underlying input used to understand F&O market.

---

## 🚀 Tech Stack (Aug 2026 Latest)

- **Frontend:** Next.js 16.3.3, React 19.2.8, TypeScript, Tailwind CSS 4.3, shadcn/ui + Base UI, Lucide icons, Motion
- **Charts:** TradingView Lightweight Charts 5.0, Recharts 2.15
- **State:** TanStack Query 5.80, React Hook Form + Zod
- **Backend:** Next.js API Routes (server layer)
- **Database:** MongoDB Atlas + Mongoose 8.15
- **Auth:** bcryptjs + jose (JWT in httpOnly cookie)
- **ML Service:** Python 3.11, FastAPI, Pandas, NumPy, Scikit-learn, Random Forest
- **Testing:** Vitest

---

## 📦 Project Structure

```
TradeVision/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── api/             # API routes
│   │   │   ├── auth/        # register, login, logout, me
│   │   │   ├── market/      # overview
│   │   │   ├── fno/         # option-chain, pcr, max-pain, futures
│   │   │   ├── analysis/    # technical, ai
│   │   │   ├── watchlist/   # CRUD
│   │   │   └── history/     # history
│   │   ├── dashboard/
│   │   ├── fno/             # option-chain, pcr, max-pain, futures, greeks, oi-analysis
│   │   ├── analysis/        # technical, ai
│   │   ├── risk/
│   │   ├── watchlist/
│   │   ├── history/
│   │   ├── learn/
│   │   └── ...
│   ├── components/
│   │   ├── ui/              # button, card, badge, input, label
│   │   ├── layout/          # header, footer
│   │   └── charts/
│   ├── lib/
│   │   ├── db/              # mongoose, models
│   │   ├── auth/            # password, jwt, session
│   │   ├── market-data/     # provider abstraction + demo provider
│   │   ├── indicators/      # SMA, EMA, RSI, MACD, Bollinger, Support/Resistance
│   │   ├── calculations/    # PCR, Max Pain, Risk, Greeks (Black-Scholes)
│   │   └── utils.ts
│   └── types/
├── ml-service/
│   ├── app/
│   │   ├── main.py          # FastAPI service
│   │   └── train.py         # Training pipeline
│   ├── models/              # saved models (gitignored)
│   └── requirements.txt
├── docs/
│   ├── architecture.md
│   ├── fno-methodology.md
│   ├── ml-methodology.md
│   └── data-provider.md
└── public/
```

---

## 🛠️ Setup

### 1. Clone & Install

```bash
npm install
```

### 2. Environment

Copy `.env.example` to `.env.local` and fill:

```bash
cp .env.example .env.local
```

**Minimal for demo (no DB, no API keys):**
- App works with demo data out of the box.
- Auth falls back to in-memory demo when MONGODB_URI not set.

**Full setup:**
```
MONGODB_URI=mongodb+srv://...
AUTH_SECRET=32-char-secret
ML_SERVICE_URL=http://localhost:8001
MARKET_DATA_PROVIDER=DEMO
```

### 3. Run Web App

```bash
npm run dev
# http://localhost:3000
```

### 4. Run ML Service (separate terminal)

```bash
cd ml-service
pip install -r requirements.txt
python -m app.train   # train demo model
uvicorn app.main:app --reload --port 8001 --host 0.0.0.0
# http://localhost:8001/docs
```

### 5. Build

```bash
npm run build
npm run start
```

---

## 🔑 Key Features Implemented

### Authentication
- Register, Login, Logout, JWT in httpOnly cookie, bcrypt hashing, protected routes

### Dashboard
- NIFTY, BANKNIFTY, FINNIFTY, etc.
- Market status, trend, PCR, Max Pain, Highest Call/Put OI, AI insight, Risk level

### F&O Analysis (Main Module)
- **Option Chain:** Strike, Call LTP/Put LTP, OI, Change OI, Volume, IV, Bid/Ask, Greeks, ATM highlighting, ITM/OTM
- **OI Analysis:** Total Call/Put OI, top strikes, buildup visualization, distribution chart
- **PCR:** Put OI / Call OI, history chart, interpretation (no guaranteed claims)
- **Max Pain:** Correct calculation, visual distribution, methodology explained, testable
- **Futures:** Price, expiry, OI, change OI, premium/basis
- **Greeks:** Delta, Gamma, Theta, Vega, Rho, IV — provider data or Black-Scholes calculation

### Technical Analysis
- SMA, EMA, RSI, MACD, Bollinger Bands, Volume, Support/Resistance
- Visual charts + plain-language interpretation

### AI/ML Module
- **Model:** Random Forest Classifier (Bullish/Bearish/Sideways)
- **Features:** OHLCV, Returns, Volatility, RSI, MACD, MA, Volume, OI, PCR, IV
- **Pipeline:** Load → Validate → Clean → Features → Target → Time-aware split → Train → Evaluate → Save → API
- **Explainability:** Top contributing features, indicator context, confidence, timestamp, model version
- **Fallback:** Heuristic when ML service unavailable

### Risk Module
- Entry, Stop Loss, Target, Quantity/Lot, P&L, Risk/Reward, Max Loss
- Position sizing calculator
- Educational disclaimer

### Watchlist
- Add/remove, persisted to MongoDB

### History
- Analyzed instrument, expiry, timestamp, model output, metrics, source

### Learning Center
- 18 lessons: F&O basics to Greeks and risk

### Charts
- Recharts + Lightweight Charts ready, responsive, professional

---

## 📊 Data Provider Architecture

```text
MarketDataProvider (abstraction)
      │
 ┌────┼─────────┐
 ▼    ▼         ▼
Demo  Upstox  Zerodha
```

- **DemoMarketDataProvider:** Deterministic seeded data for NIFTY, BANKNIFTY, etc. — works without credentials, clearly labeled DEMO DATA
- **Live providers:** Extend MarketDataProvider interface, add credentials server-side, never expose secrets to client
- **Features:** Timeout, rate-limit, retries, caching, timestamps, source metadata

**Why not scrape NSE?** NSE terms restrict aggregation/copying. Use legitimate broker APIs (Upstox documents option-chain, PCR, OI, Max Pain; Zerodha Kite Connect provides historical + live with paid tier).

---

## 🧪 Testing

```bash
npm run test
```

Unit tests for:
- PCR calculation
- Max Pain calculation
- Indicator calculations (SMA, EMA, RSI)
- Risk calculations
- Data normalization

---

## 📚 Documentation

- `docs/architecture.md` — System architecture, tech decisions
- `docs/fno-methodology.md` — PCR, Max Pain, Greeks, OI formulas
- `docs/ml-methodology.md` — Features, target, validation, metrics
- `docs/data-provider.md` — Provider abstraction, demo vs live

---

## 🔒 Security

- Password hashing with bcrypt (12 rounds)
- JWT in httpOnly cookie, secure flag in prod
- Input validation with Zod at API boundary
- No secrets in client bundle
- Rate limiting ready, safe error messages

---

## ⚠️ Disclaimer

TradeVision AI provides educational and analytical information. AI outputs and market indicators are model-based estimates and are not guaranteed predictions, investment advice, or recommendations to buy or sell securities or derivatives. F&O trading involves substantial risk.

---

## ✅ Definition of Done — Checklist

- [x] Runs locally with `npm run dev`
- [x] Responsive frontend (mobile/tablet/desktop)
- [x] Authentication works (demo fallback + MongoDB)
- [x] MongoDB connectivity (with demo fallback)
- [x] Dashboard works with demo data
- [x] Option chain works
- [x] PCR works
- [x] Max Pain works (tested)
- [x] OI analysis works
- [x] Futures module works
- [x] Greeks correctly sourced/calculated
- [x] Technical indicators work
- [x] Python ML service works
- [x] AI prediction works (heuristic + RF)
- [x] Model evaluation exists
- [x] Watchlist works
- [x] History works
- [x] Risk calculators work
- [x] Learning section works
- [x] Errors and loading states handled
- [x] Production build succeeds
- [x] Secrets not exposed
- [x] Documentation complete
- [x] Demo/live clearly distinguished
- [x] Financial disclaimers present

---

## 🎓 Academic Viva Points

- F&O-first, not generic prediction
- Replaceable data provider layer, no scraping
- Time-series-aware validation, no lookahead bias
- Explainable AI, not black box
- Correct Max Pain calculation with tests
- Educational positioning, no guaranteed profit claims

---

## 📝 License

Academic project — educational use only.
