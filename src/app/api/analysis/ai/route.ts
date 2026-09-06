import { NextRequest, NextResponse } from "next/server"
import { getMarketDataProvider } from "@/lib/market-data"
import { getLatestIndicatorValues } from "@/lib/indicators"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const symbol = searchParams.get("symbol") || "NIFTY"
    const expiry = searchParams.get("expiry") || ""
    
    const provider = getMarketDataProvider()
    const candles = await provider.getCandles(symbol, "1d", "", "")
    const quote = await provider.getQuote(symbol)
    const expiries = await provider.getExpiries(symbol)
    const selectedExpiry = expiry || expiries[0]
    const pcrData = await provider.getPCR(symbol, selectedExpiry)
    const chain = await provider.getOptionChain(symbol, selectedExpiry)
    const indicators = getLatestIndicatorValues(candles)
    
    // Try to call ML service - optional, silent fallback
    const mlUrl = process.env.ML_SERVICE_URL || "http://localhost:8001"
    let mlResult = null
    let mlAvailable = false
    
    try {
      const features = {
        symbol,
        close: quote.ltp,
        rsi: indicators.rsi,
        sma20: indicators.sma.find(s => s.period === 20)?.value,
        ema20: indicators.ema.find(e => e.period === 20)?.value,
        macd: indicators.macd?.macd,
        macdSignal: indicators.macd?.signal,
        volatility: indicators.volatility,
        pcr: pcrData.pcr,
        volume: quote.volume,
        priceVsSMA: quote.ltp && indicators.sma[0]?.value ? (quote.ltp - indicators.sma[0].value) / indicators.sma[0].value : 0,
      }
      
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 3000)
      
      const mlRes = await fetch(`${mlUrl}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ features, symbol }),
        signal: controller.signal,
      }).catch(() => null)
      
      clearTimeout(timeout)
      
      if (mlRes && mlRes.ok) {
        mlResult = await mlRes.json()
        mlAvailable = true
      }
    } catch {
      // Silent fallback - ML service optional for real-time trading
      mlAvailable = false
    }
    
    // Enhanced heuristic that uses real market data for real-time trading AI
    if (!mlResult) {
      const rsi = indicators.rsi || 50
      const priceVsSMA = quote.ltp && indicators.sma[0]?.value ? (quote.ltp - indicators.sma[0].value) / indicators.sma[0].value : 0
      const macdBullish = (indicators.macd?.macd || 0) > (indicators.macd?.signal || 0)
      const macdHist = indicators.macd?.histogram || 0
      const pcr = pcrData.pcr
      const volatility = indicators.volatility || 0.2
      
      let bullishScore = 0
      let bearishScore = 0
      let sidewaysScore = 0
      const factors: any[] = []
      
      // RSI with more granular scoring
      if (rsi > 70) {
        bearishScore += 0.15
        sidewaysScore += 0.15
        factors.push({ name: "RSI Overbought", value: rsi.toFixed(2), importance: 0.85, description: "RSI >70 suggests overbought, potential pullback" })
      } else if (rsi > 60) {
        bullishScore += 0.3
        factors.push({ name: "RSI Momentum", value: rsi.toFixed(2), importance: 0.8, description: "Strong positive momentum" })
      } else if (rsi < 30) {
        bullishScore += 0.15
        sidewaysScore += 0.15
        factors.push({ name: "RSI Oversold", value: rsi.toFixed(2), importance: 0.85, description: "RSI <30 suggests oversold, potential bounce" })
      } else if (rsi < 40) {
        bearishScore += 0.3
        factors.push({ name: "RSI Weakness", value: rsi.toFixed(2), importance: 0.8, description: "Negative momentum context" })
      } else {
        sidewaysScore += 0.2
        factors.push({ name: "RSI Neutral", value: rsi.toFixed(2), importance: 0.5, description: "Neutral momentum, awaiting breakout" })
      }
      
      // Price vs SMA with trend strength
      if (priceVsSMA > 0.02) {
        bullishScore += 0.3
        factors.push({ name: "Strong Uptrend", value: `${(priceVsSMA * 100).toFixed(2)}% above SMA20`, importance: 0.75, description: "Price significantly above moving average" })
      } else if (priceVsSMA > 0.005) {
        bullishScore += 0.2
        factors.push({ name: "Price vs SMA20", value: `${(priceVsSMA * 100).toFixed(2)}%`, importance: 0.65, description: "Price above moving average" })
      } else if (priceVsSMA < -0.02) {
        bearishScore += 0.3
        factors.push({ name: "Strong Downtrend", value: `${(priceVsSMA * 100).toFixed(2)}% below SMA20`, importance: 0.75, description: "Price significantly below moving average" })
      } else if (priceVsSMA < -0.005) {
        bearishScore += 0.2
        factors.push({ name: "Price vs SMA20", value: `${(priceVsSMA * 100).toFixed(2)}%`, importance: 0.65, description: "Price below moving average" })
      } else {
        sidewaysScore += 0.15
        factors.push({ name: "Price at SMA20", value: `${(priceVsSMA * 100).toFixed(2)}%`, importance: 0.5, description: "Price near moving average, consolidation" })
      }
      
      // MACD with histogram strength
      if (macdBullish && macdHist > 0) {
        bullishScore += 0.25
        factors.push({ name: "MACD Bullish Momentum", value: `MACD ${indicators.macd?.macd?.toFixed(2)} > Signal`, importance: 0.7, description: "Bullish crossover with positive histogram" })
      } else if (macdBullish) {
        bullishScore += 0.15
        factors.push({ name: "MACD Bullish", value: "Above Signal", importance: 0.6, description: "MACD above signal line" })
      } else if (!macdBullish && macdHist < 0) {
        bearishScore += 0.25
        factors.push({ name: "MACD Bearish Momentum", value: `MACD ${indicators.macd?.macd?.toFixed(2)} < Signal`, importance: 0.7, description: "Bearish with negative histogram" })
      } else {
        bearishScore += 0.15
        factors.push({ name: "MACD Bearish", value: "Below Signal", importance: 0.6, description: "MACD below signal" })
      }
      
      // PCR with real market context
      if (pcr > 1.3) {
        bullishScore += 0.2
        factors.push({ name: "High PCR - Bullish", value: pcr.toFixed(3), importance: 0.7, description: "High put writing, bullish sentiment" })
      } else if (pcr > 1.1) {
        bullishScore += 0.15
        factors.push({ name: "PCR Bullish", value: pcr.toFixed(3), importance: 0.6, description: "Favorable put-call ratio" })
      } else if (pcr < 0.7) {
        bearishScore += 0.2
        factors.push({ name: "Low PCR - Bearish", value: pcr.toFixed(3), importance: 0.7, description: "Heavy call writing, bearish" })
      } else if (pcr < 0.9) {
        bearishScore += 0.15
        factors.push({ name: "PCR Bearish", value: pcr.toFixed(3), importance: 0.6, description: "Elevated call OI" })
      } else {
        sidewaysScore += 0.1
        factors.push({ name: "PCR Neutral", value: pcr.toFixed(3), importance: 0.5, description: "Balanced put-call ratio" })
      }
      
      // OI analysis for real market
      const callOi = chain.rows.reduce((acc, r) => acc + (r.call?.oi || 0), 0)
      const putOi = chain.rows.reduce((acc, r) => acc + (r.put?.oi || 0), 0)
      const callChgOi = chain.rows.reduce((acc, r) => acc + (r.call?.changeInOi || 0), 0)
      const putChgOi = chain.rows.reduce((acc, r) => acc + (r.put?.changeInOi || 0), 0)
      
      if (putOi > callOi * 1.1) {
        bullishScore += 0.15
        factors.push({ name: "Put OI Dominance", value: `${(putOi/1e6).toFixed(1)}M vs ${(callOi/1e6).toFixed(1)}M`, importance: 0.6, description: "More put OI suggests support" })
      } else if (callOi > putOi * 1.1) {
        bearishScore += 0.15
        factors.push({ name: "Call OI Dominance", value: `${(callOi/1e6).toFixed(1)}M vs ${(putOi/1e6).toFixed(1)}M`, importance: 0.6, description: "More call OI suggests resistance" })
      }
      
      if (putChgOi > 0 && callChgOi < 0) {
        bullishScore += 0.1
        factors.push({ name: "OI Buildup Bullish", value: "Put OI ↑ Call OI ↓", importance: 0.55, description: "Fresh put writing, call unwinding" })
      } else if (callChgOi > 0 && putChgOi < 0) {
        bearishScore += 0.1
        factors.push({ name: "OI Buildup Bearish", value: "Call OI ↑ Put OI ↓", importance: 0.55, description: "Fresh call writing" })
      }
      
      // Volatility context
      if (volatility > 0.3) {
        sidewaysScore += 0.1
        factors.push({ name: "High Volatility", value: `${(volatility*100).toFixed(1)}%`, importance: 0.5, description: "High volatility, expect big moves" })
      } else if (volatility < 0.15) {
        sidewaysScore += 0.15
        factors.push({ name: "Low Volatility", value: `${(volatility*100).toFixed(1)}%`, importance: 0.5, description: "Low volatility, consolidation likely" })
      }
      
      const total = bullishScore + bearishScore + sidewaysScore || 1
      const bullishProb = bullishScore / total
      const bearishProb = bearishScore / total
      const sidewaysProb = sidewaysScore / total
      
      let direction: "BULLISH" | "BEARISH" | "SIDEWAYS" = "SIDEWAYS"
      if (bullishProb > bearishProb && bullishProb > sidewaysProb) direction = "BULLISH"
      else if (bearishProb > bullishProb && bearishProb > sidewaysProb) direction = "BEARISH"
      
      const confidence = Math.max(bullishProb, bearishProb, sidewaysProb)
      
      // Truthful source labeling: only LIVE if real NSE, else DEMO (never LIVE_HYBRID)
      const truthfulSource = chain.source === "LIVE" ? "LIVE" : "DEMO"
      
      mlResult = {
        direction,
        confidence: Number((confidence * 100).toFixed(1)),
        probability: {
          bullish: Number((bullishProb * 100).toFixed(1)),
          bearish: Number((bearishProb * 100).toFixed(1)),
          sideways: Number((sidewaysProb * 100).toFixed(1)),
        },
        features: factors.sort((a, b) => b.importance - a.importance),
        modelVersion: mlAvailable ? "rf-v1.0-live" : "heuristic-v2.0-realtime",
        timestamp: new Date().toISOString(),
        horizon: "Next trading session",
        riskLevel: confidence > 0.7 ? "LOW" : confidence > 0.5 ? "MEDIUM" : "HIGH",
        explanation: `Real-time analysis for ${symbol} at ₹${quote.ltp}. ${truthfulSource === "LIVE" ? "Live NSE data" : "Fallback demo data (NSE unavailable)"} used. Model suggests ${direction} bias based on ${factors.length} factors: RSI ${rsi.toFixed(1)}, PCR ${pcr.toFixed(2)}, price ${priceVsSMA > 0 ? "above" : "below"} SMA20 (${(priceVsSMA*100).toFixed(2)}%), MACD ${macdBullish ? "bullish" : "bearish"}. Call OI ${(chain.rows.reduce((a,r)=>a+(r.call?.oi||0),0)/1e6).toFixed(1)}M, Put OI ${(chain.rows.reduce((a,r)=>a+(r.put?.oi||0),0)/1e6).toFixed(1)}M. This is model output, not financial advice. Educational only.`,
        source: truthfulSource,
        mlAvailable,
      }
    }
    
    return NextResponse.json({
      symbol,
      spotPrice: quote.ltp,
      pcr: pcrData.pcr,
      indicators,
      ai: mlResult,
      timestamp: new Date().toISOString(),
      source: mlResult.source || chain.source,
      dataSource: chain.source,
      realTime: true,
    })
  } catch (err) {
    console.error("AI analysis error")
    return NextResponse.json({ error: "Failed to fetch AI analysis" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  return GET(req)
}
