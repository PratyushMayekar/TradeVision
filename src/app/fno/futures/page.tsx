"use client"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { formatNumber } from "@/lib/utils"

export default function FuturesPage() {
  const [symbol, setSymbol] = useState("NIFTY")
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    fetch(`/api/fno/futures?symbol=${symbol}`).then(r => r.json()).then(setData)
  }, [symbol])

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <div className="flex justify-between">
        <h1 className="text-2xl font-bold">Futures — {symbol}</h1>
        <div className="flex gap-2">
          {["NIFTY", "BANKNIFTY", "RELIANCE"].map(s => (
            <Button key={s} variant={symbol === s ? "default" : "outline"} size="sm" onClick={() => setSymbol(s)}>{s}</Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {data?.futures?.map((f: any) => (
          <Card key={f.expiry}>
            <CardHeader>
              <CardTitle className="text-base">{f.symbol} {new Date(f.expiry).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</CardTitle>
              <div className="text-xs text-muted-foreground">Expiry: {f.expiry} • {Math.ceil((new Date(f.expiry).getTime() - Date.now()) / 86400000)} days</div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between"><span className="text-sm">LTP</span><span className="font-mono font-bold">{formatNumber(f.ltp, 2)}</span></div>
              <div className="flex justify-between"><span className="text-sm">Premium</span><span className={`font-mono ${f.premium >= 0 ? "text-emerald-600" : "text-red-600"}`}>{f.premium > 0 ? "+" : ""}{f.premium.toFixed(2)} ({f.basis}%)</span></div>
              <div className="flex justify-between"><span className="text-sm">OI</span><span className="font-mono">{(f.oi / 1e6).toFixed(2)}M</span></div>
              <div className="flex justify-between"><span className="text-sm">Chg OI</span><span className={`font-mono ${f.changeInOi >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatNumber(f.changeInOi, 0)}</span></div>
              <div className="flex justify-between"><span className="text-sm">Volume</span><span className="font-mono">{formatNumber(f.volume, 0)}</span></div>
              <div className="text-[11px] text-muted-foreground mt-2">Basis = (Futures - Spot)/Spot * 100. Positive = Contango, Negative = Backwardation.</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
