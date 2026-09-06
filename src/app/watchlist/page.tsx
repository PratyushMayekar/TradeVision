"use client"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { Star, Trash2, TrendingUp, Database, Shield, Clock } from "lucide-react"
import { DataSourceIndicator, DataSourceBadge } from "@/components/fno/data-source-indicator"
import { Skeleton } from "@/components/ui/skeleton"

export default function WatchlistPage() {
  const [watchlist, setWatchlist] = useState<any[]>([])
  const [symbol, setSymbol] = useState("")
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<any>(null)
  const [isDemo, setIsDemo] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [wlRes, statusRes] = await Promise.all([
        fetch("/api/watchlist").then(r => r.json()),
        fetch("/api/market/status").then(r => r.json()).catch(() => null)
      ])
      setWatchlist(wlRes.watchlist || [])
      setIsDemo(!!wlRes.demo)
      if (statusRes) setStatus(statusRes)
    } catch {} 
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const add = async () => {
    if (!symbol) return
    await fetch("/api/watchlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ symbol }) })
    setSymbol("")
    load()
  }

  const remove = async (sym: string) => {
    await fetch(`/api/watchlist?symbol=${sym}`, { method: "DELETE" })
    load()
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <DataSourceIndicator source={status?.status === "LIVE" ? "LIVE" : "DEMO"} timestamp={new Date().toISOString()} latencyMs={status?.latencyMs} />

      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <Star className="h-6 w-6" /> Watchlist — {watchlist.length} instruments
            <DataSourceBadge source={isDemo ? "DEMO" : "LIVE"} />
          </h1>
          <p className="text-sm text-muted-foreground">
            {status?.env?.hasMongo ? "Persisted to MongoDB • Survives refresh/logout" : "In-memory fallback • Set MONGODB_URI for persistence"} • {status?.provider}
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <Badge variant={status?.env?.hasMongo ? "default" : "outline"} className={status?.env?.hasMongo ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}>
            <Database className="h-3 w-3 mr-1" />
            {status?.env?.hasMongo ? "MongoDB Connected" : "In-Memory Demo"}
          </Badge>
          <Badge variant="outline" className="font-mono text-[10px]">{status?.status} • {status?.latencyMs}ms</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <Card className="border-l-4 border-l-primary/40">
            <CardHeader><CardTitle className="text-base">Add Instrument</CardTitle><CardDescription>Real-time tracking • NSE symbols</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input placeholder="NIFTY, BANKNIFTY, RELIANCE..." value={symbol} onChange={e => setSymbol(e.target.value.toUpperCase())} className="font-mono" />
                <Button onClick={add}>Add</Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["NIFTY","BANKNIFTY","FINNIFTY","RELIANCE","TCS","INFY","HDFCBANK","ICICIBANK"].map(s => (
                  <Button key={s} variant="outline" size="sm" className="h-7 text-[11px] font-mono" onClick={() => setSymbol(s)}>{s}</Button>
                ))}
              </div>
              <div className="text-[11px] text-muted-foreground bg-muted/50 p-2 rounded border">
                <strong>Persistence test:</strong> Add → Refresh → Should remain. Logout → Login → Should remain if MongoDB configured. Currently: {status?.env?.hasMongo ? "Real MongoDB" : "Demo in-memory (resets on restart)"}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Shield className="h-4 w-4" /> How Watchlist Works</CardTitle></CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
              <p><strong className="text-foreground">Backend:</strong> <code className="bg-muted px-1 rounded">/api/watchlist</code> → verifies JWT → tries MongoDB → fallback in-memory Map per userId</p>
              <p><strong className="text-foreground">Auth:</strong> JWT httpOnly cookie • Middleware protects /watchlist • Demo mode: any email works when DB not configured</p>
              <p><strong className="text-foreground">Production:</strong> Set MONGODB_URI in .env.local → real persistence across refresh/logout/login</p>
              <p><strong className="text-foreground">For Viva:</strong> Show add → refresh → still there → logout → login → still there (if MongoDB set)</p>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({length:4}).map((_,i) => <Skeleton key={i} className="h-32" />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {watchlist.map((item: any) => (
                <Card key={item.symbol} className="hover:shadow-md transition-all border-l-4 border-l-primary/20 hover:border-l-primary group">
                  <CardHeader className="flex flex-row justify-between items-center pb-2">
                    <CardTitle className="text-base font-mono flex items-center gap-2">
                      {item.symbol}
                      <Badge variant="outline" className="text-[9px] font-mono">LOT {item.symbol === "NIFTY" ? 75 : item.symbol === "BANKNIFTY" ? 30 : "—"}</Badge>
                    </CardTitle>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => remove(item.symbol)}><Trash2 className="h-4 w-4" /></Button>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                      <Clock className="h-3 w-3" /> Added: {new Date(item.addedAt).toLocaleString()}
                    </div>
                    <div className="flex gap-2">
                      <Link href={`/fno/option-chain?symbol=${item.symbol}`}><Button size="sm" variant="default" className="h-8"><TrendingUp className="h-3 w-3 mr-1" />Option Chain</Button></Link>
                      <Link href={`/dashboard?symbol=${item.symbol}`}><Button size="sm" variant="outline" className="h-8">Dashboard</Button></Link>
                      <Link href={`/analysis/ai?symbol=${item.symbol}`}><Button size="sm" variant="outline" className="h-8">AI</Button></Link>
                    </div>
                    <div className="text-[10px] text-muted-foreground">Source: {status?.status} • {isDemo ? "Demo persistence" : "MongoDB"} • Click Analyze to see live OI/PCR</div>
                  </CardContent>
                </Card>
              ))}
              {watchlist.length === 0 && (
                <Card className="md:col-span-2 border-dashed"><CardContent className="p-8 text-center space-y-3">
                  <Star className="h-12 w-12 mx-auto text-muted-foreground/30" />
                  <div className="text-muted-foreground">No instruments in watchlist</div>
                  <div className="text-xs text-muted-foreground">Add NIFTY, BANKNIFTY, RELIANCE etc. They persist to {status?.env?.hasMongo ? "MongoDB" : "in-memory (demo)"} and survive refresh when MongoDB configured.</div>
                  <div className="flex justify-center gap-2 flex-wrap">
                    {["NIFTY","BANKNIFTY","RELIANCE"].map(s => <Button key={s} variant="outline" size="sm" onClick={() => { setSymbol(s); setTimeout(() => add(), 100)}}>Add {s}</Button>)}
                  </div>
                </CardContent></Card>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
