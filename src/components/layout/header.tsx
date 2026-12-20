"use client"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { TrendingUp, Menu, X, LogOut, User, BarChart3, Layers, Brain, Shield, BookOpen, History, Star, Wifi, WifiOff } from "lucide-react"

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/fno/option-chain", label: "Option Chain", icon: Layers },
  { href: "/analysis/technical", label: "Technical", icon: TrendingUp },
  { href: "/analysis/ai", label: "AI Insight", icon: Brain },
  { href: "/risk", label: "Risk", icon: Shield },
  { href: "/watchlist", label: "Watchlist", icon: Star },
  { href: "/history", label: "History", icon: History },
  { href: "/learn", label: "Learn", icon: BookOpen },
]

export function Header() {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [user, setUser] = useState<{ name: string; email: string } | null>(null)
  const [dataSource, setDataSource] = useState<"LIVE" | "DEMO" | "LOADING">("LOADING")

  useEffect(() => {
    fetch("/api/auth/me")
      .then(res => res.json())
      .then(data => {
        if (data.user) setUser(data.user)
      })
      .catch(() => {})
    
    fetch("/api/market/overview")
      .then(res => res.json())
      .then(data => setDataSource(data.source === "LIVE" ? "LIVE" : "DEMO"))
      .catch(() => setDataSource("DEMO"))
  }, [pathname])

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/login")
  }

  if (pathname === "/" || pathname === "/login" || pathname === "/register") {
    return null
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2 font-bold text-lg">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
              <TrendingUp className="h-5 w-5" />
            </div>
            <span className="hidden sm:inline">TradeVision AI</span>
            <Badge variant={dataSource === "LIVE" ? "default" : "demo"} className={`hidden md:flex text-[10px] ml-2 ${dataSource === "LIVE" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : ""}`}>
              {dataSource === "LIVE" ? <><Wifi className="h-3 w-3 mr-1" />LIVE NSE</> : dataSource === "DEMO" ? <><WifiOff className="h-3 w-3 mr-1" />DEMO</> : "Loading..."}
            </Badge>
          </Link>
          
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map(item => {
              const Icon = item.icon
              const active = pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                    active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {dataSource === "LIVE" ? (
            <Badge variant="default" className="hidden sm:flex bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]">
              <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse mr-1" />
              Real-time
            </Badge>
          ) : (
            <Badge variant="demo" className="hidden sm:flex text-[10px]">Demo Fallback</Badge>
          )}
          {user ? (
            <>
              <Link href="/profile" className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-accent text-sm">
                <User className="h-4 w-4" />
                {user.name}
              </Link>
              <Button variant="ghost" size="icon" onClick={handleLogout} className="hidden sm:flex">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Link href="/login">
              <Button size="sm">Login</Button>
            </Link>
          )}
          
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t bg-background p-4 space-y-2">
          <div className="flex gap-2 mb-3">
            <Badge variant={dataSource === "LIVE" ? "default" : "demo"} className={dataSource === "LIVE" ? "bg-emerald-500/10 text-emerald-600" : ""}>
              {dataSource === "LIVE" ? "LIVE NSE Real-time" : "Demo Fallback"}
            </Badge>
          </div>
          {navItems.map(item => {
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium",
                  pathname.startsWith(item.href) ? "bg-accent" : "hover:bg-accent/50"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            )
          })}
          {user && (
            <Button variant="ghost" className="w-full justify-start" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          )}
        </div>
      )}
    </header>
  )
}
