export type InstrumentType = "INDEX" | "STOCK" | "FUTURES" | "OPTIONS"
export type OptionType = "CE" | "PE"
export type MarketDirection = "BULLISH" | "BEARISH" | "SIDEWAYS"
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH"
export type DataSource = "LIVE" | "DEMO" | "HISTORICAL"

export interface Instrument {
  symbol: string
  name: string
  type: InstrumentType
  exchange: string
  lotSize?: number
  tickSize?: number
  isIndex?: boolean
}

export interface Quote {
  symbol: string
  ltp: number
  change: number
  changePercent: number
  open: number
  high: number
  low: number
  close: number
  volume: number
  oi?: number
  timestamp: string
  source: DataSource
}

export interface Candle {
  timestamp: string
  open: number
  high: number
  low: number
  close: number
  volume: number
  oi?: number
}

export interface OptionContract {
  symbol: string
  strike: number
  expiry: string
  optionType: OptionType
  ltp: number
  change: number
  changePercent: number
  oi: number
  changeInOi: number
  volume: number
  iv?: number
  bidQty?: number
  bidPrice?: number
  askQty?: number
  askPrice?: number
  delta?: number
  gamma?: number
  theta?: number
  vega?: number
  rho?: number
}

export interface OptionChainRow {
  strike: number
  call?: OptionContract
  put?: OptionContract
  isATM?: boolean
}

export interface OptionChain {
  symbol: string
  spotPrice: number
  expiry: string
  expiries: string[]
  rows: OptionChainRow[]
  timestamp: string
  source: DataSource
}

export interface FuturesContract {
  symbol: string
  expiry: string
  ltp: number
  change: number
  changePercent: number
  oi: number
  changeInOi: number
  volume: number
  premium?: number
  basis?: number
  timestamp: string
}

export interface Greeks {
  delta: number
  gamma: number
  theta: number
  vega: number
  rho?: number
  iv: number
}

export interface TechnicalIndicators {
  sma?: { period: number; value: number }[]
  ema?: { period: number; value: number }[]
  rsi?: number
  macd?: {
    macd: number
    signal: number
    histogram: number
  }
  bollinger?: {
    upper: number
    middle: number
    lower: number
  }
  volumeSMA?: number
  support?: number[]
  resistance?: number[]
  trend?: MarketDirection
}

export interface AIResult {
  direction: MarketDirection
  confidence: number
  probability: {
    bullish: number
    bearish: number
    sideways: number
  }
  features: {
    name: string
    value: number | string
    importance: number
    description: string
  }[]
  modelVersion: string
  timestamp: string
  horizon: string
  riskLevel: RiskLevel
  explanation: string
}

export interface RiskResult {
  entryPrice: number
  targetPrice: number
  stopLoss: number
  quantity: number
  lotSize: number
  potentialProfit: number
  potentialLoss: number
  riskReward: number
  maxLoss: number
  breakeven?: number
}

export interface WatchlistItem {
  _id?: string
  userId: string
  symbol: string
  addedAt: string
  preferredExpiry?: string
  notes?: string
}

export interface AnalysisHistory {
  _id?: string
  userId: string
  symbol: string
  expiry: string
  timestamp: string
  spotPrice: number
  pcr: number
  maxPain: number
  aiResult?: AIResult
  technicalIndicators?: TechnicalIndicators
  source: DataSource
}

export interface PCRData {
  symbol: string
  expiry: string
  callOi: number
  putOi: number
  pcr: number
  timestamp: string
  history?: { timestamp: string; pcr: number }[]
}

export interface MaxPainData {
  symbol: string
  expiry: string
  maxPainStrike: number
  totalPainByStrike: { strike: number; totalPain: number }[]
  timestamp: string
}

export interface MarketOverview {
  indices: Quote[]
  timestamp: string
  marketStatus: "OPEN" | "CLOSED" | "PRE_OPEN"
  source: DataSource
}

export interface User {
  _id?: string
  email: string
  name: string
  createdAt: string
}
