# Architecture — TradeVision AI

## Overview
TradeVision AI is a monorepo-style Next.js 16.3 + React 19.2 + TypeScript + Tailwind 4.3 application with Python FastAPI ML service and MongoDB Atlas.

## High-Level Diagram

```
User Browser
    ↓
Next.js 16.3 Frontend (App Router, RSC, Client Components)
    ↓
Next.js API Routes (/api/*)
    ├── Auth (JWT httpOnly)
    ├── Market Data Provider Layer
    ├── F&O Calculations (PCR, Max Pain, Greeks)
    ├── Technical Indicators
    ├── Watchlist/History (MongoDB)
    └── Proxy to ML Service
            ↓
        FastAPI ML Service :8001
            ├── /predict (Random Forest)
            ├── /metrics
            └── Model files (joblib)
    ↓
MongoDB Atlas
    ├── users
    ├── watchlists
    ├── predictions
    ├── analysis_history
    └── model_versions
```

## Tech Decisions

### Why Next.js 16.3 + React 19.2?
- Latest stable with instant navigation, performance improvements
- App Router for file-based routing, layouts, loading states
- Server Components for data fetching, Client Components for interactivity
- Single JS backend instead of separate Express

### Why Tailwind 4.3 + shadcn/ui?
- Tailwind 4 is current as of May 2026, optimized
- shadcn/ui switched to Base UI default in July 2026 — accessible, customizable
- Dark-first fintech terminal design

### Why MongoDB Atlas?
- Managed, search/vector capabilities, 2026 updates
- Flexible schema for watchlists, predictions, history
- Mongoose for validation

### Why FastAPI for ML?
- Python ecosystem for ML (pandas, scikit-learn)
- FastAPI for async, auto docs, easy integration
- Separate service avoids JS/Python coupling

### Why Demo Provider?
- NSE terms restrict scraping
- Broker APIs (Upstox, Zerodha) require credentials and paid tiers
- Demo provider allows development without keys, clearly labeled

## Data Flow

1. User selects NIFTY + Expiry
2. Frontend calls `/api/fno/option-chain?symbol=NIFTY&expiry=...`
3. API route calls `getMarketDataProvider()` → Demo or Live
4. Provider returns normalized OptionChain
5. Frontend renders table, calculates PCR, Max Pain client or server
6. For AI: `/api/analysis/ai` → fetches candles, PCR, indicators → calls ML service → returns AIResult with features
7. Watchlist/history persisted to MongoDB if configured, else in-memory demo

## Security

- bcrypt 12 rounds
- JWT HS256 with jose, httpOnly cookie, secure in prod, sameSite lax
- Zod validation at API boundary
- No secrets in client bundle
- Rate limiting ready (can add upstash or custom)

## Performance

- Server/Client boundary: heavy calculations server-side
- Caching: provider results cached in memory (can add Redis)
- Charts: Lightweight Charts for large candle data, Recharts for OI/PCR
- Tables: virtualized? For now horizontal scroll, sticky headers
- Bundle: Next.js automatic code splitting

## Scalability

- Stateless API routes → horizontal scale
- ML service separate → scale independently
- MongoDB Atlas → auto scale
- Provider abstraction → add new broker without changing UI

## Limitations

- Demo data deterministic, not real-time
- Live provider needs implementation per broker API docs
- ML model trained on demo data — for academic demo, not production trading
- No real-money order execution (intentionally excluded)
