import { NextResponse } from "next/server"
import { getMarketDataProvider, isRealTimeMode } from "@/lib/market-data"

export async function GET() {
  try {
    const provider = getMarketDataProvider()
    const start = Date.now()
    let status: "LIVE" | "DEMO" = "DEMO"
    let latency = 0
    let error: string | null = null
    let indicesCount = 0

    try {
      const overview = await provider.getMarketOverview()
      status = overview.source === "LIVE" ? "LIVE" : "DEMO"
      indicesCount = overview.indices.length
      latency = Date.now() - start
    } catch (e: any) {
      error = e.message
      latency = Date.now() - start
      status = "DEMO"
    }

    return NextResponse.json({
      provider: provider.name,
      status,
      isRealTime: isRealTimeMode(),
      latencyMs: latency,
      indicesCount,
      timestamp: new Date().toISOString(),
      marketStatus: "OPEN", // would be from overview
      error,
      message: status === "LIVE" 
        ? "Live NSE data active — real-time trading AI" 
        : "Fallback demo data — NSE unavailable (market closed or network). Demo is deterministic and clearly labeled.",
      env: {
        provider: process.env.MARKET_DATA_PROVIDER || "REAL",
        mlUrl: process.env.ML_SERVICE_URL || "http://localhost:8001",
        hasMongo: !!(process.env.MONGODB_URI || process.env.DATABASE_URL),
      }
    })
  } catch (err) {
    return NextResponse.json({ error: "Failed to get status" }, { status: 500 })
  }
}
