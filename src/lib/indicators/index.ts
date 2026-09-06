import { Candle } from "@/types"

export function calculateSMA(candles: Candle[], period: number): number[] {
  const closes = candles.map(c => c.close)
  const sma: number[] = []
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) {
      sma.push(NaN)
    } else {
      const sum = closes.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0)
      sma.push(sum / period)
    }
  }
  return sma
}

export function calculateEMA(candles: Candle[], period: number): number[] {
  const closes = candles.map(c => c.close)
  const ema: number[] = []
  const k = 2 / (period + 1)
  let prevEma = closes.slice(0, period).reduce((a, b) => a + b, 0) / period
  
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) {
      ema.push(NaN)
    } else if (i === period - 1) {
      ema.push(prevEma)
    } else {
      const currentEma = closes[i] * k + prevEma * (1 - k)
      ema.push(currentEma)
      prevEma = currentEma
    }
  }
  return ema
}

export function calculateRSI(candles: Candle[], period = 14): number[] {
  const closes = candles.map(c => c.close)
  const rsi: number[] = []
  let gains = 0
  let losses = 0
  
  for (let i = 1; i <= period; i++) {
    const change = closes[i] - closes[i - 1]
    if (change > 0) gains += change
    else losses += Math.abs(change)
  }
  
  let avgGain = gains / period
  let avgLoss = losses / period
  
  for (let i = 0; i < closes.length; i++) {
    if (i < period) {
      rsi.push(NaN)
    } else if (i === period) {
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss
      rsi.push(100 - 100 / (1 + rs))
    } else {
      const change = closes[i] - closes[i - 1]
      const gain = change > 0 ? change : 0
      const loss = change < 0 ? Math.abs(change) : 0
      avgGain = (avgGain * (period - 1) + gain) / period
      avgLoss = (avgLoss * (period - 1) + loss) / period
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss
      rsi.push(100 - 100 / (1 + rs))
    }
  }
  return rsi
}

export function calculateMACD(candles: Candle[], fast = 12, slow = 26, signal = 9) {
  const emaFast = calculateEMA(candles, fast)
  const emaSlow = calculateEMA(candles, slow)
  
  const macdLine: number[] = emaFast.map((f, i) => {
    const s = emaSlow[i]
    if (isNaN(f) || isNaN(s)) return NaN
    return f - s
  })
  
  const signalLine: number[] = []
  const k = 2 / (signal + 1)
  let prevSignal: number | null = null
  let validCount = 0
  let sum = 0
  
  for (let i = 0; i < macdLine.length; i++) {
    if (isNaN(macdLine[i])) {
      signalLine.push(NaN)
      continue
    }
    validCount++
    sum += macdLine[i]
    if (validCount < signal) {
      signalLine.push(NaN)
    } else if (validCount === signal) {
      prevSignal = sum / signal
      signalLine.push(prevSignal)
    } else {
      const currSignal: number = macdLine[i] * k + (prevSignal as number) * (1 - k)
      signalLine.push(currSignal)
      prevSignal = currSignal
    }
  }
  
  const histogram = macdLine.map((m, i) => {
    const s = signalLine[i]
    if (isNaN(m) || isNaN(s)) return NaN
    return m - s
  })
  
  return { macdLine, signalLine, histogram }
}

export function calculateBollingerBands(candles: Candle[], period = 20, stdDev = 2) {
  const sma = calculateSMA(candles, period)
  const closes = candles.map(c => c.close)
  
  const upper: number[] = []
  const middle: number[] = []
  const lower: number[] = []
  
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1 || isNaN(sma[i])) {
      upper.push(NaN)
      middle.push(NaN)
      lower.push(NaN)
    } else {
      const slice = closes.slice(i - period + 1, i + 1)
      const mean = sma[i]
      const variance = slice.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / period
      const std = Math.sqrt(variance)
      upper.push(mean + stdDev * std)
      middle.push(mean)
      lower.push(mean - stdDev * std)
    }
  }
  
  return { upper, middle, lower }
}

export function calculateSupportResistance(candles: Candle[], lookback = 20): { support: number[]; resistance: number[] } {
  const support: number[] = []
  const resistance: number[] = []
  
  for (let i = lookback; i < candles.length - lookback; i++) {
    const currentLow = candles[i].low
    const currentHigh = candles[i].high
    
    let isSupport = true
    for (let j = i - lookback; j <= i + lookback; j++) {
      if (j === i) continue
      if (candles[j].low < currentLow) {
        isSupport = false
        break
      }
    }
    if (isSupport) support.push(currentLow)
    
    let isResistance = true
    for (let j = i - lookback; j <= i + lookback; j++) {
      if (j === i) continue
      if (candles[j].high > currentHigh) {
        isResistance = false
        break
      }
    }
    if (isResistance) resistance.push(currentHigh)
  }
  
  const uniqueSupport = [...new Set(support.map(s => Number(s.toFixed(2))))].sort((a, b) => b - a).slice(0, 5)
  const uniqueResistance = [...new Set(resistance.map(r => Number(r.toFixed(2))))].sort((a, b) => a - b).slice(0, 5)
  
  return { support: uniqueSupport, resistance: uniqueResistance }
}

export function calculateReturns(candles: Candle[]): number[] {
  const returns: number[] = [NaN]
  for (let i = 1; i < candles.length; i++) {
    returns.push((candles[i].close - candles[i - 1].close) / candles[i - 1].close)
  }
  return returns
}

export function calculateVolatility(candles: Candle[], period = 20): number[] {
  const returns = calculateReturns(candles)
  const volatility: number[] = []
  
  for (let i = 0; i < returns.length; i++) {
    if (i < period) {
      volatility.push(NaN)
    } else {
      const slice = returns.slice(i - period + 1, i + 1).filter(r => !isNaN(r))
      const mean = slice.reduce((a, b) => a + b, 0) / slice.length
      const variance = slice.reduce((acc, r) => acc + Math.pow(r - mean, 2), 0) / slice.length
      volatility.push(Math.sqrt(variance) * Math.sqrt(252))
    }
  }
  return volatility
}

export function getLatestIndicatorValues(candles: Candle[]) {
  const sma20 = calculateSMA(candles, 20)
  const sma50 = calculateSMA(candles, 50)
  const ema20 = calculateEMA(candles, 20)
  const rsi = calculateRSI(candles, 14)
  const macd = calculateMACD(candles)
  const bb = calculateBollingerBands(candles)
  const vol = calculateVolatility(candles)
  const sr = calculateSupportResistance(candles)
  
  const lastIdx = candles.length - 1
  
  return {
    sma: [
      { period: 20, value: sma20[lastIdx] },
      { period: 50, value: sma50[lastIdx] },
    ].filter(s => !isNaN(s.value)),
    ema: [
      { period: 20, value: ema20[lastIdx] },
    ].filter(e => !isNaN(e.value)),
    rsi: rsi[lastIdx],
    macd: {
      macd: macd.macdLine[lastIdx],
      signal: macd.signalLine[lastIdx],
      histogram: macd.histogram[lastIdx],
    },
    bollinger: {
      upper: bb.upper[lastIdx],
      middle: bb.middle[lastIdx],
      lower: bb.lower[lastIdx],
    },
    volatility: vol[lastIdx],
    support: sr.support,
    resistance: sr.resistance,
    price: candles[lastIdx]?.close,
  }
}
