
import { MarketDataProvider } from "./types"
import {
  MarketOverview,
  Quote,
  Candle,
  OptionChain,
  FuturesContract,
  PCRData,
  MaxPainData,
} from "@/types"
import { NSEMarketDataProvider } from "./nse-provider"
import { DemoMarketDataProvider } from "./demo-provider"

// Returns the normal NSE trading status using Indian Standard Time.
// Note: This does not account for exchange holidays or special sessions.
function getIndiaMarketStatus(): "OPEN" | "CLOSED" {
  const now = new Date()

  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now)

  const weekday = parts.find((part) => part.type === "weekday")?.value
  const hour = Number(parts.find((part) => part.type === "hour")?.value)
  const minute = Number(parts.find((part) => part.type === "minute")?.value)

  const totalMinutes = hour * 60 + minute

  const isWeekday = weekday !== "Sat" && weekday !== "Sun"
  const isTradingTime =
    totalMinutes >= 9 * 60 + 15 &&
    totalMinutes < 15 * 60 + 30

  return isWeekday && isTradingTime ? "OPEN" : "CLOSED"
}

// Real provider: tries NSE first and falls back to demo data.
export class RealMarketDataProvider implements MarketDataProvider {
  name = "RealMarketDataProvider"

  private nseProvider = new NSEMarketDataProvider()
  private demoProvider = new DemoMarketDataProvider()
  private nseFailedCount = 0
  private lastNSEFailTime = 0

  private shouldTryNSE(): boolean {
    const now = Date.now()

    // If NSE failed 3 times within 5 minutes, temporarily use demo.
    if (
      this.nseFailedCount >= 3 &&
      now - this.lastNSEFailTime < 5 * 60 * 1000
    ) {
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
          return result
        }

        this.recordNSEFailure()
      } catch (e) {
        console.warn(
          "Real provider: NSE overview failed, using demo fallback",
          e
        )
        this.recordNSEFailure()
      }
    }

    const demo = await this.demoProvider.getMarketOverview()

    return {
      ...demo,
      marketStatus: getIndiaMarketStatus(),
      source: "DEMO" as const,
      timestamp: new Date().toISOString(),
    }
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

  async getCandles(
    symbol: string,
    interval: string,
    from: string,
    to: string
  ): Promise<Candle[]> {
    if (this.shouldTryNSE()) {
      try {
        const result = await this.nseProvider.getCandles(
          symbol,
          interval,
          from,
          to
        )

        if (result.length > 0) {
          this.recordNSESuccess()
          return result
        }

        this.recordNSEFailure()
      } catch (e) {
        this.recordNSEFailure()
      }
    }

    return this.demoProvider.getCandles(symbol, interval, from, to)
  }

  async getOptionChain(
    symbol: string,
    expiry: string
  ): Promise<OptionChain> {
    if (this.shouldTryNSE()) {
      try {
        const result = await this.nseProvider.getOptionChain(
          symbol,
          expiry
        )

        if (result.rows.length > 0) {
          this.recordNSESuccess()
          return result
        }

        this.recordNSEFailure()
      } catch (e) {
        console.warn(
          `Real provider: NSE option chain failed for ${symbol}:`,
          e
        )
        this.recordNSEFailure()
      }
    }

    return this.demoProvider.getOptionChain(symbol, expiry)
  }

  async getFutures(
    symbol: string,
    expiry?: string
  ): Promise<FuturesContract[]> {
    if (this.shouldTryNSE()) {
      try {
        const result = await this.nseProvider.getFutures(symbol, expiry)

        if (result.length > 0) {
          this.recordNSESuccess()
          return result
        }

        this.recordNSEFailure()
      } catch (e) {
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

        this.recordNSEFailure()
      } catch (e) {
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
      } catch (e) {
        this.recordNSEFailure()
      }
    }

    return this.demoProvider.getPCR(symbol, expiry)
  }

  async getMaxPain(
    symbol: string,
    expiry: string
  ): Promise<MaxPainData> {
    if (this.shouldTryNSE()) {
      try {
        const result = await this.nseProvider.getMaxPain(symbol, expiry)
        this.recordNSESuccess()
        return result
      } catch (e) {
        this.recordNSEFailure()
      }
    }

    return this.demoProvider.getMaxPain(symbol, expiry)
  }
}

export const realProvider = new RealMarketDataProvider()
