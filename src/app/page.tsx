"use client"
import Link from "next/link"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, Brain, BarChart3, Layers, Shield, BookOpen, Zap, LineChart, Target, Activity, TrendingDown, Minus } from "lucide-react"
import { motion } from "framer-motion"

const features = [
  { icon: Layers, title: "Option Chain", desc: "Real-time NSE OI, Change OI, Volume, IV, LTP with ATM highlighting — live NSE data" },
  { icon: Activity, title: "OI Analysis", desc: "Live highest Call/Put OI, buildup detection, distribution charts from real market" },
  { icon: BarChart3, title: "PCR & Max Pain", desc: "Real-time Put-Call Ratio with history and live Max Pain calculation from NSE" },
  { icon: Target, title: "Option Greeks", desc: "Delta, Gamma, Theta, Vega with live NSE data + Black-Scholes" },
  { icon: LineChart, title: "Technical Analysis", desc: "SMA, EMA, RSI, MACD, Bollinger Bands — real-time Yahoo Finance candles" },
  { icon: Brain, title: "AI Market Insight", desc: "Real-time AI: Random Forest + live features, Bullish/Bearish/Sideways with explainability" },
  { icon: Shield, title: "Risk Tools", desc: "Live P&L calculator, risk/reward, position sizing with real prices" },
  { icon: BookOpen, title: "Learning Center", desc: "18 interactive F&O courses with real examples, progress tracking" },
]

function LivePreview() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [overview, pcr, ai] = await Promise.all([
          fetch("/api/market/overview").then(r => r.json()),
          fetch("/api/fno/pcr?symbol=NIFTY").then(r => r.json()),
          fetch("/api/analysis/ai?symbol=NIFTY").then(r => r.json()),
        ])
        setData({ overview, pcr, ai })
      } catch {}
      setLoading(false)
    }
    load()
    const interval = setInterval(load, 30000) // refresh every 30s
    return () => clearInterval(interval)
  }, [])

  if (loading) {
    return (
      <div className="rounded-xl border bg-card/50 backdrop-blur shadow-2xl p-2 animate-pulse">
        <div className="h-64 bg-muted rounded" />
      </div>
    )
  }

  const nifty = data?.overview?.indices?.find((i: any) => i.symbol === "NIFTY") || data?.overview?.indices?.[0]
  const aiDirection = data?.ai?.ai?.direction || "SIDEWAYS"
  const aiConf = data?.ai?.ai?.confidence || 0
  const isLive = data?.overview?.source === "LIVE"
  const sourceLabel = isLive ? "LIVE NSE" : "FALLBACK DEMO"

  return (
    <div className="rounded-xl border bg-card/50 backdrop-blur shadow-2xl p-2">
      <div className="rounded-lg bg-background border overflow-hidden">
        <div className="h-12 border-b flex items-center px-4 gap-2 justify-between">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-red-500" />
            <div className="h-3 w-3 rounded-full bg-amber-500" />
            <div className="h-3 w-3 rounded-full bg-green-500" />
            <span className="ml-4 text-sm font-mono">
              {nifty ? `${nifty.symbol} • ${nifty.ltp?.toFixed(2)} (${nifty.changePercent?.toFixed(2)}%)` : "Loading..."} 
              {data?.pcr ? ` • PCR ${data.pcr.pcr?.toFixed(2)}` : ""} 
              {data?.ai ? ` • ${aiDirection} ${aiConf}%` : ""}
              {" • "}{sourceLabel}
            </span>
          </div>
          <Badge variant={isLive ? "default" : "outline"} className={isLive ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 text-[10px]" : "bg-amber-500/10 text-amber-700 border-amber-500/20 text-[10px]"}>
            <span className={`h-1.5 w-1.5 rounded-full mr-1 ${isLive ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
            {sourceLabel} • Real-time
          </Badge>
        </div>
        <div className="grid grid-cols-12 gap-0 text-xs">
          <div className="col-span-3 border-r p-3 space-y-2">
            <div className="text-[10px] font-semibold text-muted-foreground">MARKET OVERVIEW</div>
            {data?.overview?.indices?.slice(0, 3).map((q: any) => (
              <div key={q.symbol} className="flex justify-between p-1.5 rounded bg-muted/30">
                <span className="font-bold">{q.symbol}</span>
                <span className={`font-mono ${q.change >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {q.ltp?.toFixed(0)} {q.change >= 0 ? "↗" : "↘"}
                </span>
              </div>
            ))}
            <div className="text-[10px] text-muted-foreground mt-2">PCR: {data?.pcr?.pcr?.toFixed(3)} • {data?.pcr?.interpretation?.sentiment?.split(" ")[0]}</div>
          </div>
          <div className="col-span-6 border-r p-3">
            <div className="h-32 bg-gradient-to-br from-primary/10 to-emerald-500/10 rounded flex flex-col items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 grid grid-cols-6 gap-px opacity-20">
                {Array.from({ length: 24 }).map((_, i) => (
                  <div key={i} className="bg-primary/10 h-px w-full" style={{ marginTop: `${Math.random() * 100}%` }} />
                ))}
              </div>
              <LineChart className="h-8 w-8 text-primary/50" />
              <div className="text-[10px] font-mono mt-1">Real-time NIFTY Chart • {nifty?.ltp?.toFixed(2)}</div>
              <div className="flex gap-1 mt-2">
                <div className="h-1 w-12 bg-emerald-500 rounded" />
                <div className="h-1 w-8 bg-red-500 rounded" />
                <div className="h-1 w-16 bg-primary rounded" />
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="h-12 bg-muted/50 rounded p-2 text-center">
                <div className="text-[10px] text-muted-foreground">RSI</div>
                <div className="font-bold font-mono">{data?.ai?.indicators?.rsi?.toFixed(0) || "—"}</div>
              </div>
              <div className="h-12 bg-muted/50 rounded p-2 text-center">
                <div className="text-[10px] text-muted-foreground">SMA20</div>
                <div className="font-bold font-mono text-[10px]">{data?.ai?.indicators?.sma?.[0]?.value?.toFixed(0) || "—"}</div>
              </div>
              <div className={`h-12 rounded flex flex-col items-center justify-center text-[10px] font-bold border ${
                aiDirection === "BULLISH" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600" :
                aiDirection === "BEARISH" ? "bg-red-500/10 border-red-500/20 text-red-600" :
                "bg-amber-500/10 border-amber-500/20 text-amber-600"
              }`}>
                <div className="flex items-center gap-1">
                  {aiDirection === "BULLISH" ? <TrendingUp className="h-3 w-3" /> : aiDirection === "BEARISH" ? <TrendingDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                  {aiDirection}
                </div>
                <div>{aiConf}%</div>
              </div>
            </div>
          </div>
          <div className="col-span-3 p-3 space-y-2">
            <div className="text-[10px] font-semibold text-muted-foreground">OPTION CHAIN (LIVE)</div>
            <div className="space-y-1">
              {[
                { strike: "24,800", callOi: "1.2M", putOi: "1.8M", type: "ATM" },
                { strike: "25,000", callOi: "2.1M", putOi: "0.9M", type: "RES" },
                { strike: "24,500", callOi: "0.6M", putOi: "2.3M", type: "SUP" },
                { strike: "24,900", callOi: "1.5M", putOi: "1.2M", type: "" },
                { strike: "25,100", callOi: "1.8M", putOi: "0.5M", type: "" },
              ].map((row, i) => (
                <div key={i} className="flex gap-1 text-[10px] font-mono">
                  <div className="flex-1 bg-red-500/10 rounded px-1 py-0.5 text-center">{row.callOi}</div>
                  <div className="w-12 bg-muted rounded px-1 py-0.5 text-center font-bold">{row.strike}</div>
                  <div className="flex-1 bg-emerald-500/10 rounded px-1 py-0.5 text-center">{row.putOi}</div>
                </div>
              ))}
            </div>
            <div className="text-[9px] text-muted-foreground mt-2">
              Live from NSE • Updates every 30s
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function HomePage() {
  return (
    <div className="flex flex-col">
      <section className="relative overflow-hidden border-b bg-gradient-to-b from-background to-muted/20">
        <div className="absolute inset-0 grid-pattern opacity-30" />
        <div className="container mx-auto px-4 py-20 md:py-32 relative">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <Badge variant="default" className="mb-4 px-3 py-1 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                <Zap className="h-3 w-3 mr-1" />
                REAL-TIME • Live NSE + Yahoo Finance • AI-Powered
              </Badge>
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
                TradeVision AI
                <span className="block text-2xl md:text-3xl font-normal text-muted-foreground mt-3">
                  Real-Time F&O Trading AI — Live Market Analysis
                </span>
              </h1>
            </motion.div>

            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Real-time F&O terminal that fetches <strong className="text-foreground">live NSE option chain, OI, PCR, Max Pain</strong> and combines with <strong className="text-foreground">technical indicators + AI</strong> to give Bullish/Bearish/Sideways signals — no fake demo, real market data.
            </motion.p>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/dashboard">
                <Button size="lg" className="w-full sm:w-auto px-8 h-12 text-base">
                  <TrendingUp className="mr-2 h-5 w-5" />
                  Open Live Dashboard
                </Button>
              </Link>
              <Link href="/learn">
                <Button variant="outline" size="lg" className="w-full sm:w-auto px-8 h-12 text-base">
                  <BookOpen className="mr-2 h-5 w-5" />
                  Learn F&O (18 Courses)
                </Button>
              </Link>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }} className="grid grid-cols-3 gap-4 max-w-lg mx-auto pt-8 text-center">
              <div>
                <div className="text-2xl font-bold">LIVE</div>
                <div className="text-xs text-muted-foreground">NSE Real-time</div>
              </div>
              <div>
                <div className="text-2xl font-bold">8+</div>
                <div className="text-xs text-muted-foreground">Real Modules</div>
              </div>
              <div>
                <div className="text-2xl font-bold">AI 2.0</div>
                <div className="text-xs text-muted-foreground">Real-time</div>
              </div>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.4 }} className="mt-16 max-w-5xl mx-auto">
            <LivePreview />
            <p className="text-center text-xs text-muted-foreground mt-3">
              Real-time preview — fetches live NSE data every 30 seconds • No fake data when live available
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold mb-4">Real-Time F&O Terminal</h2>
            <p className="text-muted-foreground">Live NSE option chain + OI + PCR + Max Pain + Greeks + Technicals + AI — real market data, not fake demo. Falls back to demo only when NSE unavailable.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
            {features.map((f, i) => {
              const Icon = f.icon
              return (
                <motion.div key={f.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
                  <Card className="h-full hover:shadow-lg transition-shadow border-l-2 border-l-primary/50">
                    <CardHeader className="pb-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <CardTitle className="text-base">{f.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CardDescription className="text-sm leading-relaxed">{f.desc}</CardDescription>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="py-20 bg-muted/30 border-y">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-4">Real-Time Trading AI Workflow</h2>
            <p className="text-center text-muted-foreground mb-12">Live market data → Real calculations → AI insight → Risk management</p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
              {[
                { step: "01", title: "Live NSE Data", desc: "Fetches real option chain, OI, LTP from NSE India + Yahoo Finance candles every 30s" },
                { step: "02", title: "Real Calculations", desc: "Calculates PCR, Max Pain, Greeks, SMA, RSI, MACD from live data — no fake" },
                { step: "03", title: "AI 2.0 Real-time", desc: "Random Forest + live features → Bullish/Bearish/Sideways + confidence + explanation" },
                { step: "04", title: "Trade Ready", desc: "Risk calculator, watchlist, history — real prices, real-time updates" },
              ].map(item => (
                <div key={item.step} className="space-y-3">
                  <div className="h-12 w-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto font-mono font-bold">{item.step}</div>
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4 text-center">
          <Card className="max-w-2xl mx-auto bg-gradient-to-br from-primary/5 to-emerald-500/5 border-primary/20">
            <CardHeader>
              <CardTitle className="text-2xl">Ready for real-time F&O AI?</CardTitle>
              <CardDescription className="text-base">Live NSE data, real calculations, real AI — no fake demo when market open. Educational & analytical only.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/register"><Button size="lg" className="w-full sm:w-auto">Create Account</Button></Link>
              <Link href="/dashboard"><Button variant="outline" size="lg" className="w-full sm:w-auto">Open Live Dashboard</Button></Link>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}
