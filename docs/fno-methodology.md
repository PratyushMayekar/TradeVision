# F&O Methodology — TradeVision AI

## Option Chain

Source: NSE official option-chain page exposes OI, change in OI, volume, IV, LTP, bids/asks, strike. Our data model mirrors that.

Columns:
- CALL: OI, change OI, volume, IV, LTP, change, bid, ask, Greeks
- CENTER: strike
- PUT: bid, ask, change, LTP, IV, volume, change OI, OI

ATM highlighting: strike where |strike - spot|/spot <= 0.5%

## OI Analysis

- Total Call OI = Σ Call OI
- Total Put OI = Σ Put OI
- Highest Call OI = strike with max Call OI (resistance)
- Highest Put OI = strike with max Put OI (support)
- OI Buildup:
  - Long Buildup: Price ↑ + OI ↑
  - Short Buildup: Price ↓ + OI ↑
  - Short Covering: Price ↑ + OI ↓
  - Long Unwinding: Price ↓ + OI ↓

## PCR

**Definition:** PCR = Put OI / Call OI (default, consistently used)

Alternative: PCR by volume = Put Volume / Call Volume

Interpretation (contextual, not guaranteed):
- <0.7: Oversold / Bearish Exhaustion (contrarian bullish)
- 0.7-0.9: Mildly Bearish
- 0.9-1.1: Neutral
- 1.1-1.4: Mildly Bullish
- >1.4: Overbought / Bullish Exhaustion (contrarian bearish)

Source: Upstox API documents PCR endpoint. Calculation must be consistent.

## Max Pain

**Theory:** Price at which option writers lose least at expiry.

**Calculation:**
For each possible expiry price (each strike):
```
Call Pain = Σ (Expiry - Strike) * Call OI for all strikes where Expiry > Strike
Put Pain = Σ (Strike - Expiry) * Put OI for all strikes where Expiry < Strike
Total Pain = Call Pain + Put Pain
Max Pain = Strike with minimum Total Pain
```

**Example Test:**
- Strikes: 100, 110, 120
- Call OI: 1000@100, 2000@110, 1500@120
- Put OI: 1500@100, 1000@110, 500@120
- Expiry 110:
  - Call Pain: (110-100)*1000 = 10000
  - Put Pain: (120-110)*500 = 5000
  - Total: 15000
- Repeat for 100, 120, pick min.

**Disclaimer:** Theoretical framework, not price magnet. Use as contextual reference.

**Test Suite:** src/lib/calculations/max-pain.test.ts (to be added) with known datasets.

## Futures

- Futures price, expiry, volume, OI, change OI
- Premium = Futures LTP - Spot
- Basis = Premium / Spot * 100
- Contango: Futures > Spot (positive basis)
- Backwardation: Futures < Spot (negative basis)

## Option Greeks

**If provider gives Greeks:** Display provider data (Upstox documents Greeks in option-chain response).

**If calculating:** Use Black-Scholes model.

Inputs: spot, strike, timeToExpiry (years), volatility, riskFreeRate (default 6%), optionType.

Formulas:
```
d1 = (ln(S/K) + (r + 0.5*σ²)T) / (σ√T)
d2 = d1 - σ√T
Delta Call = N(d1), Put = N(d1)-1
Gamma = φ(d1) / (Sσ√T)
Theta = -(Sφ(d1)σ)/(2√T) - rK e^(-rT) N(d2) [call] /365
Vega = Sφ(d1)√T /100
Rho = K T e^(-rT) N(d2) /100 [call]
Price Call = S N(d1) - K e^(-rT) N(d2)
Price Put = K e^(-rT) N(-d2) - S N(-d1)
N(x) = CDF, φ(x) = PDF
```

Document model assumptions. Never fabricate.

## Expiry

- Weekly: Thursday for indices (NIFTY, BANKNIFTY)
- Monthly: Last Thursday
- Days to expiry = ceil((expiry - today)/86400000)
- Selector shows next 4 weekly + monthly

## References

- NSE option-chain page fields: OI, change OI, volume, IV, LTP, bids/asks, strike
- Upstox API docs: option-chain, PCR, OI, Max Pain, Greeks
- Zerodha Kite Connect: historical candles with OI, live data paid tier
- Black-Scholes original paper, Hull Options Futures
