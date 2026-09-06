"use client"
import { useEffect, useState, useRef } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, Minus, Activity, BarChart3, Target, Brain, Layers, RefreshCw } from "lucide-react"
import { formatNumber, formatPercent } from "@/lib/utils"
import { DataSourceIndicator, DataSourceBadge } from "@/components/fno/data-source-indicator"
import { Skeleton } from "@/components/ui/skeleton"

interface Overview {
  indices: any[]
  marketStatus: string
  source: string
  timestamp: string
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<Overview | null>(null)
  const [selected, setSelected] = useState("NIFTY")
  const [chain, setChain] = useState<any>(null)
  const [pcr, setPcr] = useState<any>(null)
  const [maxPain, setMaxPain] = useState<any>(null)
  const [ai, setAi] = useState<any>(null)
  const [technical, setTechnical] = useState<any>(null)
  const [status, setStatus] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const loadData = async (showLoading = false) => {
    if (showLoading) setLoading(true)
    try {
      const [ovRes, chainRes, pcrRes, mpRes, aiRes, techRes, statusRes] = await Promise.all([
        fetch("/api/market/overview").then(r => r.json()),
        fetch(`/api/fno/option-chain?symbol=${selected}`).then(r => r.json()),
        fetch(`/api/fno/pcr?symbol=${selected}`).then(r => r.json()),
        fetch(`/api/fno/max-pain?symbol=${selected}`).then(r => r.json()),
        fetch(`/api/analysis/ai?symbol=${selected}`).then(r => r.json()),
        fetch(`/api/analysis/technical?symbol=${selected}`).then(r => r.json()),
        fetch("/api/market/status").then(r => r.json()).catch(() => null),
      ])
      setOverview(ovRes)
      setChain(chainRes)
      setPcr(pcrRes)
      setMaxPain(mpRes)
      setAi(aiRes)
      setTechnical(techRes)
      if (statusRes) setStatus(statusRes)
      setLastUpdate(new Date())
    } catch (e) {
      console.error(e)
    } finally {
      if (showLoading) setLoading(false)
    }
  }

  useEffect(() => {
    loadData(true)
  }, [selected])

  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(() => loadData(false), 30000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [selected, autoRefresh])

  if (loading) {
    return (
      <div className="container mx-auto p-4 md:p-6 space-y-6">
        <Skeleton className="h-20 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-20 w-full" /></CardContent></Card>
          ))}
        </div>
      </div>
    )
  }

  const instruments = ["NIFTY", "BANKNIFTY", "FINNIFTY", "RELIANCE", "TCS", "INFY"]
  const isLive = overview?.source === "LIVE"

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      {/* Truthful Data Source Indicator - P1 Fix */}
      <DataSourceIndicator 
        source={overview?.source || "DEMO"} 
        timestamp={overview?.timestamp || lastUpdate?.toISOString()} 
        symbol={selected}
        latencyMs={status?.latencyMs}
      />

      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-3">
            F&O Dashboard — Real-Time AI
            <DataSourceBadge source={overview?.source || "DEMO"} timestamp={lastUpdate?.toISOString()} />
            <Badge variant="outline" className="text-[10px] font-mono">
              {overview?.marketStatus} • {lastUpdate ? `Updated ${lastUpdate.toLocaleTimeString()}` : ""}
            </Badge>
          </h1>
          <p className="text-sm text-muted-foreground">
            {isLive ? "Live NSE data" : "Fallback demo (NSE unavailable)"} • Auto-refresh 30s • {chain?.rows?.length} strikes • {selected} • Model: {ai?.ai?.modelVersion}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <Button variant="outline" size="sm" onClick={() => loadData(false)} className="h-8">
            <RefreshCw className="h-3 w-3 mr-1" /> Refresh
          </Button>
          <Button variant={autoRefresh ? "default" : "outline"} size="sm" onClick={() => setAutoRefresh(!autoRefresh)} className="h-8">
            {autoRefresh ? "● Live ON (30s)" : "Live OFF"}
          </Button>
          {instruments.map(sym => (
            <Button key={sym} variant={selected === sym ? "default" : "outline"} size="sm" onClick={() => setSelected(sym)} className="h-8 font-mono">{sym}</Button>
          ))}
        </div>
      </div>

      {/* Market Overview - Real-time */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {overview?.indices.map((q: any) => (
          <Card key={q.symbol} className="hover:shadow-md transition-shadow border-l-4 border-l-primary/40 hover:border-l-primary">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex justify-between items-center">
                <span className="flex items-center gap-2 font-mono">
                  {q.symbol}
                  <DataSourceBadge source={q.source} compact />
                </span>
                <Badge variant={q.change >= 0 ? "bullish" : "bearish"} className="text-[10px]">{q.change >= 0 ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}{formatPercent(q.changePercent)}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono">{formatNumber(q.ltp, 2)}</div>
              <div className="text-xs text-muted-foreground font-mono">Vol: {(q.volume / 1e6).toFixed(1)}M • {q.source} • {new Date(q.timestamp).toLocaleTimeString()}</div>
              <div className="w-full h-1 bg-muted rounded-full mt-2 overflow-hidden">
                <div className={`h-full ${q.change >= 0 ? "bg-emerald-500" : "bg-red-500"}`} style={{ width: `${Math.min(100, Math.abs(q.changePercent) * 10)}%` }} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* F&O Summary - Real-time */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 border-l-4 border-l-primary/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5" /> {selected} F&O Summary
              <DataSourceBadge source={chain?.source || "DEMO"} />
            </CardTitle>
            <CardDescription className="font-mono text-xs">
              Spot: {chain?.spotPrice} • Expiry: {chain?.expiry} • {chain?.expiry ? Math.ceil((new Date(chain.expiry).getTime() - Date.now()) / 86400000) : "—"}d • 
              Source: {chain?.source} • {chain?.timestamp ? new Date(chain.timestamp).toLocaleTimeString() : ""} • {chain?.rows?.length} strikes
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-3 rounded-xl bg-muted/50 border">
              <div className="text-xs text-muted-foreground flex justify-between">PCR <DataSourceBadge source={chain?.source || "DEMO"} compact /></div>
              <div className="text-xl font-bold font-mono">{pcr?.pcr?.toFixed(3)}</div>
              <div className="text-[10px] text-muted-foreground truncate">{pcr?.interpretation?.sentiment}</div>
            </div>
            <div className="p-3 rounded-xl bg-muted/50 border">
              <div className="text-xs text-muted-foreground">Max Pain</div>
              <div className="text-xl font-bold font-mono">{maxPain?.maxPainStrike}</div>
              <div className="text-[10px] text-muted-foreground font-mono">{maxPain?.spotPrice ? ((maxPain.maxPainStrike - maxPain.spotPrice) / maxPain.spotPrice * 100).toFixed(2) + "% from spot" : ""}</div>
            </div>
            <div className="p-3 rounded-xl bg-red-500/5 border border-red-500/10">
              <div className="text-xs text-muted-foreground">Highest Call OI (Res)</div>
              <div className="text-lg font-bold font-mono">
                {chain?.rows ? [...chain.rows].sort((a: any, b: any) => (b.call?.oi || 0) - (a.call?.oi || 0))[0]?.strike : "—"}
              </div>
              <div className="text-[10px] text-muted-foreground font-mono">{chain?.rows ? formatNumber([...chain.rows].sort((a: any, b: any) => (b.call?.oi || 0) - (a.call?.oi || 0))[0]?.call?.oi || 0, 0) + " OI" : ""}</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
              <div className="text-xs text-muted-foreground">Highest Put OI (Sup)</div>
              <div className="text-lg font-bold font-mono">
                {chain?.rows ? [...chain.rows].sort((a: any, b: any) => (b.put?.oi || 0) - (a.put?.oi || 0))[0]?.strike : "—"}
              </div>
              <div className="text-[10px] text-muted-foreground font-mono">{chain?.rows ? formatNumber([...chain.rows].sort((a: any, b: any) => (b.put?.oi || 0) - (a.put?.oi || 0))[0]?.put?.oi || 0, 0) + " OI" : ""}</div>
            </div>
            <div className="p-3 rounded-xl bg-muted/50 border">
              <div className="text-xs text-muted-foreground">Call OI Total</div>
              <div className="text-lg font-bold font-mono">{pcr?.callOi ? (pcr.callOi / 1e6).toFixed(2) + "M" : "—"}</div>
              <div className="text-[9px] text-muted-foreground">Sum of all calls</div>
            </div>
            <div className="p-3 rounded-xl bg-muted/50 border">
              <div className="text-xs text-muted-foreground">Put OI Total</div>
              <div className="text-lg font-bold font-mono">{pcr?.putOi ? (pcr.putOi / 1e6).toFixed(2) + "M" : "—"}</div>
              <div className="text-[9px] text-muted-foreground">Sum of all puts</div>
            </div>
            <div className="p-3 rounded-xl bg-muted/50 border">
              <div className="text-xs text-muted-foreground">RSI (Live)</div>
              <div className="text-lg font-bold font-mono">{technical?.indicators?.rsi?.toFixed(1) || "—"}</div>
              <div className="text-[10px] text-muted-foreground">{technical?.indicators?.rsi > 70 ? "Overbought" : technical?.indicators?.rsi < 30 ? "Oversold" : "Neutral"}</div>
            </div>
            <div className="p-3 rounded-xl bg-muted/50 border">
              <div className="text-xs text-muted-foreground">Trend (Live)</div>
              <div className="text-lg font-bold flex items-center gap-1">
                {technical?.indicators?.trend === "BULLISH" && <TrendingUp className="h-4 w-4 text-emerald-500" />}
                {technical?.indicators?.trend === "BEARISH" && <TrendingDown className="h-4 w-4 text-red-500" />}
                {technical?.indicators?.trend === "SIDEWAYS" && <Minus className="h-4 w-4 text-amber-500" />}
                <span className="text-sm">{technical?.indicators?.trend || "—"}</span>
              </div>
              <div className="text-[9px] text-muted-foreground">From live candles</div>
            </div>
          </CardContent>
        </Card>

        <Card className={`${ai?.ai?.direction === "BULLISH" ? "border-emerald-500/40 bg-emerald-500/[0.04]" : ai?.ai?.direction === "BEARISH" ? "border-red-500/40 bg-red-500/[0.04]" : "border-amber-500/40 bg-amber-500/[0.04]"} border-2`}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Brain className="h-5 w-5" /> AI Insight
              <DataSourceBadge source={ai?.source || ai?.dataSource || "DEMO"} />
            </CardTitle>
            <CardDescription className="text-[11px] font-mono">Model: {ai?.ai?.modelVersion} • {ai?.ai?.horizon} • {ai?.dataSource} • {ai?.timestamp ? new Date(ai.timestamp).toLocaleTimeString() : ""}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center">
              <Badge variant={ai?.ai?.direction === "BULLISH" ? "bullish" : ai?.ai?.direction === "BEARISH" ? "bearish" : "neutral"} className="text-sm px-4 py-1.5">
                {ai?.ai?.direction} • {ai?.ai?.confidence}%
              </Badge>
              <div className="text-3xl font-bold mt-2 font-mono">{ai?.ai?.confidence}%</div>
              <div className="text-xs text-muted-foreground">Confidence • {ai?.ai?.riskLevel} Risk • Live features</div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20"><div className="font-bold font-mono">{ai?.ai?.probability?.bullish}%</div><div className="text-[10px]">Bull</div></div>
              <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/20"><div className="font-bold font-mono">{ai?.ai?.probability?.bearish}%</div><div className="text-[10px]">Bear</div></div>
              <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20"><div className="font-bold font-mono">{ai?.ai?.probability?.sideways}%</div><div className="text-[10px]">Side</div></div>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold">Top Live Factors:</div>
              {ai?.ai?.features?.slice(0, 3).map((f: any, i: number) => (
                <div key={i} className="text-xs flex justify-between p-2 rounded-lg bg-background border">
                  <span className="truncate mr-2 font-medium">{f.name}</span><span className="font-mono flex-shrink-0">{String(f.value)}</span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-3 bg-muted/30 p-2 rounded-lg border">{ai?.ai?.explanation}</p>
            <Link href={`/analysis/ai?symbol=${selected}`}><Button size="sm" className="w-full">Detailed AI Analysis →</Button></Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { href: `/fno/option-chain?symbol=${selected}`, label: "Option Chain", icon: Layers, desc: "Live OI" },
          { href: `/fno/oi-analysis?symbol=${selected}`, label: "OI Analysis", icon: Activity, desc: "Buildup" },
          { href: `/fno/pcr?symbol=${selected}`, label: "PCR", icon: BarChart3, desc: "Sentiment" },
          { href: `/fno/max-pain?symbol=${selected}`, label: "Max Pain", icon: Target, desc: "Theory" },
          { href: `/analysis/technical?symbol=${selected}`, label: "Technical", icon: TrendingUp, desc: "RSI/MACD" },
          { href: `/risk?symbol=${selected}`, label: "Risk", icon: Activity, desc: "P&L Calc" },
        ].map(item => {
          const Icon = item.icon
          return (
            <Link key={item.href} href={item.href}>
              <Card className="hover:shadow-md transition-all cursor-pointer h-full border-l-4 border-l-primary/20 hover:border-l-primary group">
                <CardContent className="p-4 text-center">
                  <Icon className="h-6 w-6 mx-auto mb-2 text-primary group-hover:scale-110 transition-transform" />
                  <div className="text-sm font-bold">{item.label}</div>
                  <div className="text-[10px] text-muted-foreground">{item.desc}</div>
                  <DataSourceBadge source={overview?.source || "DEMO"} compact className="mt-1" />
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      <Card className="bg-muted/20 border-dashed">
        <CardContent className="p-3 text-xs text-muted-foreground flex flex-col md:flex-row justify-between gap-2 font-mono">
          <span>Architecture: Frontend → API → {status?.provider || "RealMarketDataProvider"} → {isLive ? "LIVE NSE" : "FALLBACK DEMO"} → AI (RF + Heuristic) → Dashboard • Auto 30s • Source: {overview?.source}</span>
          <span className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${isLive ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} /> {isLive ? "LIVE" : "DEMO"} • Last: {lastUpdate?.toLocaleTimeString()} • {status?.latencyMs}ms</span>
        </CardContent>
      </Card>
    </div>
  )
}
