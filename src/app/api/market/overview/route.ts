import { NextResponse } from "next/server"
import { getMarketDataProvider } from "@/lib/market-data"

export async function GET() {
  try {
    const provider = getMarketDataProvider()
    const data = await provider.getMarketOverview()
    return NextResponse.json(data)
  } catch (err) {
    console.error("Market overview error", err)
    return NextResponse.json({ error: "Failed to fetch market overview" }, { status: 500 })
  }
}
