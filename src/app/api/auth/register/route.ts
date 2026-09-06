import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { connectDB } from "@/lib/db/mongoose"
import { User } from "@/lib/db/models"
import { hashPassword, validatePasswordStrength } from "@/lib/auth/password"
import { signToken } from "@/lib/auth/jwt"

const schema = z.object({
  name: z.string().min(2).max(50),
  email: z.string().email(),
  password: z.string().min(8),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = schema.safeParse(body)
    
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.issues }, { status: 400 })
    }
    
    const { name, email, password } = parsed.data
    
    const strength = validatePasswordStrength(password)
    if (!strength.valid) {
      return NextResponse.json({ error: strength.errors.join(", ") }, { status: 400 })
    }
    
    try {
      await connectDB()
    } catch (e) {
      // If DB not configured, still allow demo registration with in-memory? For now return demo mode
      console.warn("DB not available, using mock registration")
      const token = await signToken({ userId: "demo-" + email, email, name })
      const res = NextResponse.json({ user: { email, name }, token, demo: true })
      res.cookies.set("auth-token", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 60 * 60 * 24 * 7 })
      return res
    }
    
    const existing = await User.findOne({ email: email.toLowerCase() })
    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 })
    }
    
    const passwordHash = await hashPassword(password)
    const user = await User.create({ email: email.toLowerCase(), name, passwordHash })
    
    const token = await signToken({ userId: user._id.toString(), email: user.email, name: user.name })
    
    const response = NextResponse.json({ user: { email: user.email, name: user.name, id: user._id } })
    response.cookies.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    })
    
    return response
  } catch (err) {
    console.error("Register error", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
