import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { connectDB } from "@/lib/db/mongoose"
import { User } from "@/lib/db/models"
import { verifyPassword } from "@/lib/auth/password"
import { signToken } from "@/lib/auth/jwt"

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 })
    }
    
    const { email, password } = parsed.data
    
    try {
      await connectDB()
      const user = await User.findOne({ email: email.toLowerCase() })
      if (!user) {
        return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
      }
      
      const valid = await verifyPassword(password, user.passwordHash)
      if (!valid) {
        return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
      }
      
      const token = await signToken({ userId: user._id.toString(), email: user.email, name: user.name })
      const res = NextResponse.json({ user: { email: user.email, name: user.name, id: user._id } })
      res.cookies.set("auth-token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 7,
        path: "/",
      })
      return res
    } catch (dbError) {
      console.warn("DB not available, checking demo credentials")
      // Demo fallback: allow any login when DB not configured, for demo purposes
      // In production, this should be removed
      if (process.env.MONGODB_URI || process.env.DATABASE_URL) {
        throw dbError
      }
      // Demo mode: accept any credentials and create demo session
      const token = await signToken({ userId: "demo-" + email, email, name: email.split("@")[0] })
      const res = NextResponse.json({ user: { email, name: email.split("@")[0] }, demo: true })
      res.cookies.set("auth-token", token, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 7, path: "/" })
      return res
    }
  } catch (err) {
    console.error("Login error", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
