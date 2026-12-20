import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { verifyToken } from "@/lib/auth/jwt"
import { connectDB } from "@/lib/db/mongoose"
import { AnalysisHistory, Prediction } from "@/lib/db/models"

export async function GET(req: NextRequest) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get("auth-token")?.value
    if (!token) return NextResponse.json({ history: [] }, { status: 401 })
    
    const payload = await verifyToken(token)
    const userId = payload.userId
    
    try {
      await connectDB()
      const history = await AnalysisHistory.find({ userId }).sort({ timestamp: -1 }).limit(50)
      const predictions = await Prediction.find({ userId }).sort({ timestamp: -1 }).limit(50)
      return NextResponse.json({ history, predictions })
    } catch {
      // Demo data
      const now = new Date()
      const demoHistory = Array.from({ length: 10 }, (_, i) => {
        const d = new Date(now)
        d.setDate(now.getDate() - i)
        const directions = ["BULLISH", "BEARISH", "SIDEWAYS"] as const
        return {
          _id: `demo-${i}`,
          symbol: ["NIFTY", "BANKNIFTY", "RELIANCE"][i % 3],
          expiry: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          spotPrice: 24850 + i * 10,
          pcr: 0.9 + i * 0.05,
          maxPain: 24800 + i * 50,
          timestamp: d.toISOString(),
          source: "DEMO",
          aiResult: {
            direction: directions[i % 3],
            confidence: 70 + i,
          }
        }
      })
      return NextResponse.json({ history: demoHistory, predictions: demoHistory, demo: true })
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
    const body = await req.json()
    
    try {
      await connectDB()
      const history = await AnalysisHistory.create({ userId: payload.userId, ...body })
      return NextResponse.json({ history })
    } catch {
      return NextResponse.json({ success: true, demo: true })
    }
  } catch (err) {
    return NextResponse.json({ error: "Failed to save history" }, { status: 500 })
  }
}
