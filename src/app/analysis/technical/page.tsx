"use client"
import { useEffect, useState, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ComposedChart, Bar, Area } from "recharts"
import { RefreshCw } from "lucide-react"
import { DataSourceIndicator, DataSourceBadge } from "@/components/fno/data-source-indicator"
import { Skeleton } from "@/components/ui/skeleton"

export default function TechnicalPage() {
  const [symbol, setSymbol] = useState("NIFTY")
  const [data, setData] = useState<any>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const load = async () => {
    try {
      const res = await fetch(`/api/analysis/technical?symbol=${symbol}`)
      const json = await res.json()
      setData(json)
      setLastUpdate(new Date())
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    load()
  }, [symbol])

  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(load, 30000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [symbol, autoRefresh])

  if (!data) return <div className="container mx-auto p-6 space-y-4"><Skeleton className="h-20 w-full" /><Skeleton className="h-96 w-full" /></div>

  const indicators = data.indicators
  const isLive = data.source === "LIVE"

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <DataSourceIndicator source={data.source} timestamp={data.timestamp || lastUpdate?.toISOString()} symbol={symbol} />

      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            Technical Analysis — {symbol}
            <DataSourceBadge source={data.source} timestamp={lastUpdate?.toISOString()} />
            {lastUpdate && <Badge variant="outline" className="text-[10px] font-mono">{lastUpdate.toLocaleTimeString()} • Auto 30s</Badge>}
          </h1>
          <p className="text-sm text-muted-foreground font-mono text-xs">
            Price: {data.quote.ltp} • Trend: {indicators.trend} • RSI: {indicators.rsi?.toFixed(1)} • 
            Source: {data.source} • Yahoo live candles • {data.chartData?.length} candles • {isLive ? "Live" : "Fallback demo"}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="h-3 w-3 mr-1" />Refresh</Button>
          <Button variant={autoRefresh ? "default" : "outline"} size="sm" onClick={() => setAutoRefresh(!autoRefresh)}>{autoRefresh ? "● Live ON" : "Live OFF"}</Button>
          {["NIFTY", "BANKNIFTY", "RELIANCE", "TCS"].map(s => (
            <Button key={s} variant={symbol === s ? "default" : "outline"} size="sm" className="font-mono h-8" onClick={() => setSymbol(s)}>{s}</Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <Card className="lg:col-span-3 border-l-2 border-l-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Price with SMA20/EMA20 & Bollinger Bands — Live
              {isLive && <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" />}
            </CardTitle>
            <CardDescription>Real-time Yahoo Finance candles • Updates every 30s • {data.source}</CardDescription>
          </CardHeader>
          <CardContent className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data.chartData}>
                <XAxis dataKey="timestamp" tick={{ fontSize: 10 }} />
                <YAxis domain={["auto", "auto"]} />
                <Tooltip />
                <Area type="monotone" dataKey="bbUpper" stroke="none" fill="#3b82f6" fillOpacity={0.05} />
                <Area type="monotone" dataKey="bbLower" stroke="none" fill="#3b82f6" fillOpacity={0.05} />
                <Line type="monotone" dataKey="close" stroke="#0f172a" strokeWidth={2} dot={false} name="Close (Live)" />
                <Line type="monotone" dataKey="sma20" stroke="#f59e0b" strokeWidth={1} dot={false} name="SMA20" />
                <Line type="monotone" dataKey="ema20" stroke="#8b5cf6" strokeWidth={1} dot={false} name="EMA20" />
                <Line type="monotone" dataKey="bbMiddle" stroke="#3b82f6" strokeWidth={1} strokeDasharray="3 3" dot={false} name="BB Middle" />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm flex items-center gap-2">Key Levels — Live <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" /></CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div><span className="text-muted-foreground">SMA20:</span> <span className="font-mono float-right">{indicators.sma?.find((s: any) => s.period === 20)?.value?.toFixed(2)}</span></div>
              <div><span className="text-muted-foreground">SMA50:</span> <span className="font-mono float-right">{indicators.sma?.find((s: any) => s.period === 50)?.value?.toFixed(2)}</span></div>
              <div><span className="text-muted-foreground">EMA20:</span> <span className="font-mono float-right">{indicators.ema?.[0]?.value?.toFixed(2)}</span></div>
              <div><span className="text-muted-foreground">Volatility:</span> <span className="font-mono float-right">{(indicators.volatility * 100)?.toFixed(1)}%</span></div>
              <div className="pt-2">
                <div className="font-semibold">Support (Live)</div>
                {indicators.support?.map((s: number, i: number) => <div key={i} className="font-mono text-emerald-600">{s.toFixed(2)}</div>)}
              </div>
              <div>
                <div className="font-semibold">Resistance (Live)</div>
                {indicators.resistance?.map((r: number, i: number) => <div key={i} className="font-mono text-red-600">{r.toFixed(2)}</div>)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm flex items-center gap-2">Momentum — Live <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" /></CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm"><span>RSI (Live)</span><Badge variant={indicators.rsi > 70 ? "bearish" : indicators.rsi < 30 ? "bullish" : "neutral"}>{indicators.rsi?.toFixed(1)}</Badge></div>
              <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${indicators.rsi}%` }} />
              </div>
              <div className="text-[11px] text-muted-foreground">{indicators.rsi > 70 ? "Overbought (>70)" : indicators.rsi < 30 ? "Oversold (<30)" : "Neutral (30-70)"} — Live</div>
              <div className="pt-2 space-y-1 text-xs font-mono">
                <div className="flex justify-between"><span>MACD (Live)</span><span>{indicators.macd?.macd?.toFixed(2)}</span></div>
                <div className="flex justify-between"><span>Signal</span><span>{indicators.macd?.signal?.toFixed(2)}</span></div>
                <div className="flex justify-between"><span>Hist</span><span className={indicators.macd?.histogram > 0 ? "text-emerald-600" : "text-red-600"}>{indicators.macd?.histogram?.toFixed(2)}</span></div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2">RSI Chart — Live <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" /></CardTitle></CardHeader>
          <CardContent className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.chartData}>
                <XAxis dataKey="timestamp" tick={{ fontSize: 10 }} hide />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="rsi" stroke="#8b5cf6" strokeWidth={2} dot={false} name="RSI Live" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2">MACD — Live <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" /></CardTitle></CardHeader>
          <CardContent className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data.chartData}>
                <XAxis dataKey="timestamp" tick={{ fontSize: 10 }} hide />
                <YAxis />
                <Tooltip />
                <Bar dataKey="macdHist" fill="#3b82f6" name="Hist Live" />
                <Line type="monotone" dataKey="macd" stroke="#0f172a" dot={false} name="MACD Live" />
                <Line type="monotone" dataKey="macdSignal" stroke="#ef4444" dot={false} name="Signal" />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="border-l-2 border-l-primary/30">
        <CardHeader><CardTitle>Interpretation — Live Market (Educational)</CardTitle><CardDescription>Real-time analysis from Yahoo Finance candles • Not financial advice</CardDescription></CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p><strong className="text-foreground">Trend (Live):</strong> {indicators.trend} — Price vs SMA20 and MACD from live candles.</p>
          <p><strong className="text-foreground">RSI (Live):</strong> {indicators.rsi?.toFixed(1)} — {indicators.rsi > 70 ? "Overbought, potential pullback risk in live market" : indicators.rsi < 30 ? "Oversold, potential bounce in live market" : "Neutral momentum in live market"}.</p>
          <p><strong className="text-foreground">MACD (Live):</strong> {indicators.macd?.macd > indicators.macd?.signal ? "Bullish crossover in live market" : "Bearish in live market"} — Histogram {indicators.macd?.histogram?.toFixed(2)}.</p>
          <p><strong className="text-foreground">Bollinger (Live):</strong> Price {data.quote.ltp > indicators.bollinger?.upper ? "above upper band (overbought live)" : data.quote.ltp < indicators.bollinger?.lower ? "below lower band (oversold live)" : "within bands live"}.</p>
          <p className="text-xs bg-muted p-2 rounded">Source: Yahoo Finance real-time candles for {symbol} ({data.source}) • Updates every 30s • Last: {lastUpdate?.toLocaleTimeString()}</p>
        </CardContent>
      </Card>
    </div>
  )
}
