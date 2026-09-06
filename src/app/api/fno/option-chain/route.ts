import { NextRequest, NextResponse } from "next/server"
import { getMarketDataProvider } from "@/lib/market-data"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const symbol = searchParams.get("symbol") || "NIFTY"
    const expiry = searchParams.get("expiry") || ""
    
    const provider = getMarketDataProvider()
    const expiries = await provider.getExpiries(symbol)
    const selectedExpiry = expiry || expiries[0]
    const chain = await provider.getOptionChain(symbol, selectedExpiry)
    
    return NextResponse.json(chain)
  } catch (err) {
    console.error("Option chain error", err)
    return NextResponse.json({ error: "Failed to fetch option chain" }, { status: 500 })
  }
}
