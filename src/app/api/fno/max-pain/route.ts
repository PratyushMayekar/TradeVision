import { NextRequest, NextResponse } from "next/server"
import { getMarketDataProvider } from "@/lib/market-data"
import { explainMaxPain } from "@/lib/calculations/max-pain"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const symbol = searchParams.get("symbol") || "NIFTY"
    const expiry = searchParams.get("expiry") || ""
    
    const provider = getMarketDataProvider()
    const expiries = await provider.getExpiries(symbol)
    const selectedExpiry = expiry || expiries[0]
    const maxPainData = await provider.getMaxPain(symbol, selectedExpiry)
    const chain = await provider.getOptionChain(symbol, selectedExpiry)
    
    const explanation = explainMaxPain(maxPainData.maxPainStrike, chain.spotPrice)
    
    return NextResponse.json({ ...maxPainData, spotPrice: chain.spotPrice, explanation })
  } catch (err) {
    console.error("MaxPain error", err)
    return NextResponse.json({ error: "Failed to fetch Max Pain" }, { status: 500 })
  }
}
