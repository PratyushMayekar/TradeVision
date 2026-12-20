import { NextRequest, NextResponse } from "next/server"
import { getMarketDataProvider } from "@/lib/market-data"
import { getLatestIndicatorValues, calculateSMA, calculateEMA, calculateRSI, calculateMACD, calculateBollingerBands } from "@/lib/indicators"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const symbol = searchParams.get("symbol") || "NIFTY"
    
    const provider = getMarketDataProvider()
    const candles = await provider.getCandles(symbol, "1d", "", "")
    const quote = await provider.getQuote(symbol)
    
    const latest = getLatestIndicatorValues(candles)
    
    // Generate historical indicator data for charts
    const sma20 = calculateSMA(candles, 20)
    const ema20 = calculateEMA(candles, 20)
    const rsi = calculateRSI(candles, 14)
    const macd = calculateMACD(candles)
    const bb = calculateBollingerBands(candles)
    
    const chartData = candles.map((c, i) => ({
      timestamp: c.timestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
      volume: c.volume,
      sma20: sma20[i],
      ema20: ema20[i],
      rsi: rsi[i],
      macd: macd.macdLine[i],
      macdSignal: macd.signalLine[i],
      macdHist: macd.histogram[i],
      bbUpper: bb.upper[i],
      bbMiddle: bb.middle[i],
      bbLower: bb.lower[i],
    }))
    
    // Determine trend
    let trend: "BULLISH" | "BEARISH" | "SIDEWAYS" = "SIDEWAYS"
    if (latest.price && latest.sma[0]?.value) {
      if (latest.price > latest.sma[0].value && (latest.rsi || 50) > 55) trend = "BULLISH"
      else if (latest.price < latest.sma[0].value && (latest.rsi || 50) < 45) trend = "BEARISH"
    }
    
    return NextResponse.json({
      symbol,
      quote,
      indicators: { ...latest, trend },
      chartData: chartData.slice(-100), // last 100 candles
      timestamp: new Date().toISOString(),
      source: "DEMO",
    })
  } catch (err) {
    console.error("Technical analysis error", err)
    return NextResponse.json({ error: "Failed to fetch technical analysis" }, { status: 500 })
  }
}
