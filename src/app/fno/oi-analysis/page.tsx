"use client"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts"

export default function OIAnalysisPage() {
  const [symbol, setSymbol] = useState("NIFTY")
  const [chain, setChain] = useState<any>(null)

  useEffect(() => {
    fetch(`/api/fno/option-chain?symbol=${symbol}`).then(r => r.json()).then(setChain)
  }, [symbol])

  if (!chain) return <div className="container mx-auto p-6">Loading OI Analysis...</div>

  const oiData = chain.rows.map((r: any) => ({
    strike: r.strike,
    callOi: r.call?.oi || 0,
    putOi: r.put?.oi || 0,
    callChgOi: r.call?.changeInOi || 0,
    putChgOi: r.put?.changeInOi || 0,
  }))

  const topCallOi = [...chain.rows].sort((a: any, b: any) => (b.call?.oi || 0) - (a.call?.oi || 0)).slice(0, 5)
  const topPutOi = [...chain.rows].sort((a: any, b: any) => (b.put?.oi || 0) - (a.put?.oi || 0)).slice(0, 5)

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <div className="flex justify-between">
        <h1 className="text-2xl font-bold">OI Analysis — {symbol}</h1>
        <div className="flex gap-2">
          {["NIFTY", "BANKNIFTY", "RELIANCE"].map(s => (
            <Button key={s} variant={symbol === s ? "default" : "outline"} size="sm" onClick={() => setSymbol(s)}>{s}</Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Top Call OI (Resistance)</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {topCallOi.map((r: any) => (
              <div key={r.strike} className="flex justify-between text-sm font-mono p-2 rounded bg-red-500/5 border border-red-500/10">
                <span>{r.strike} {r.isATM ? "ATM" : ""}</span>
                <span>{(r.call.oi / 1e6).toFixed(2)}M ({r.call.changeInOi > 0 ? "+" : ""}{(r.call.changeInOi / 1e3).toFixed(0)}K)</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Top Put OI (Support)</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {topPutOi.map((r: any) => (
              <div key={r.strike} className="flex justify-between text-sm font-mono p-2 rounded bg-emerald-500/5 border border-emerald-500/10">
                <span>{r.strike} {r.isATM ? "ATM" : ""}</span>
                <span>{(r.put.oi / 1e6).toFixed(2)}M ({r.put.changeInOi > 0 ? "+" : ""}{(r.put.changeInOi / 1e3).toFixed(0)}K)</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>OI Distribution by Strike</CardTitle></CardHeader>
        <CardContent className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={oiData}>
              <XAxis dataKey="strike" tick={{ fontSize: 10 }} />
              <YAxis tickFormatter={(v) => (v / 1e6).toFixed(1) + "M"} />
              <Tooltip formatter={(v: any) => [(v / 1e6).toFixed(2) + "M", "OI"]} />
              <Legend />
              <Bar dataKey="callOi" name="Call OI" fill="#ef4444" />
              <Bar dataKey="putOi" name="Put OI" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Change in OI</CardTitle></CardHeader>
        <CardContent className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={oiData}>
              <XAxis dataKey="strike" tick={{ fontSize: 10 }} />
              <YAxis tickFormatter={(v) => (v / 1e3).toFixed(0) + "K"} />
              <Tooltip />
              <Legend />
              <Bar dataKey="callChgOi" name="Call Chg OI" fill="#f87171" />
              <Bar dataKey="putChgOi" name="Put Chg OI" fill="#34d399" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>OI Buildup Interpretation</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="font-semibold text-foreground">Long Buildup</h4>
            <p>Price ↑ + OI ↑ = New longs added, bullish</p>
            <h4 className="font-semibold text-foreground mt-3">Short Buildup</h4>
            <p>Price ↓ + OI ↑ = New shorts added, bearish</p>
          </div>
          <div>
            <h4 className="font-semibold text-foreground">Short Covering</h4>
            <p>Price ↑ + OI ↓ = Shorts covering, bullish</p>
            <h4 className="font-semibold text-foreground mt-3">Long Unwinding</h4>
            <p>Price ↓ + OI ↓ = Longs exiting, bearish</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
