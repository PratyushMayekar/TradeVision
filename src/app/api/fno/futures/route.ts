import { NextRequest, NextResponse } from "next/server"
import { getMarketDataProvider } from "@/lib/market-data"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const symbol = searchParams.get("symbol") || "NIFTY"
    
    const provider = getMarketDataProvider()
    const futures = await provider.getFutures(symbol)
    
    return NextResponse.json({ symbol, futures, timestamp: new Date().toISOString(), source: "DEMO" })
  } catch (err) {
    console.error("Futures error", err)
    return NextResponse.json({ error: "Failed to fetch futures" }, { status: 500 })
  }
}
