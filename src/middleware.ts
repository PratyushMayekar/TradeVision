import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { jwtVerify } from "jose"

const AUTH_SECRET = process.env.AUTH_SECRET || process.env.JWT_SECRET || "dev-secret-change-in-production-please-use-32-chars"
const secret = new TextEncoder().encode(AUTH_SECRET)

// Routes that require auth (protected)
const protectedRoutes = ["/watchlist", "/history", "/profile", "/settings", "/api/watchlist", "/api/history"]

// Routes that should redirect to dashboard if already logged in
const authRoutes = ["/login", "/register"]

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get("auth-token")?.value

  // Check if route is protected
  const isProtectedRoute = protectedRoutes.some(route => pathname === route || pathname.startsWith(route + "/") || pathname.startsWith(route + "?"))

  // If not protected, allow
  if (!isProtectedRoute) {
    // If user is logged in and tries to access login/register, redirect to dashboard
    if (authRoutes.includes(pathname) && token) {
      try {
        await jwtVerify(token, secret)
        return NextResponse.redirect(new URL("/dashboard", request.url))
      } catch {
        // Invalid token, allow access to login
      }
    }
    return NextResponse.next()
  }

  // For protected routes, check auth
  if (!token) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized — Login required for watchlist/history", demo: true, watchlist: [], history: [] }, { status: 401 })
    }
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("from", pathname)
    return NextResponse.redirect(loginUrl)
  }

  try {
    await jwtVerify(token, secret)
    return NextResponse.next()
  } catch {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 })
    }
    const loginUrl = new URL("/login", request.url)
    return NextResponse.redirect(loginUrl)
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
