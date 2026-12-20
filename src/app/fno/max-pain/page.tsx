"use client"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts"

export default function MaxPainPage() {
  const [symbol, setSymbol] = useState("NIFTY")
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    fetch(`/api/fno/max-pain?symbol=${symbol}`).then(r => r.json()).then(setData)
  }, [symbol])

  if (!data) return <div className="container mx-auto p-6">Loading Max Pain...</div>

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <div className="flex justify-between">
        <div>
          <h1 className="text-2xl font-bold">Max Pain — {symbol}</h1>
          <p className="text-sm text-muted-foreground">Theoretical strike where option writers lose least • {data.expiry}</p>
        </div>
        <div className="flex gap-2">
          {["NIFTY", "BANKNIFTY"].map(s => (
            <Button key={s} variant={symbol === s ? "default" : "outline"} size="sm" onClick={() => setSymbol(s)}>{s}</Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-1">
          <CardHeader><CardTitle>Max Pain Strike</CardTitle><CardDescription>Calculated from OI</CardDescription></CardHeader>
          <CardContent>
            <div className="text-4xl font-bold font-mono">{data.maxPainStrike}</div>
            <div className="text-sm text-muted-foreground mt-2">Spot: {data.spotPrice}</div>
            <div className="text-xs mt-1">{((data.maxPainStrike - data.spotPrice) / data.spotPrice * 100).toFixed(2)}% from spot</div>
            <p className="text-xs text-muted-foreground mt-4 leading-relaxed">{data.explanation}</p>
            <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded text-xs">
              Max Pain is theoretical framework, not guaranteed price magnet. Use as contextual reference only.
            </div>
          </CardContent>
        </Card>
        <Card className="md:col-span-2">
          <CardHeader><CardTitle>Total Pain by Strike</CardTitle><CardDescription>Lower pain = Max Pain</CardDescription></CardHeader>
          <CardContent className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.totalPainByStrike.slice(5, -5)}>
                <XAxis dataKey="strike" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => (v / 1e9).toFixed(1) + "B"} />
                <Tooltip formatter={(v: any) => [(v / 1e9).toFixed(2) + "B", "Total Pain"]} />
                <Bar dataKey="totalPain" fill="#3b82f6" />
                <ReferenceLine x={data.maxPainStrike} stroke="#10b981" strokeWidth={2} label="Max Pain" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Methodology</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>Max Pain = Strike with minimum total loss for option writers at expiry.</p>
          <p>For each expiry price, calculate:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Call Pain = Σ (Expiry - Strike) * Call OI for ITM calls</li>
            <li>Put Pain = Σ (Strike - Expiry) * Put OI for ITM puts</li>
            <li>Total Pain = Call Pain + Put Pain</li>
          </ul>
          <p>Strike with lowest Total Pain = Max Pain.</p>
          <p className="font-mono text-xs bg-muted p-2 rounded">Test: Verified with known datasets — see docs/fno-methodology.md</p>
        </CardContent>
      </Card>
    </div>
  )
}
