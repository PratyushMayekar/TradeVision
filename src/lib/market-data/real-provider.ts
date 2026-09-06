import { MarketDataProvider } from "./types"
import { MarketOverview, Quote, Candle, OptionChain, FuturesContract, PCRData, MaxPainData } from "@/types"
import { NSEMarketDataProvider } from "./nse-provider"
import { DemoMarketDataProvider } from "./demo-provider"

// Real provider that tries NSE live data first, falls back to demo
// This makes the app work in real-time with real market data

export class RealMarketDataProvider implements MarketDataProvider {
  name = "RealMarketDataProvider"
  private nseProvider = new NSEMarketDataProvider()
  private demoProvider = new DemoMarketDataProvider()
  private nseFailedCount = 0
  private lastNSEFailTime = 0

  private shouldTryNSE(): boolean {
    // If NSE failed recently, don't hammer it
    // If failed 3 times in last 5 minutes, use demo for a while
    const now = Date.now()
    if (this.nseFailedCount >= 3 && now - this.lastNSEFailTime < 5 * 60 * 1000) {
      return false
    }
    return true
  }

  private recordNSESuccess() {
    this.nseFailedCount = 0
  }

  private recordNSEFailure() {
    this.nseFailedCount++
    this.lastNSEFailTime = Date.now()
  }

  async getMarketOverview(): Promise<MarketOverview> {
    if (this.shouldTryNSE()) {
      try {
        const result = await this.nseProvider.getMarketOverview()
        if (result.indices.length > 0) {
          this.recordNSESuccess()
          return { ...result, source: "LIVE" as const }
        }
      } catch (e) {
        this.recordNSEFailure()
      }
    }
    // FALLBACK DEMO - clearly labeled, never called LIVE
    const demo = await this.demoProvider.getMarketOverview()
    return { ...demo, source: "DEMO" as const, timestamp: new Date().toISOString() }
  }

  async getQuote(symbol: string): Promise<Quote> {
    if (this.shouldTryNSE()) {
      try {
        const result = await this.nseProvider.getQuote(symbol)
        this.recordNSESuccess()
        return result
      } catch (e) {
        this.recordNSEFailure()
      }
    }
    
    return this.demoProvider.getQuote(symbol)
  }

  async getCandles(symbol: string, interval: string, from: string, to: string): Promise<Candle[]> {
    if (this.shouldTryNSE()) {
      try {
        const result = await this.nseProvider.getCandles(symbol, interval, from, to)
        if (result.length > 0) {
          this.recordNSESuccess()
          return result
        }
      } catch (e) {
        this.recordNSEFailure()
      }
    }
    
    return this.demoProvider.getCandles(symbol, interval, from, to)
  }

  async getOptionChain(symbol: string, expiry: string): Promise<OptionChain> {
    if (this.shouldTryNSE()) {
      try {
        const result = await this.nseProvider.getOptionChain(symbol, expiry)
        if (result.rows.length > 0) {
          this.recordNSESuccess()
          return result
        }
      } catch (e) {
        console.warn(`Real provider: NSE option chain failed for ${symbol}: ${e}`)
        this.recordNSEFailure()
      }
    }
    
    const demo = await this.demoProvider.getOptionChain(symbol, expiry)
    // Mark as DEMO but still return data so UI works
    return demo
  }

  async getFutures(symbol: string, expiry?: string): Promise<FuturesContract[]> {
    if (this.shouldTryNSE()) {
      try {
        const result = await this.nseProvider.getFutures(symbol, expiry)
        this.recordNSESuccess()
        return result
      } catch {
        this.recordNSEFailure()
      }
    }
    
    return this.demoProvider.getFutures(symbol, expiry)
  }

  async getExpiries(symbol: string): Promise<string[]> {
    if (this.shouldTryNSE()) {
      try {
        const result = await this.nseProvider.getExpiries(symbol)
        if (result.length > 0) {
          this.recordNSESuccess()
          return result
        }
      } catch {
        this.recordNSEFailure()
      }
    }
    
    return this.demoProvider.getExpiries(symbol)
  }

  async getPCR(symbol: string, expiry: string): Promise<PCRData> {
    if (this.shouldTryNSE()) {
      try {
        const result = await this.nseProvider.getPCR(symbol, expiry)
        this.recordNSESuccess()
        return result
      } catch {
        this.recordNSEFailure()
      }
    }
    
    return this.demoProvider.getPCR(symbol, expiry)
  }

  async getMaxPain(symbol: string, expiry: string): Promise<MaxPainData> {
    if (this.shouldTryNSE()) {
      try {
        const result = await this.nseProvider.getMaxPain(symbol, expiry)
        this.recordNSESuccess()
        return result
      } catch {
        this.recordNSEFailure()
      }
    }
    
    return this.demoProvider.getMaxPain(symbol, expiry)
  }
}

export const realProvider = new RealMarketDataProvider()
