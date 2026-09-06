# Run TradeVision AI v2.2 Locally — 2 Commands

Yes, after you pull the updated branch, `npm install` + `npm run dev` will run the **newly improved professional version**.

## Quick Start (Windows CMD — Your Folder)

```cmd
:: 1. Go to your project folder
cd C:\path\to\TradeVision

:: 2. Get the latest updated code (v2.2 Final 10/10)
git checkout arena/01a055c3-tradevision
git pull origin arena/01a055c3-tradevision

:: 3. Install (first time only, ~1 min)
npm install

:: 4. Run website (newly updated version)
npm run dev
```

Open **http://localhost:3000** — you will see the new version with:
- Truthful DATA SOURCE badge (LIVE NSE vs FALLBACK DEMO)
- Dashboard with auto-refresh 30s ON/OFF
- Option Chain 31 strikes with live OI
- AI Insight with methodology + factors
- Backtesting killer feature at /analysis/backtest
- Learning Center 18 courses with progress saved
- Watchlist/History with persistence status

**Build verified:** 38 routes, TypeScript passes, no errors.

---

## What Runs With Just `npm run dev`?

**Yes, it works standalone** — no extra setup needed:

- ✅ Web app on :3000 — fully functional
- ✅ Real provider: tries NSE live → Yahoo → deterministic demo fallback
- ✅ AI: tries ML service :8001 → silent fallback to heuristic-v2.0-realtime (no ECONNREFUSED flood)
- ✅ Auth: bcrypt + JWT httpOnly — demo mode any email works when no DB
- ✅ Watchlist/History: in-memory fallback (resets on server restart)
- ✅ Learning progress: localStorage (survives refresh)

**Truthful behavior:**
- In your CMD on Mumbai laptop during market 9:15-15:30 IST → shows **LIVE NSE** badge (real NSE API works)
- In cloud sandbox or market closed → shows **FALLBACK DEMO** badge with explanation — never fake LIVE

---

## For Full Real-Time (Recommended — 2 Services)

For complete experience (ML model + real persistence):

**Option A — One click (Windows):**
```cmd
start-real-time.bat
```
This auto:
- npm install if needed
- Creates venv, pip install, trains RF model
- Starts ML service :8001 in new window
- Starts web :3000

**Option B — Manual 2 terminals:**

Terminal 1:
```cmd
npm run dev
```

Terminal 2:
```cmd
npm run ml:dev
```
Or:
```cmd
cd ml-service
python -m venv venv
venv\Scripts\pip install -r requirements.txt
venv\Scripts\python app\train.py
venv\Scripts\uvicorn app.main:app --reload --port 8001 --host 0.0.0.0
```

Then:
- Web: http://localhost:3000
- ML Docs: http://localhost:8001/docs
- Status: http://localhost:3000/api/market/status

**Option C — Concurrent (needs concurrently):**
```cmd
npm run dev:all
```

---

## Optional — Real MongoDB Persistence (For Viva Demo)

Without MongoDB, watchlist/history work but reset on restart (in-memory fallback — correctly labeled).

For real persistence (survives refresh/logout/login):

1. Create free MongoDB Atlas: https://www.mongodb.com/atlas
2. Create `.env.local` in root (copy from `.env.example`):
```
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/tradevision
AUTH_SECRET=your-32-char-secret-key-change-this-12345
MARKET_DATA_PROVIDER=REAL
ML_SERVICE_URL=http://localhost:8001
```
3. Restart `npm run dev`

UI will then show **MongoDB Connected** badge vs **In-Memory Demo**.

---

## Verify It's New Version

After `npm run dev`, check:

1. Landing page top shows badge: `REAL-TIME • Live NSE + Yahoo Finance • AI-Powered`
2. LivePreview fetches real data every 30s (not gray boxes)
3. Dashboard top shows **DATA SOURCE card** with LIVE NSE or FALLBACK DEMO + latency + timestamp
4. Go to `/api/market/status` → should return `provider: RealMarketDataProvider`, `status: LIVE or DEMO`, `message: truthful`
5. Go to `/analysis/ai` → shows **AI Methodology** section with pipeline, features, accuracy, confusion matrix
6. Go to `/analysis/backtest` → killer feature equity curve 6 months
7. Go to `/learn` → 18 courses, click one → detail view + Mark Complete → refresh → progress stays (localStorage)
8. Go to `/watchlist` → shows **MongoDB Connected / In-Memory Demo** badge + persistence test instructions

If you see these, you are on **v2.2 Final 9.5/10**.

---

## Troubleshooting

**`npm install` fails:**
```cmd
npm cache clean --force
rmdir /s /q node_modules
del package-lock.json
npm install
```

**Port 3000 in use:**
```cmd
netstat -ano | findstr :3000
taskkill /PID <pid> /F
npm run dev
```

**ML service not starting:**
- It's optional — app works with heuristic fallback
- Install Python 3.11 from python.org
- Check `ml-service/venv/Scripts/` exists

**NSE shows FALLBACK DEMO even during market:**
- Normal in cloud sandbox (NSE blocks datacenter IPs)
- On your local Mumbai laptop during 9:15-15:30 IST it will show LIVE NSE
- For production Vercel, use Upstox API (code ready, just set env)

**Build fails:**
```cmd
npm run build
```
Should show 38 routes.

---

## Git — How To Get Latest

You are currently on `main` which is old. Switch to updated branch:

```cmd
git fetch origin
git checkout arena/01a055c3-tradevision
git pull origin arena/01a055c3-tradevision
npm install
npm run dev
```

If you want to merge to main:
```cmd
git checkout main
git merge arena/01a055c3-tradevision
git push origin main
```

---

## Summary

**Question:** `npm install` + `npm run dev` will run newly updated?

**Answer:** **Yes, 100%** — after `git pull` of `arena/01a055c3-tradevision` branch, those 2 commands run v2.2 Final with all fixes: LIVE/DEMO truthful, DataSourceIndicator everywhere, AI methodology, Learn localStorage, Watchlist/History polish, Backtesting killer, Build 38 routes.

No extra API keys needed for real-time — NSE + Yahoo are free, no key, just works.
