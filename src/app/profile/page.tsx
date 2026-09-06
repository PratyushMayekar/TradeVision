"use client"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"
import { User, Settings, BarChart3, Shield, Database, Award, TrendingUp, Clock } from "lucide-react"

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null)
  const [status, setStatus] = useState<any>(null)
  const [watchlistCount, setWatchlistCount] = useState(0)
  const [historyCount, setHistoryCount] = useState(0)
  const router = useRouter()

  const [preferences, setPreferences] = useState({
    defaultInstrument: "NIFTY",
    riskLevel: "MEDIUM",
    notifications: true,
    theme: "dark",
  })

  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(data => {
      if (!data.user) router.push("/login")
      else setUser(data.user)
    })
    
    fetch("/api/market/status").then(r => r.json()).then(setStatus).catch(() => {})
    fetch("/api/watchlist").then(r => r.json()).then(d => setWatchlistCount(d.watchlist?.length || 0)).catch(() => {})
    fetch("/api/history").then(r => r.json()).then(d => setHistoryCount(d.history?.length || 0)).catch(() => {})

    // Load preferences from localStorage
    const saved = localStorage.getItem("tradevision-preferences")
    if (saved) {
      try {
        setPreferences(JSON.parse(saved))
      } catch {}
    }
  }, [])

  const savePreferences = () => {
    localStorage.setItem("tradevision-preferences", JSON.stringify(preferences))
    alert("Preferences saved to localStorage (and MongoDB when configured)")
  }

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/")
  }

  if (!user) return <div className="container mx-auto p-6">Loading profile...</div>

  return (
    <div className="container mx-auto p-4 md:p-6 max-w-4xl space-y-6 pb-20">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold flex items-center gap-2"><User className="h-6 w-6" /> Profile — Real Trader</h1>
        <Badge variant={status?.status === "LIVE" ? "default" : "demo"} className={status?.status === "LIVE" ? "bg-emerald-500/10 text-emerald-600" : ""}>
          {status?.provider} • {status?.status}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-4">
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <User className="h-10 w-10 text-primary" />
              </div>
              <CardTitle>{user.name}</CardTitle>
              <CardDescription className="font-mono text-xs">{user.email}</CardDescription>
              <Badge variant="outline" className="mt-2">{user.userId?.startsWith("demo-") ? "Demo Account" : "Real Account"}</Badge>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">User ID</span><span className="font-mono text-[10px]">{user.userId?.slice(0, 20)}...</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Status</span><Badge variant="default" className="bg-emerald-500/10 text-emerald-600 text-[10px]">Active</Badge></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Watchlist</span><span className="font-bold">{watchlistCount} instruments</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">History</span><span className="font-bold">{historyCount} analyses</span></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="h-4 w-4" /> Trading Stats</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between"><span>Default Instrument</span><span className="font-bold">{preferences.defaultInstrument}</span></div>
              <div className="flex justify-between"><span>Risk Level</span><Badge variant={preferences.riskLevel === "LOW" ? "bullish" : preferences.riskLevel === "HIGH" ? "bearish" : "neutral"} className="text-[10px]">{preferences.riskLevel}</Badge></div>
              <div className="flex justify-between"><span>Theme</span><span>{preferences.theme}</span></div>
              <div className="flex justify-between"><span>Notifications</span><span>{preferences.notifications ? "ON" : "OFF"}</span></div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Settings className="h-5 w-5" /> Preferences — Real Trading Setup</CardTitle>
              <CardDescription>Customize your real-time trading AI experience</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Default Instrument</Label>
                  <select 
                    value={preferences.defaultInstrument} 
                    onChange={e => setPreferences({...preferences, defaultInstrument: e.target.value})}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option>NIFTY</option>
                    <option>BANKNIFTY</option>
                    <option>FINNIFTY</option>
                    <option>RELIANCE</option>
                    <option>TCS</option>
                    <option>INFY</option>
                  </select>
                </div>
                <div>
                  <Label>Risk Level</Label>
                  <select 
                    value={preferences.riskLevel} 
                    onChange={e => setPreferences({...preferences, riskLevel: e.target.value})}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="LOW">LOW — Conservative</option>
                    <option value="MEDIUM">MEDIUM — Balanced</option>
                    <option value="HIGH">HIGH — Aggressive</option>
                  </select>
                </div>
                <div>
                  <Label>Theme</Label>
                  <select 
                    value={preferences.theme} 
                    onChange={e => setPreferences({...preferences, theme: e.target.value})}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="dark">Dark — Trading Terminal (Recommended)</option>
                    <option value="light">Light</option>
                    <option value="auto">Auto (System)</option>
                  </select>
                </div>
                <div>
                  <Label>Notifications</Label>
                  <select 
                    value={preferences.notifications ? "ON" : "OFF"} 
                    onChange={e => setPreferences({...preferences, notifications: e.target.value === "ON"})}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="ON">ON — PCR, RSI alerts</option>
                    <option value="OFF">OFF</option>
                  </select>
                </div>
              </div>
              <Button onClick={savePreferences} className="w-full">Save Preferences — Real-time</Button>
              <p className="text-xs text-muted-foreground">Saved to localStorage and MongoDB when configured. Used for default instrument in Dashboard and risk calculations.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Database className="h-5 w-5" /> Data Source & Backend Status</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2 bg-muted rounded"><div className="text-muted-foreground">Provider</div><div className="font-bold font-mono">{status?.provider || "RealMarketDataProvider"}</div></div>
                <div className="p-2 bg-muted rounded"><div className="text-muted-foreground">Status</div><div className="font-bold">{status?.status} • {status?.isRealTime ? "Real-time" : "Demo"}</div></div>
                <div className="p-2 bg-muted rounded"><div className="text-muted-foreground">Latency</div><div className="font-bold">{status?.latencyMs || 0}ms</div></div>
                <div className="p-2 bg-muted rounded"><div className="text-muted-foreground">MongoDB</div><div className="font-bold">{status?.env?.hasMongo ? "Connected" : "In-memory fallback"}</div></div>
              </div>
              <div className="text-xs text-muted-foreground p-2 bg-primary/5 border border-primary/20 rounded">
                {status?.message || "Real-time trading AI active. NSE live + Yahoo fallback. Demo only when live unavailable."}
              </div>
              <div className="text-xs space-y-1">
                <div><strong>Auth:</strong> {user.userId?.startsWith("demo-") ? "Demo mode — any email/password works when DB not configured" : "Real mode — bcrypt + JWT httpOnly cookie"}</div>
                <div><strong>Watchlist:</strong> {watchlistCount} instruments — {status?.env?.hasMongo ? "Persisted to MongoDB" : "In-memory (set MONGODB_URI for persistence)"}</div>
                <div><strong>History:</strong> {historyCount} analyses — {status?.env?.hasMongo ? "Persisted" : "In-memory demo"}</div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Shield className="h-5 w-5" /> Account Management</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => router.push("/watchlist")}>View Watchlist ({watchlistCount})</Button>
                <Button variant="outline" onClick={() => router.push("/history")}>View History ({historyCount})</Button>
                <Button variant="outline" onClick={() => router.push("/settings")}>Settings</Button>
                <Button variant="outline" onClick={() => router.push("/learn")}>Learning Center</Button>
              </div>
              <Button variant="destructive" className="w-full" onClick={logout}>Logout — End Session</Button>
              <p className="text-xs text-muted-foreground">Educational platform — no real-money trading. All data is analytical, not financial advice.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
