import { MarketDataProvider } from "./types"
import { MarketOverview, Quote, Candle, OptionChain, OptionChainRow, FuturesContract, PCRData, MaxPainData } from "@/types"

// Deterministic demo data generator - no randomness for testing
class SeededRandom {
  constructor(private seed: number) {}
  next() {
    this.seed = (this.seed * 9301 + 49297) % 233280
    return this.seed / 233280
  }
  range(min: number, max: number) {
    return min + this.next() * (max - min)
  }
}

const INSTRUMENTS: Record<string, { spot: number; lotSize: number; name: string }> = {
  NIFTY: { spot: 24850.75, lotSize: 75, name: "NIFTY 50" },
  BANKNIFTY: { spot: 51230.4, lotSize: 30, name: "BANK NIFTY" },
  FINNIFTY: { spot: 23890.2, lotSize: 65, name: "FIN NIFTY" },
  RELIANCE: { spot: 2890.5, lotSize: 250, name: "RELIANCE INDUSTRIES" },
  TCS: { spot: 4120.8, lotSize: 150, name: "TATA CONSULTANCY" },
  INFY: { spot: 1820.3, lotSize: 400, name: "INFOSYS" },
  HDFCBANK: { spot: 1685.6, lotSize: 550, name: "HDFC BANK" },
  ICICIBANK: { spot: 1250.75, lotSize: 700, name: "ICICI BANK" },
}

function getSeedForSymbol(symbol: string): number {
  let hash = 0
  for (let i = 0; i < symbol.length; i++) {
    hash = (hash << 5) - hash + symbol.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash) % 10000 + 1
}

function generateExpiries(): string[] {
  const today = new Date()
  const expiries: string[] = []
  // Generate next 4 weekly expiries (Thursday)
  for (let i = 0; i < 4; i++) {
    const d = new Date(today)
    d.setDate(today.getDate() + (4 - 1 - today.getDay() + 7) % 7 + i * 7)
    if (d <= today) d.setDate(d.getDate() + 7)
    expiries.push(d.toISOString().split("T")[0])
  }
  // Monthly expiry
  const monthly = new Date(today.getFullYear(), today.getMonth() + 1, 0)
  // Last Thursday of next month
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0)
  let lastThursday = new Date(lastDay)
  while (lastThursday.getDay() !== 4) {
    lastThursday.setDate(lastThursday.getDate() - 1)
  }
  expiries.push(lastThursday.toISOString().split("T")[0])
  return [...new Set(expiries)].sort()
}

function generateCandles(symbol: string, days = 100): Candle[] {
  const config = INSTRUMENTS[symbol] || INSTRUMENTS.NIFTY
  const rng = new SeededRandom(getSeedForSymbol(symbol))
  const candles: Candle[] = []
  let price = config.spot * 0.85 // start 15% lower
  const now = new Date()
  
  for (let i = days; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(now.getDate() - i)
    // Skip weekends
    if (date.getDay() === 0 || date.getDay() === 6) continue
    
    const volatility = symbol.includes("NIFTY") ? 0.012 : 0.018
    const trend = Math.sin(i / 20) * 0.003 // slight cyclical trend
    const change = (rng.next() - 0.5) * volatility + trend
    
    const open = price
    const close = price * (1 + change)
    const high = Math.max(open, close) * (1 + rng.range(0, 0.008))
    const low = Math.min(open, close) * (1 - rng.range(0, 0.008))
    const volume = Math.floor(rng.range(50000000, 200000000))
    const oi = Math.floor(rng.range(1000000, 5000000))
    
    candles.push({
      timestamp: date.toISOString().split("T")[0],
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume,
      oi,
    })
    price = close
  }
  
  // Ensure last candle close matches current spot approx
  if (candles.length > 0) {
    const last = candles[candles.length - 1]
    const adjustment = config.spot / last.close
    candles.forEach(c => {
      c.open = Number((c.open * adjustment).toFixed(2))
      c.high = Number((c.high * adjustment).toFixed(2))
      c.low = Number((c.low * adjustment).toFixed(2))
      c.close = Number((c.close * adjustment).toFixed(2))
    })
  }
  
  return candles
}

function generateOptionChain(symbol: string, expiry: string): OptionChain {
  const config = INSTRUMENTS[symbol] || INSTRUMENTS.NIFTY
  const spot = config.spot
  const rng = new SeededRandom(getSeedForSymbol(symbol + expiry))
  
  // Determine strike interval
  const interval = spot > 10000 ? 100 : spot > 2000 ? 50 : 10
  const atmStrike = Math.round(spot / interval) * interval
  
  const rows: OptionChainRow[] = []
  const range = spot > 10000 ? 15 : 10 // strikes each side
  
  for (let i = -range; i <= range; i++) {
    const strike = atmStrike + i * interval
    const distance = Math.abs(strike - spot)
    const distancePercent = distance / spot
    
    // OI is higher near ATM
    const oiFactor = Math.exp(-distancePercent * 20) // decays with distance
    const baseOi = 1000000
    
    // Call OI: higher for OTM calls? Actually put OI typically higher below, but we simulate realistic
    const callOi = Math.floor(baseOi * oiFactor * rng.range(0.5, 1.5) * (strike < spot ? 0.7 : 1.2))
    const putOi = Math.floor(baseOi * oiFactor * rng.range(0.5, 1.5) * (strike > spot ? 0.7 : 1.3))
    
    const callChangeOi = Math.floor(callOi * rng.range(-0.2, 0.3))
    const putChangeOi = Math.floor(putOi * rng.range(-0.2, 0.3))
    
    const callVolume = Math.floor(callOi * rng.range(0.1, 0.5))
    const putVolume = Math.floor(putOi * rng.range(0.1, 0.5))
    
    // Option pricing - simplified Black-Scholes intuition
    const timeToExpiry = Math.max(1, (new Date(expiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) / 365
    const intrinsicCall = Math.max(0, spot - strike)
    const intrinsicPut = Math.max(0, strike - spot)
    const timeValue = spot * 0.15 * Math.sqrt(timeToExpiry) * Math.exp(-distancePercent * 5)
    
    const callLtp = Number((intrinsicCall + timeValue * rng.range(0.8, 1.2)).toFixed(2))
    const putLtp = Number((intrinsicPut + timeValue * rng.range(0.8, 1.2)).toFixed(2))
    
    const iv = Number((rng.range(0.15, 0.35)).toFixed(4))
    
    // Greeks - simplified
    const d1 = (Math.log(spot / strike) + (0.05 + 0.5 * iv * iv) * timeToExpiry) / (iv * Math.sqrt(timeToExpiry))
    const deltaCall = Math.min(0.99, Math.max(0.01, 0.5 + d1 * 0.3))
    const deltaPut = deltaCall - 1
    
    rows.push({
      strike,
      isATM: strike === atmStrike,
      call: {
        symbol: `${symbol}${expiry}${strike}CE`,
        strike,
        expiry,
        optionType: "CE",
        ltp: callLtp,
        change: Number((callLtp * rng.range(-0.05, 0.05)).toFixed(2)),
        changePercent: Number(rng.range(-5, 5).toFixed(2)),
        oi: callOi,
        changeInOi: callChangeOi,
        volume: callVolume,
        iv,
        bidQty: Math.floor(rng.range(100, 1000)),
        bidPrice: Number((callLtp * 0.99).toFixed(2)),
        askQty: Math.floor(rng.range(100, 1000)),
        askPrice: Number((callLtp * 1.01).toFixed(2)),
        delta: Number(deltaCall.toFixed(4)),
        gamma: Number(rng.range(0.0001, 0.002).toFixed(6)),
        theta: Number((-rng.range(0.5, 5)).toFixed(4)),
        vega: Number(rng.range(5, 50).toFixed(4)),
        rho: Number(rng.range(1, 20).toFixed(4)),
      },
      put: {
        symbol: `${symbol}${expiry}${strike}PE`,
        strike,
        expiry,
        optionType: "PE",
        ltp: putLtp,
        change: Number((putLtp * rng.range(-0.05, 0.05)).toFixed(2)),
        changePercent: Number(rng.range(-5, 5).toFixed(2)),
        oi: putOi,
        changeInOi: putChangeOi,
        volume: putVolume,
        iv,
        bidQty: Math.floor(rng.range(100, 1000)),
        bidPrice: Number((putLtp * 0.99).toFixed(2)),
        askQty: Math.floor(rng.range(100, 1000)),
        askPrice: Number((putLtp * 1.01).toFixed(2)),
        delta: Number(deltaPut.toFixed(4)),
        gamma: Number(rng.range(0.0001, 0.002).toFixed(6)),
        theta: Number((-rng.range(0.5, 5)).toFixed(4)),
        vega: Number(rng.range(5, 50).toFixed(4)),
        rho: Number(rng.range(-20, -1).toFixed(4)),
      }
    })
  }
  
  return {
    symbol,
    spotPrice: spot,
    expiry,
    expiries: generateExpiries(),
    rows: rows.sort((a, b) => a.strike - b.strike),
    timestamp: new Date().toISOString(),
    source: "DEMO",
  }
}

export class DemoMarketDataProvider implements MarketDataProvider {
  name = "DemoMarketDataProvider"
  private expiriesCache = generateExpiries()
  
  async getMarketOverview(): Promise<MarketOverview> {
    const rng = new SeededRandom(42)
    const indices: Quote[] = Object.entries(INSTRUMENTS).slice(0, 4).map(([symbol, cfg]) => {
      const change = cfg.spot * rng.range(-0.015, 0.015)
      return {
        symbol,
        ltp: cfg.spot,
        change: Number(change.toFixed(2)),
        changePercent: Number((change / cfg.spot * 100).toFixed(2)),
        open: Number((cfg.spot - change * 0.5).toFixed(2)),
        high: Number((cfg.spot + Math.abs(change)).toFixed(2)),
        low: Number((cfg.spot - Math.abs(change)).toFixed(2)),
        close: cfg.spot,
        volume: Math.floor(rng.range(50000000, 300000000)),
        timestamp: new Date().toISOString(),
        source: "DEMO" as const,
      }
    })
    
    return {
      indices,
      timestamp: new Date().toISOString(),
      marketStatus: "OPEN",
      source: "DEMO",
    }
  }
  
  async getQuote(symbol: string): Promise<Quote> {
    const cfg = INSTRUMENTS[symbol.toUpperCase()] || INSTRUMENTS.NIFTY
    const rng = new SeededRandom(getSeedForSymbol(symbol))
    const change = cfg.spot * rng.range(-0.01, 0.01)
    return {
      symbol: symbol.toUpperCase(),
      ltp: cfg.spot,
      change: Number(change.toFixed(2)),
      changePercent: Number((change / cfg.spot * 100).toFixed(2)),
      open: Number((cfg.spot - change * 0.3).toFixed(2)),
      high: Number((cfg.spot + Math.abs(change) * 1.2).toFixed(2)),
      low: Number((cfg.spot - Math.abs(change) * 1.2).toFixed(2)),
      close: cfg.spot,
      volume: Math.floor(rng.range(10000000, 100000000)),
      oi: Math.floor(rng.range(1000000, 10000000)),
      timestamp: new Date().toISOString(),
      source: "DEMO",
    }
  }
  
  async getCandles(symbol: string, _interval?: string, _from?: string, _to?: string): Promise<Candle[]> {
    return generateCandles(symbol.toUpperCase())
  }
  
  async getOptionChain(symbol: string, expiry: string): Promise<OptionChain> {
    const exp = expiry || this.expiriesCache[0]
    return generateOptionChain(symbol.toUpperCase(), exp)
  }
  
  async getFutures(symbol: string, _expiry?: string): Promise<FuturesContract[]> {
    const cfg = INSTRUMENTS[symbol.toUpperCase()] || INSTRUMENTS.NIFTY
    const rng = new SeededRandom(getSeedForSymbol(symbol + "FUT"))
    const expiries = generateExpiries().slice(0, 3)
    
    return expiries.map((expiry, idx) => {
      const premium = cfg.spot * rng.range(-0.005, 0.01) * (idx + 1)
      return {
        symbol: symbol.toUpperCase(),
        expiry,
        ltp: Number((cfg.spot + premium).toFixed(2)),
        change: Number((premium * 0.5).toFixed(2)),
        changePercent: Number((premium / cfg.spot * 100).toFixed(2)),
        oi: Math.floor(rng.range(1000000, 5000000)),
        changeInOi: Math.floor(rng.range(-200000, 500000)),
        volume: Math.floor(rng.range(100000, 1000000)),
        premium: Number(premium.toFixed(2)),
        basis: Number((premium / cfg.spot * 100).toFixed(3)),
        timestamp: new Date().toISOString(),
      }
    })
  }
  
  async getExpiries(_symbol: string): Promise<string[]> {
    return generateExpiries()
  }
  
  async getPCR(symbol: string, expiry: string): Promise<PCRData> {
    const chain = await this.getOptionChain(symbol, expiry)
    let callOi = 0
    let putOi = 0
    chain.rows.forEach(r => {
      callOi += r.call?.oi || 0
      putOi += r.put?.oi || 0
    })
    const pcr = callOi > 0 ? putOi / callOi : 0
    
    // Generate history
    const rng = new SeededRandom(getSeedForSymbol(symbol + "PCR"))
    const history = Array.from({ length: 20 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (20 - i))
      return {
        timestamp: date.toISOString().split("T")[0],
        pcr: Number((pcr + rng.range(-0.2, 0.2)).toFixed(3)),
      }
    })
    
    return {
      symbol: symbol.toUpperCase(),
      expiry,
      callOi,
      putOi,
      pcr: Number(pcr.toFixed(3)),
      timestamp: new Date().toISOString(),
      history,
    }
  }
  
  async getMaxPain(symbol: string, expiry: string): Promise<MaxPainData> {
    const chain = await this.getOptionChain(symbol, expiry)
    const strikes = chain.rows.map(r => r.strike)
    
    let minPain = Infinity
    let maxPainStrike = strikes[Math.floor(strikes.length / 2)]
    const painByStrike: { strike: number; totalPain: number }[] = []
    
    // Calculate pain for each strike as potential expiry
    for (const expiryStrike of strikes) {
      let totalPain = 0
      for (const row of chain.rows) {
        // Call pain: if expiry > strike, call writers lose (strike - expiry) * OI
        if (row.call && expiryStrike > row.strike) {
          totalPain += (expiryStrike - row.strike) * row.call.oi
        }
        // Put pain: if expiry < strike, put writers lose (strike - expiry) * OI
        if (row.put && expiryStrike < row.strike) {
          totalPain += (row.strike - expiryStrike) * row.put.oi
        }
      }
      painByStrike.push({ strike: expiryStrike, totalPain })
      if (totalPain < minPain) {
        minPain = totalPain
        maxPainStrike = expiryStrike
      }
    }
    
    return {
      symbol: symbol.toUpperCase(),
      expiry,
      maxPainStrike,
      totalPainByStrike: painByStrike,
      timestamp: new Date().toISOString(),
    }
  }
}

export const demoProvider = new DemoMarketDataProvider()
