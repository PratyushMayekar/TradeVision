import { NextRequest, NextResponse } from "next/server"
import { getMarketDataProvider } from "@/lib/market-data"
import { interpretPCR } from "@/lib/calculations/pcr"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const symbol = searchParams.get("symbol") || "NIFTY"
    const expiry = searchParams.get("expiry") || ""
    
    const provider = getMarketDataProvider()
    const expiries = await provider.getExpiries(symbol)
    const selectedExpiry = expiry || expiries[0]
    const pcrData = await provider.getPCR(symbol, selectedExpiry)
    const interpretation = interpretPCR(pcrData.pcr)
    
    return NextResponse.json({ ...pcrData, interpretation })
  } catch (err) {
    console.error("PCR error", err)
    return NextResponse.json({ error: "Failed to fetch PCR" }, { status: 500 })
  }
}
