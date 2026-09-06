"use client"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts"

export default function PCRPage() {
  const [symbol, setSymbol] = useState("NIFTY")
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const res = await fetch(`/api/fno/pcr?symbol=${symbol}`)
      const json = await res.json()
      setData(json)
      setLoading(false)
    }
    load()
  }, [symbol])

  if (loading) return <div className="container mx-auto p-6">Loading PCR...</div>

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">PCR Analysis — {symbol}</h1>
          <p className="text-sm text-muted-foreground">Put-Call Ratio = Put OI / Call OI • {data?.timestamp}</p>
        </div>
        <div className="flex gap-2">
          {["NIFTY", "BANKNIFTY", "RELIANCE"].map(s => (
            <Button key={s} variant={symbol === s ? "default" : "outline"} size="sm" onClick={() => setSymbol(s)}>{s}</Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-sm">Current PCR</CardTitle></CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono">{data?.pcr?.toFixed(3)}</div>
            <Badge className="mt-2" variant={data?.pcr > 1 ? "bullish" : data?.pcr < 0.9 ? "bearish" : "neutral"}>{data?.interpretation?.sentiment}</Badge>
            <p className="text-xs text-muted-foreground mt-2">{data?.interpretation?.description}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Call OI vs Put OI</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-sm"><span>Call OI</span><span className="font-mono">{(data?.callOi / 1e6).toFixed(2)}M</span></div>
            <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
              <div className="h-full bg-red-500" style={{ width: `${data?.callOi / (data?.callOi + data?.putOi) * 100}%` }} />
            </div>
            <div className="flex justify-between text-sm"><span>Put OI</span><span className="font-mono">{(data?.putOi / 1e6).toFixed(2)}M</span></div>
            <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500" style={{ width: `${data?.putOi / (data?.callOi + data?.putOi) * 100}%` }} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Interpretation</CardTitle></CardHeader>
          <CardContent className="text-xs space-y-2 text-muted-foreground">
            <p>PCR &lt; 0.7: Oversold / Bearish Exhaustion (contrarian bullish)</p>
            <p>PCR 0.7-0.9: Mildly Bearish</p>
            <p>PCR 0.9-1.1: Neutral</p>
            <p>PCR 1.1-1.4: Mildly Bullish</p>
            <p>PCR &gt; 1.4: Overbought / Bullish Exhaustion (contrarian bearish)</p>
            <p className="font-semibold text-foreground mt-2">Do not use PCR alone for trading decisions.</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>PCR History (20 days)</CardTitle>
          <CardDescription>Demo data — deterministic for testing</CardDescription>
        </CardHeader>
        <CardContent className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data?.history}>
              <XAxis dataKey="timestamp" tick={{ fontSize: 10 }} />
              <YAxis domain={[0.5, 1.6]} />
              <Tooltip />
              <ReferenceLine y={1} stroke="#888" strokeDasharray="3 3" />
              <Line type="monotone" dataKey="pcr" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
