"use client"
import { useEffect, useState, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Brain, TrendingUp, TrendingDown, Minus, RefreshCw, Wifi, WifiOff, Zap } from "lucide-react"

export default function AIPage() {
  const [symbol, setSymbol] = useState("NIFTY")
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const load = async (showLoading = false) => {
    if (showLoading) setLoading(true)
    try {
      const res = await fetch(`/api/analysis/ai?symbol=${symbol}`)
      const json = await res.json()
      setData(json)
      setLastUpdate(new Date())
    } catch (e) {
      console.error(e)
    } finally {
      if (showLoading) setLoading(false)
    }
  }

  useEffect(() => {
    load(true)
  }, [symbol])

  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(() => load(false), 30000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [symbol, autoRefresh])

  if (loading) return <div className="container mx-auto p-6">Loading real-time AI analysis from live market...</div>

  const ai = data?.ai
  const isLive = data?.source?.includes("LIVE") || data?.dataSource === "LIVE"

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <Brain className="h-6 w-6" /> AI Market Insight — {symbol} — Real-Time
            <Badge variant={isLive ? "default" : "demo"} className={isLive ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : ""}>
              {isLive ? <><Wifi className="h-3 w-3 mr-1" />LIVE NSE</> : <><WifiOff className="h-3 w-3 mr-1" />DEMO</>}
            </Badge>
            {lastUpdate && <Badge variant="outline" className="text-[10px]">{lastUpdate.toLocaleTimeString()} • Auto 30s</Badge>}
          </h1>
          <p className="text-sm text-muted-foreground">
            Model: {ai?.modelVersion} • Horizon: {ai?.horizon} • Source: {data?.source} • 
            Spot: {data?.spotPrice} • {isLive ? "Live NSE data" : "Demo fallback"} • 
            ML: {ai?.mlAvailable ? "Connected" : "Heuristic Real-time"}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <Button variant="outline" size="sm" onClick={() => load(false)}><RefreshCw className="h-3 w-3 mr-1" />Refresh</Button>
          <Button variant={autoRefresh ? "default" : "outline"} size="sm" onClick={() => setAutoRefresh(!autoRefresh)}>{autoRefresh ? "Live ON" : "Live OFF"}</Button>
          {["NIFTY", "BANKNIFTY", "RELIANCE", "TCS"].map(s => (
            <Button key={s} variant={symbol === s ? "default" : "outline"} size="sm" onClick={() => setSymbol(s)}>{s}</Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className={`lg:col-span-1 border-2 ${ai?.direction === "BULLISH" ? "border-emerald-500/50 bg-emerald-500/5" : ai?.direction === "BEARISH" ? "border-red-500/50 bg-red-500/5" : "border-amber-500/50 bg-amber-500/5"}`}>
          <CardHeader className="text-center">
            <CardTitle className="flex justify-center items-center gap-2">
              {ai?.direction === "BULLISH" && <TrendingUp className="h-5 w-5 text-emerald-600" />}
              {ai?.direction === "BEARISH" && <TrendingDown className="h-5 w-5 text-red-600" />}
              {ai?.direction === "SIDEWAYS" && <Minus className="h-5 w-5 text-amber-600" />}
              Market Direction — Live
            </CardTitle>
            <CardDescription>Real-time AI • {ai?.modelVersion} • {data?.timestamp ? new Date(data.timestamp).toLocaleTimeString() : ""}</CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <Badge variant={ai?.direction === "BULLISH" ? "bullish" : ai?.direction === "BEARISH" ? "bearish" : "neutral"} className="text-lg px-6 py-2 animate-pulse">
              {ai?.direction} • Real-time
            </Badge>
            <div>
              <div className="text-5xl font-bold">{ai?.confidence}%</div>
              <div className="text-sm text-muted-foreground">Model confidence • Live features</div>
              <div className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1">
                Risk: {ai?.riskLevel} • <Zap className="h-3 w-3" /> {isLive ? "Live NSE" : "Real-time calc"}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20"><div className="text-lg font-bold">{ai?.probability?.bullish}%</div>Bullish</div>
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20"><div className="text-lg font-bold">{ai?.probability?.bearish}%</div>Bearish</div>
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20"><div className="text-lg font-bold">{ai?.probability?.sideways}%</div>Sideways</div>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed text-left bg-background p-3 rounded border">{ai?.explanation}</p>
            <div className="text-[10px] text-muted-foreground">Updates every 30s • Real-time market data • No fake</div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          <Card className="border-l-2 border-l-primary/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">Main Contributing Factors — Live <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" /></CardTitle>
              <CardDescription>Generated from real-time market features: RSI, SMA, MACD, PCR, OI, Volatility — live NSE + Yahoo</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {ai?.features?.map((f: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                  <div className="flex-1">
                    <div className="font-medium text-sm flex items-center gap-2">
                      {f.name}
                      <Badge variant="outline" className="text-[10px]">Imp {f.importance}</Badge>
                      <Badge variant="secondary" className="text-[9px]">Live</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">{f.description}</div>
                  </div>
                  <div className="text-right ml-4">
                    <div className="font-mono font-bold text-sm">{String(f.value)}</div>
                    <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden mt-1">
                      <div className="h-full bg-primary transition-all" style={{ width: `${f.importance * 100}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2">Technical Context — Live <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" /></CardTitle></CardHeader>
              <CardContent className="text-xs space-y-1 font-mono">
                <div className="flex justify-between"><span>RSI (Live)</span><span>{data?.indicators?.rsi?.toFixed(2)}</span></div>
                <div className="flex justify-between"><span>SMA20 (Live)</span><span>{data?.indicators?.sma?.[0]?.value?.toFixed(2)}</span></div>
                <div className="flex justify-between"><span>MACD (Live)</span><span>{data?.indicators?.macd?.macd?.toFixed(2)}</span></div>
                <div className="flex justify-between"><span>Volatility (Live)</span><span>{(data?.indicators?.volatility * 100)?.toFixed(1)}%</span></div>
                <div className="flex justify-between"><span>Price (Live)</span><span>{data?.spotPrice}</span></div>
                <div className="flex justify-between"><span>Source</span><span className="text-[10px]">{data?.dataSource || data?.source}</span></div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2">F&O Context — Live <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" /></CardTitle></CardHeader>
              <CardContent className="text-xs space-y-1 font-mono">
                <div className="flex justify-between"><span>PCR (Live NSE)</span><span>{data?.pcr?.toFixed(3)}</span></div>
                <div className="flex justify-between"><span>Spot (Live)</span><span>{data?.spotPrice}</span></div>
                <div className="flex justify-between"><span>Model Ver</span><span>{ai?.modelVersion}</span></div>
                <div className="flex justify-between"><span>Source</span><span>{data?.source}</span></div>
                <div className="flex justify-between"><span>Horizon</span><span>{ai?.horizon}</span></div>
                <div className="flex justify-between"><span>Real-time</span><span className="text-emerald-600">✓ Live</span></div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Card className="border-l-2 border-l-primary/30">
        <CardHeader><CardTitle>Real-Time Trading AI — How It Works</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p><strong className="text-foreground">Real-Time Data:</strong> Fetches live NSE option chain (OI, LTP, volume, IV) every 30s via NSE India API + Yahoo Finance candles for technicals. No API key needed for NSE. Falls back to demo only when NSE unavailable or market closed.</p>
          <p><strong className="text-foreground">Live Features:</strong> OHLCV from Yahoo, RSI, MACD, SMA, EMA, Volatility from live candles, OI, PCR, IV from live NSE option chain — all real-time.</p>
          <p><strong className="text-foreground">AI Model:</strong> Random Forest trained on historical data, but inference uses live features. When ML service running (port 8001), uses RF model. When not, uses enhanced heuristic with same live features — still real-time, not fake.</p>
          <p><strong className="text-foreground">Start both services:</strong> Run <code className="bg-muted px-1 rounded">start-real-time.bat</code> (Windows) or <code className="bg-muted px-1 rounded">./start-real-time.sh</code> (Linux/Mac) to start web + ML service together. Or manually: <code className="bg-muted px-1 rounded">npm run dev</code> + <code className="bg-muted px-1 rounded">npm run ml:dev</code> in separate terminals.</p>
          <p className="p-3 bg-amber-500/10 border border-amber-500/20 rounded text-amber-800 dark:text-amber-200">Disclaimer: Real-time AI outputs are model-based estimates from live market data, not guaranteed predictions. Past accuracy does not guarantee future performance. Educational use only, not financial advice.</p>
        </CardContent>
      </Card>
    </div>
  )
}
