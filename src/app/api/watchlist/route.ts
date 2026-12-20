import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { verifyToken } from "@/lib/auth/jwt"
import { connectDB } from "@/lib/db/mongoose"
import { Watchlist } from "@/lib/db/models"

// In-memory fallback for demo
const demoWatchlists = new Map<string, any[]>()

export async function GET(req: NextRequest) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get("auth-token")?.value
    if (!token) return NextResponse.json({ watchlist: [] }, { status: 401 })
    
    const payload = await verifyToken(token)
    const userId = payload.userId
    
    try {
      await connectDB()
      const items = await Watchlist.find({ userId }).sort({ addedAt: -1 })
      return NextResponse.json({ watchlist: items })
    } catch {
      // Demo fallback
      const items = demoWatchlists.get(userId) || [
        { symbol: "NIFTY", addedAt: new Date().toISOString() },
        { symbol: "BANKNIFTY", addedAt: new Date().toISOString() },
        { symbol: "RELIANCE", addedAt: new Date().toISOString() },
      ]
      return NextResponse.json({ watchlist: items, demo: true })
    }
  } catch (err) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get("auth-token")?.value
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    
    const payload = await verifyToken(token)
    const userId = payload.userId
    const body = await req.json()
    const { symbol, preferredExpiry } = body
    
    if (!symbol) return NextResponse.json({ error: "Symbol required" }, { status: 400 })
    
    try {
      await connectDB()
      const existing = await Watchlist.findOne({ userId, symbol: symbol.toUpperCase() })
      if (existing) return NextResponse.json({ watchlist: existing, message: "Already in watchlist" })
      
      const item = await Watchlist.create({ userId, symbol: symbol.toUpperCase(), preferredExpiry })
      return NextResponse.json({ watchlist: item })
    } catch {
      const items = demoWatchlists.get(userId) || []
      if (items.find((i: any) => i.symbol === symbol.toUpperCase())) {
        return NextResponse.json({ message: "Already in watchlist" })
      }
      const newItem = { _id: Date.now().toString(), symbol: symbol.toUpperCase(), preferredExpiry, addedAt: new Date().toISOString() }
      items.push(newItem)
      demoWatchlists.set(userId, items)
      return NextResponse.json({ watchlist: newItem, demo: true })
    }
  } catch (err) {
    return NextResponse.json({ error: "Failed to add to watchlist" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get("auth-token")?.value
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    
    const payload = await verifyToken(token)
    const userId = payload.userId
    const { searchParams } = new URL(req.url)
    const symbol = searchParams.get("symbol")
    
    if (!symbol) return NextResponse.json({ error: "Symbol required" }, { status: 400 })
    
    try {
      await connectDB()
      await Watchlist.deleteOne({ userId, symbol: symbol.toUpperCase() })
      return NextResponse.json({ success: true })
    } catch {
      const items = demoWatchlists.get(userId) || []
      demoWatchlists.set(userId, items.filter((i: any) => i.symbol !== symbol.toUpperCase()))
      return NextResponse.json({ success: true, demo: true })
    }
  } catch (err) {
    return NextResponse.json({ error: "Failed to remove" }, { status: 500 })
  }
}
