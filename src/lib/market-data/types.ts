export interface MarketDataProvider {
  name: string
  getMarketOverview(): Promise<import("@/types").MarketOverview>
  getQuote(symbol: string): Promise<import("@/types").Quote>
  getCandles(symbol: string, interval: string, from: string, to: string): Promise<import("@/types").Candle[]>
  getOptionChain(symbol: string, expiry: string): Promise<import("@/types").OptionChain>
  getFutures(symbol: string, expiry?: string): Promise<import("@/types").FuturesContract[]>
  getExpiries(symbol: string): Promise<string[]>
  getPCR(symbol: string, expiry: string): Promise<import("@/types").PCRData>
  getMaxPain(symbol: string, expiry: string): Promise<import("@/types").MaxPainData>
}
