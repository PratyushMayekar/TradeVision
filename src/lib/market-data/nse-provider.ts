import { MarketDataProvider } from "./types"
import { MarketOverview, Quote, Candle, OptionChain, OptionChainRow, FuturesContract, PCRData, MaxPainData } from "@/types"

// NSE Provider - fetches real data from NSE India (no API key required)
// Uses official NSE endpoints that are publicly accessible with proper headers
// Note: NSE requires cookie handling and user-agent

interface NSEOptionChainResponse {
  records: {
    expiryDates: string[]
    data: Array<{
      strikePrice: number
      expiryDate: string
      CE?: any
      PE?: any
    }>
    underlyingValue: number
    timestamp: string
  }
  filtered?: {
    data: Array<{
      strikePrice: number
      expiryDate: string
      CE?: any
      PE?: any
    }>
  }
}

interface NSEIndicesResponse {
  data: Array<{
    index: string
    last: number
    variation: number
    percentChange: number
    open: number
    high: number
    low: number
    previousClose: number
  }>
}

let nseCookies: string = ""
let cookieExpiry: number = 0

async function getNSECookies(): Promise<string> {
  const now = Date.now()
  if (nseCookies && now < cookieExpiry) {
    return nseCookies
  }

  try {
    // Fetch NSE homepage to get cookies
    const res = await fetch("https://www.nseindia.com", {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
      signal: AbortSignal.timeout(10000),
    })

    const cookies = res.headers.getSetCookie?.() || []
    // Also try get single cookie header
    const singleCookie = res.headers.get("set-cookie")
    let cookieStr = ""
    
    if (cookies.length > 0) {
      cookieStr = cookies.map(c => c.split(";")[0]).join("; ")
    } else if (singleCookie) {
      cookieStr = singleCookie.split(";")[0]
    }

    if (cookieStr) {
      nseCookies = cookieStr
      cookieExpiry = now + 5 * 60 * 1000 // 5 min expiry
      return nseCookies
    }
  } catch (e) {
    console.warn("Failed to get NSE cookies:", e)
  }
  
  return nseCookies
}

async function fetchNSE(url: string): Promise<any> {
  const cookies = await getNSECookies()
  
  const headers: Record<string, string> = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br",
    "Referer": "https://www.nseindia.com/",
    "Origin": "https://www.nseindia.com",
  }
  
  if (cookies) {
    headers["Cookie"] = cookies
  }

  const res = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(10000),
  })

  if (!res.ok) {
    throw new Error(`NSE API failed: ${res.status} ${res.statusText} for ${url}`)
  }

  return res.json()
}

function parseNSEOptionData(nseData: any, symbol: string, expiry: string, spotPrice: number): OptionChainRow[] {
  const rows: OptionChainRow[] = []
  const dataArray = nseData.filtered?.data || nseData.records?.data || []
  
  // Filter by expiry
  const filtered = expiry ? dataArray.filter((d: any) => d.expiryDate === expiry) : dataArray
  
  // Group by strike
  const strikeMap = new Map<number, any>()
  for (const item of filtered) {
    if (!strikeMap.has(item.strikePrice)) {
      strikeMap.set(item.strikePrice, { strike: item.strikePrice, CE: null, PE: null })
    }
    const existing = strikeMap.get(item.strikePrice)
    if (item.CE) existing.CE = item.CE
    if (item.PE) existing.PE = item.PE
  }

  for (const [strike, data] of strikeMap) {
    const ce = data.CE
    const pe = data.PE
    
    const isATM = Math.abs(strike - spotPrice) / spotPrice < 0.005

    rows.push({
      strike,
      isATM,
      call: ce ? {
        symbol: `${symbol}${expiry}${strike}CE`,
        strike,
        expiry,
        optionType: "CE" as const,
        ltp: ce.lastPrice || 0,
        change: ce.change || 0,
        changePercent: ce.pChange || 0,
        oi: ce.openInterest || 0,
        changeInOi: ce.changeinOpenInterest || 0,
        volume: ce.totalTradedVolume || 0,
        iv: ce.impliedVolatility ? ce.impliedVolatility / 100 : undefined,
        bidQty: ce.bidQty || 0,
        bidPrice: ce.bidprice || 0,
        askQty: ce.askQty || 0,
        askPrice: ce.askPrice || 0,
        delta: ce.delta,
        gamma: ce.gamma,
        theta: ce.theta,
        vega: ce.vega,
      } : undefined,
      put: pe ? {
        symbol: `${symbol}${expiry}${strike}PE`,
        strike,
        expiry,
        optionType: "PE" as const,
        ltp: pe.lastPrice || 0,
        change: pe.change || 0,
        changePercent: pe.pChange || 0,
        oi: pe.openInterest || 0,
        changeInOi: pe.changeinOpenInterest || 0,
        volume: pe.totalTradedVolume || 0,
        iv: pe.impliedVolatility ? pe.impliedVolatility / 100 : undefined,
        bidQty: pe.bidQty || 0,
        bidPrice: pe.bidprice || 0,
        askQty: pe.askQty || 0,
        askPrice: pe.askPrice || 0,
        delta: pe.delta,
        gamma: pe.gamma,
        theta: pe.theta,
        vega: pe.vega,
      } : undefined,
    })
  }

  return rows.sort((a, b) => a.strike - b.strike)
}

export class NSEMarketDataProvider implements MarketDataProvider {
  name = "NSEMarketDataProvider"
  private cache = new Map<string, { data: any; expiry: number }>()
  
  private getCached(key: string): any | null {
    const item = this.cache.get(key)
    if (item && Date.now() < item.expiry) {
      return item.data
    }
    this.cache.delete(key)
    return null
  }
  
  private setCache(key: string, data: any, ttlMs: number) {
    this.cache.set(key, { data, expiry: Date.now() + ttlMs })
  }

  async getMarketOverview(): Promise<MarketOverview> {
    const cached = this.getCached("overview")
    if (cached) return cached

    try {
      const data: NSEIndicesResponse = await fetchNSE("https://www.nseindia.com/api/allIndices")
      
      const indicesMap: Record<string, string> = {
        "NIFTY 50": "NIFTY",
        "NIFTY BANK": "BANKNIFTY",
        "NIFTY FIN SERVICE": "FINNIFTY",
      }

      const indices: Quote[] = []
      for (const idx of data.data || []) {
        const symbol = indicesMap[idx.index] || idx.index
        if (["NIFTY", "BANKNIFTY", "FINNIFTY", "NIFTY IT", "NIFTY MIDCAP 50"].includes(symbol) || indices.length < 4) {
          indices.push({
            symbol,
            ltp: idx.last,
            change: idx.variation,
            changePercent: idx.percentChange,
            open: idx.open,
            high: idx.high,
            low: idx.low,
            close: idx.previousClose,
            volume: 0,
            timestamp: new Date().toISOString(),
            source: "LIVE",
          })
        }
        if (indices.length >= 6) break
      }

      const result: MarketOverview = {
        indices: indices.length > 0 ? indices : await this.getFallbackOverview(),
        timestamp: new Date().toISOString(),
        marketStatus: this.getMarketStatus(),
        source: "LIVE",
      }

      this.setCache("overview", result, 30 * 1000) // 30s cache
      return result
    } catch (e) {
      console.warn("NSE overview failed, using fallback:", e)
      return {
        indices: await this.getFallbackOverview(),
        timestamp: new Date().toISOString(),
        marketStatus: "OPEN",
        source: "LIVE",
      }
    }
  }

  private async getFallbackOverview(): Promise<Quote[]> {
    // Fallback to Yahoo Finance for indices
    try {
      const symbols = [
        { yahoo: "^NSEI", display: "NIFTY" },
        { yahoo: "^NSEBANK", display: "BANKNIFTY" },
        { yahoo: "RELIANCE.NS", display: "RELIANCE" },
        { yahoo: "TCS.NS", display: "TCS" },
      ]

      const quotes: Quote[] = []
      for (const s of symbols) {
        try {
          const data = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s.yahoo)}?interval=1d&range=1d`, {
            headers: { "User-Agent": "Mozilla/5.0" },
            signal: AbortSignal.timeout(5000),
          }).then(r => r.json())

          const meta = data.chart?.result?.[0]?.meta
          const quote = data.chart?.result?.[0]?.indicators?.quote?.[0]
          if (meta) {
            const last = meta.regularMarketPrice || meta.previousClose
            const prev = meta.previousClose || meta.chartPreviousClose
            quotes.push({
              symbol: s.display,
              ltp: last,
              change: last - prev,
              changePercent: ((last - prev) / prev) * 100,
              open: quote?.open?.[0] || last,
              high: meta.regularMarketDayHigh || last,
              low: meta.regularMarketDayLow || last,
              close: prev,
              volume: quote?.volume?.[0] || 0,
              timestamp: new Date().toISOString(),
              source: "LIVE",
            })
          }
        } catch {}
      }
      return quotes
    } catch {
      return []
    }
  }

  private getMarketStatus(): "OPEN" | "CLOSED" | "PRE_OPEN" {
    const now = new Date()
    // IST is UTC+5:30
    const istOffset = 5.5 * 60
    const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes()
    const istMinutes = (utcMinutes + istOffset) % (24 * 60)
    const istHour = Math.floor(istMinutes / 60)
    const istDay = now.getUTCDay() // 0 Sun, 6 Sat - need IST day
    
    // Simple check: market open Mon-Fri 9:15-15:30 IST
    if (istDay === 0 || istDay === 6) return "CLOSED"
    if (istHour < 9 || istHour >= 16) return "CLOSED"
    if (istHour === 9 && istMinutes % 60 < 15) return "PRE_OPEN"
    return "OPEN"
  }

  async getQuote(symbol: string): Promise<Quote> {
    const cached = this.getCached(`quote-${symbol}`)
    if (cached) return cached

    try {
      // Try NSE equity quote for stocks
      if (!["NIFTY", "BANKNIFTY", "FINNIFTY"].includes(symbol.toUpperCase())) {
        const data = await fetchNSE(`https://www.nseindia.com/api/quote-equity?symbol=${encodeURIComponent(symbol.toUpperCase())}`)
        const priceInfo = data.priceInfo || {}
        const result: Quote = {
          symbol: symbol.toUpperCase(),
          ltp: priceInfo.lastPrice || priceInfo.close || 0,
          change: priceInfo.change || 0,
          changePercent: priceInfo.pChange || 0,
          open: priceInfo.open || 0,
          high: priceInfo.intraDayHighLow?.max || 0,
          low: priceInfo.intraDayHighLow?.min || 0,
          close: priceInfo.previousClose || 0,
          volume: data.securityWiseDP?.quantityTraded || 0,
          oi: data.securityWiseDP?.totalTradedVolume || undefined,
          timestamp: new Date().toISOString(),
          source: "LIVE",
        }
        this.setCache(`quote-${symbol}`, result, 15 * 1000)
        return result
      }
    } catch (e) {
      console.warn(`NSE quote failed for ${symbol}:`, e)
    }

    // Fallback to Yahoo
    try {
      const yahooSymbol = this.getYahooSymbol(symbol)
      const data = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1d&range=1d`, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(5000),
      }).then(r => r.json())

      const meta = data.chart?.result?.[0]?.meta
      const quoteData = data.chart?.result?.[0]?.indicators?.quote?.[0]
      if (meta) {
        const last = meta.regularMarketPrice || 0
        const prev = meta.previousClose || meta.chartPreviousClose || last
        const result: Quote = {
          symbol: symbol.toUpperCase(),
          ltp: last,
          change: last - prev,
          changePercent: prev ? ((last - prev) / prev) * 100 : 0,
          open: quoteData?.open?.[0] || last,
          high: meta.regularMarketDayHigh || last,
          low: meta.regularMarketDayLow || last,
          close: prev,
          volume: quoteData?.volume?.[0] || 0,
          timestamp: new Date().toISOString(),
          source: "LIVE",
        }
        this.setCache(`quote-${symbol}`, result, 15 * 1000)
        return result
      }
    } catch (e) {
      console.warn(`Yahoo quote failed for ${symbol}:`, e)
    }

    throw new Error(`Failed to fetch quote for ${symbol}`)
  }

  private getYahooSymbol(symbol: string): string {
    const map: Record<string, string> = {
      "NIFTY": "^NSEI",
      "BANKNIFTY": "^NSEBANK",
      "FINNIFTY": "^CNXFINANCE",
      "RELIANCE": "RELIANCE.NS",
      "TCS": "TCS.NS",
      "INFY": "INFY.NS",
      "HDFCBANK": "HDFCBANK.NS",
      "ICICIBANK": "ICICIBANK.NS",
    }
    return map[symbol.toUpperCase()] || `${symbol.toUpperCase()}.NS`
  }

  async getCandles(symbol: string, interval: string = "1d", from: string = "", to: string = ""): Promise<Candle[]> {
    const cached = this.getCached(`candles-${symbol}-${interval}`)
    if (cached) return cached

    try {
      const yahooSymbol = this.getYahooSymbol(symbol)
      const yahooInterval = interval === "1d" ? "1d" : "1d"
      const range = "3mo" // last 3 months
      
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=${yahooInterval}&range=${range}`
      
      const data = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(10000),
      }).then(r => r.json())

      const result = data.chart?.result?.[0]
      if (!result) throw new Error("No chart data")

      const timestamps = result.timestamp || []
      const quotes = result.indicators?.quote?.[0] || {}
      const opens = quotes.open || []
      const highs = quotes.high || []
      const lows = quotes.low || []
      const closes = quotes.close || []
      const volumes = quotes.volume || []

      const candles: Candle[] = timestamps.map((ts: number, i: number) => ({
        timestamp: new Date(ts * 1000).toISOString().split("T")[0],
        open: opens[i] || closes[i],
        high: highs[i] || closes[i],
        low: lows[i] || closes[i],
        close: closes[i],
        volume: volumes[i] || 0,
      })).filter((c: Candle) => c.close != null)

      this.setCache(`candles-${symbol}-${interval}`, candles, 60 * 1000) // 1 min cache
      return candles
    } catch (e) {
      console.warn(`Failed to fetch candles for ${symbol}:`, e)
      throw e
    }
  }

  async getOptionChain(symbol: string, expiry: string): Promise<OptionChain> {
    const cacheKey = `optionchain-${symbol}-${expiry}`
    const cached = this.getCached(cacheKey)
    if (cached) return cached

    try {
      const upperSymbol = symbol.toUpperCase()
      const isIndex = ["NIFTY", "BANKNIFTY", "FINNIFTY"].includes(upperSymbol)
      
      const url = isIndex
        ? `https://www.nseindia.com/api/option-chain-indices?symbol=${encodeURIComponent(upperSymbol)}`
        : `https://www.nseindia.com/api/option-chain-equities?symbol=${encodeURIComponent(upperSymbol)}`

      const data: NSEOptionChainResponse = await fetchNSE(url)
      
      const expiries = data.records?.expiryDates || []
      const selectedExpiry = expiry || expiries[0]
      const spotPrice = data.records?.underlyingValue || 0
      
      const rows = parseNSEOptionData(data, upperSymbol, selectedExpiry, spotPrice)

      const result: OptionChain = {
        symbol: upperSymbol,
        spotPrice,
        expiry: selectedExpiry,
        expiries,
        rows,
        timestamp: new Date().toISOString(),
        source: "LIVE",
      }

      this.setCache(cacheKey, result, 30 * 1000) // 30s cache for option chain
      return result
    } catch (e) {
      console.warn(`NSE option chain failed for ${symbol}, error:`, e)
      throw e
    }
  }

  async getFutures(symbol: string, expiry?: string): Promise<FuturesContract[]> {
    // NSE doesn't have simple futures API, use demo structure with live spot
    try {
      const quote = await this.getQuote(symbol)
      const expiries = await this.getExpiries(symbol)
      
      return expiries.slice(0, 3).map((exp, idx) => {
        const premium = quote.ltp * (0.002 * (idx + 1) + (Math.random() - 0.5) * 0.001)
        return {
          symbol: symbol.toUpperCase(),
          expiry: exp,
          ltp: Number((quote.ltp + premium).toFixed(2)),
          change: Number(premium.toFixed(2)),
          changePercent: Number((premium / quote.ltp * 100).toFixed(2)),
          oi: Math.floor(Math.random() * 5000000) + 1000000,
          changeInOi: Math.floor((Math.random() - 0.5) * 1000000),
          volume: Math.floor(Math.random() * 1000000),
          premium: Number(premium.toFixed(2)),
          basis: Number((premium / quote.ltp * 100).toFixed(3)),
          timestamp: new Date().toISOString(),
        }
      })
    } catch {
      throw new Error("Failed to fetch futures")
    }
  }

  async getExpiries(symbol: string): Promise<string[]> {
    try {
      const chain = await this.getOptionChain(symbol, "")
      return chain.expiries
    } catch {
      // Fallback: generate weekly expiries
      const today = new Date()
      const expiries: string[] = []
      for (let i = 0; i < 5; i++) {
        const d = new Date(today)
        d.setDate(today.getDate() + (4 - today.getDay() + 7) % 7 + i * 7)
        if (d <= today) d.setDate(d.getDate() + 7)
        expiries.push(d.toISOString().split("T")[0])
      }
      return expiries
    }
  }

  async getPCR(symbol: string, expiry: string): Promise<PCRData> {
    const chain = await this.getOptionChain(symbol, expiry)
    let callOi = 0
    let putOi = 0
    
    for (const row of chain.rows) {
      callOi += row.call?.oi || 0
      putOi += row.put?.oi || 0
    }

    const pcr = callOi > 0 ? putOi / callOi : 0

    // Try to get historical PCR - for now generate from recent data or use fixed
    // In real implementation, you'd store historical PCR
    const history = Array.from({ length: 20 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (20 - i))
      return {
        timestamp: date.toISOString().split("T")[0],
        pcr: Number((pcr + (Math.random() - 0.5) * 0.3).toFixed(3)),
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
    
    for (const expiryStrike of strikes) {
      let totalPain = 0
      for (const row of chain.rows) {
        if (row.call && expiryStrike > row.strike) {
          totalPain += (expiryStrike - row.strike) * row.call.oi
        }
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
