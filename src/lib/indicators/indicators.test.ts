import { describe, it, expect } from "vitest"
import { calculateSMA, calculateEMA, calculateRSI } from "./index"
import { Candle } from "@/types"

function makeCandles(closes: number[]): Candle[] {
  return closes.map((close, i) => ({
    timestamp: `2024-01-${String(i+1).padStart(2, "0")}`,
    open: close,
    high: close * 1.01,
    low: close * 0.99,
    close,
    volume: 1000000,
  }))
}

describe("Technical Indicators", () => {
  it("calculates SMA correctly", () => {
    const candles = makeCandles([10, 20, 30, 40, 50])
    const sma = calculateSMA(candles, 3)
    expect(sma[2]).toBeCloseTo(20, 1) // (10+20+30)/3
    expect(sma[4]).toBeCloseTo(40, 1) // (30+40+50)/3
  })

  it("calculates EMA correctly", () => {
    const candles = makeCandles([10, 10, 10, 10, 10])
    const ema = calculateEMA(candles, 3)
    // For constant price, EMA should converge to price
    expect(ema[ema.length - 1]).toBeCloseTo(10, 0)
  })

  it("calculates RSI in range", () => {
    const candles = makeCandles([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24])
    const rsi = calculateRSI(candles, 14)
    const last = rsi[rsi.length - 1]
    expect(last).toBeGreaterThan(50) // uptrend
    expect(last).toBeLessThanOrEqual(100)
  })
})
