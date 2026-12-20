# Data Provider — TradeVision AI

## Abstraction

```ts
interface MarketDataProvider {
  name: string
  getMarketOverview(): Promise<MarketOverview>
  getQuote(symbol: string): Promise<Quote>
  getCandles(symbol, interval, from, to): Promise<Candle[]>
  getOptionChain(symbol, expiry): Promise<OptionChain>
  getFutures(symbol, expiry?): Promise<FuturesContract[]>
  getExpiries(symbol): Promise<string[]>
  getPCR(symbol, expiry): Promise<PCRData>
  getMaxPain(symbol, expiry): Promise<MaxPainData>
}
```

## Implementations

### DemoMarketDataProvider (default)

- Deterministic seeded random (no Math.random for tests)
- Instruments: NIFTY, BANKNIFTY, FINNIFTY, RELIANCE, TCS, INFY, HDFCBANK, ICICIBANK
- Spot prices fixed but with slight variations
- Option chain: 31 strikes, OI decays with distance from ATM, IV 15-35%, Greeks via Black-Scholes intuition
- Candles: 100 days, trend + noise, weekends skipped
- Expiries: next 4 Thursdays + monthly last Thursday
- PCR: calculated from chain, history 20 days
- Max Pain: correct calculation per methodology
- Futures: 3 expiries, premium -0.5% to +1%
- Source: DEMO, clearly labeled in UI with violet badge

**Use when:**
- No API keys
- Development
- Testing (deterministic)
- Academic demo

### Upstox Provider (to implement)

Upstox API docs (as of 2026):
- GET /v2/option/contract — option contracts
- GET /v2/option/chain — option chain with LTP, volume, OI, prev OI, Greeks
- GET /v2/option/pcr, /oi, /max-pain — PCR, OI, Max Pain endpoints
- Auth: API key + OAuth

Implementation steps:
1. Create UpstoxMarketDataProvider implements MarketDataProvider
2. Read MARKET_DATA_API_KEY, MARKET_DATA_BASE_URL from env (server-side only)
3. Implement timeout (5s), retries with backoff (3 tries, exponential)
4. Rate-limit handling (429)
5. Normalize to our types
6. Add caching (in-memory 30s for chain, 5min for expiries)
7. Log errors with source metadata

### Zerodha Kite Connect Provider (to implement)

- Historical candles with OI
- Live market data paid tier
- Similar steps as Upstox

## Environment Variables

```
MARKET_DATA_PROVIDER=DEMO # or UPSTOX, ZERODHA
MARKET_DATA_API_KEY=...
MARKET_DATA_BASE_URL=https://api.upstox.com/v2
```

- Never expose API keys to client
- Keep provider credentials server-side
- Validate at startup, fallback to DEMO with warning if missing

## Error Handling

- Timeout: 5s
- Retries: 3 with backoff 1s, 2s, 4s
- Rate limit: respect Retry-After header, queue
- Clear provider errors: { error: "Provider unavailable", source, timestamp }
- Never fabricate live data — return error or DEMO with label

## Caching

- In-memory Map with TTL
- Chain: 30s
- Quote: 10s
- Candles: 5min
- Expiries: 1h
- Can upgrade to Redis for multi-instance

## Timestamps & Source Metadata

Every response includes:
- timestamp: ISO string
- source: DEMO | LIVE | HISTORICAL
- UI shows badge accordingly

## Why Not Scrape NSE?

NSE option-chain page terms restrict aggregation/copying. Production should use legitimate broker API. Demo provider avoids legal risk.

## Testing

- Demo provider deterministic: same symbol + expiry = same chain
- Unit tests for PCR, Max Pain with known datasets
- Integration tests mock provider

## Future

- Add HistoricalDatasetProvider for CSV backtesting
- Add WebSocket for live streaming (Upstox WebSocket, Zerodha ticker)
- Add provider health check endpoint /api/market/health
