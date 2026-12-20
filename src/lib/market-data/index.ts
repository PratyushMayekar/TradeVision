import { DemoMarketDataProvider } from "./demo-provider"
import { NSEMarketDataProvider } from "./nse-provider"
import { RealMarketDataProvider } from "./real-provider"
import { MarketDataProvider } from "./types"

let provider: MarketDataProvider | null = null

export function getMarketDataProvider(): MarketDataProvider {
  if (provider) return provider

  const providerType = (process.env.MARKET_DATA_PROVIDER || "REAL").toUpperCase()
  const apiKey = process.env.MARKET_DATA_API_KEY

  // Default to REAL provider (NSE live + Yahoo + Demo fallback) for real-time trading AI
  // Set MARKET_DATA_PROVIDER=DEMO to force demo mode
  // Set MARKET_DATA_PROVIDER=NSE to force NSE only
  // Set MARKET_DATA_PROVIDER=REAL to use hybrid real-time (default)

  switch (providerType) {
    case "DEMO":
      console.log("Using DemoMarketDataProvider (forced by env)")
      provider = new DemoMarketDataProvider()
      break
    case "NSE":
      console.log("Using NSEMarketDataProvider (live NSE data)")
      provider = new NSEMarketDataProvider()
      break
    case "REAL":
    case "LIVE":
    case "AUTO":
    default:
      console.log("Using RealMarketDataProvider (NSE live + fallback) - Real-time mode")
      provider = new RealMarketDataProvider()
      break
  }

  // If custom provider requested but no API key, warn but still use real provider
  if (providerType !== "DEMO" && providerType !== "NSE" && providerType !== "REAL" && providerType !== "LIVE" && providerType !== "AUTO" && !apiKey) {
    console.warn(`Market data provider ${providerType} requested but no API key, using REAL provider`)
  }

  return provider
}

export function isDemoMode(): boolean {
  const provider = getMarketDataProvider()
  return provider.name === "DemoMarketDataProvider"
}

export function isRealTimeMode(): boolean {
  const provider = getMarketDataProvider()
  return provider.name === "RealMarketDataProvider" || provider.name === "NSEMarketDataProvider"
}

export * from "./types"
export * from "./demo-provider"
export * from "./nse-provider"
export * from "./real-provider"
