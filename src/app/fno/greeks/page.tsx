"use client"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function GreeksPage() {
  const [symbol, setSymbol] = useState("NIFTY")
  const [chain, setChain] = useState<any>(null)

  useEffect(() => {
    fetch(`/api/fno/option-chain?symbol=${symbol}`).then(r => r.json()).then(setChain)
  }, [symbol])

  const atmRow = chain?.rows?.find((r: any) => r.isATM) || chain?.rows?.[Math.floor((chain?.rows?.length || 0) / 2)]

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <div className="flex justify-between">
        <div>
          <h1 className="text-2xl font-bold">Option Greeks — {symbol}</h1>
          <p className="text-sm text-muted-foreground">Delta, Gamma, Theta, Vega, Rho • Spot {chain?.spotPrice} • ATM {atmRow?.strike}</p>
        </div>
        <div className="flex gap-2">
          {["NIFTY", "BANKNIFTY"].map(s => (
            <Button key={s} variant={symbol === s ? "default" : "outline"} size="sm" onClick={() => setSymbol(s)}>{s}</Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>ATM Greeks</CardTitle><CardDescription>Strike {atmRow?.strike}</CardDescription></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="font-semibold text-emerald-600">CALL {atmRow?.call?.symbol}</h4>
              <div className="space-y-1 text-sm font-mono">
                <div className="flex justify-between"><span>Delta</span><span>{atmRow?.call?.delta}</span></div>
                <div className="flex justify-between"><span>Gamma</span><span>{atmRow?.call?.gamma}</span></div>
                <div className="flex justify-between"><span>Theta</span><span className="text-red-600">{atmRow?.call?.theta}</span></div>
                <div className="flex justify-between"><span>Vega</span><span>{atmRow?.call?.vega}</span></div>
                <div className="flex justify-between"><span>Rho</span><span>{atmRow?.call?.rho}</span></div>
                <div className="flex justify-between"><span>IV</span><span>{(atmRow?.call?.iv * 100).toFixed(1)}%</span></div>
              </div>
            </div>
            <div className="space-y-3">
              <h4 className="font-semibold text-red-600">PUT {atmRow?.put?.symbol}</h4>
              <div className="space-y-1 text-sm font-mono">
                <div className="flex justify-between"><span>Delta</span><span>{atmRow?.put?.delta}</span></div>
                <div className="flex justify-between"><span>Gamma</span><span>{atmRow?.put?.gamma}</span></div>
                <div className="flex justify-between"><span>Theta</span><span className="text-red-600">{atmRow?.put?.theta}</span></div>
                <div className="flex justify-between"><span>Vega</span><span>{atmRow?.put?.vega}</span></div>
                <div className="flex justify-between"><span>Rho</span><span>{atmRow?.put?.rho}</span></div>
                <div className="flex justify-between"><span>IV</span><span>{(atmRow?.put?.iv * 100).toFixed(1)}%</span></div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Greeks Explained</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-3 text-muted-foreground">
            <div><strong className="text-foreground">Delta:</strong> Rate of change of option price vs underlying. Call 0-1, Put -1 to 0. ATM ~0.5.</div>
            <div><strong className="text-foreground">Gamma:</strong> Rate of change of Delta. Highest at ATM, indicates Delta sensitivity.</div>
            <div><strong className="text-foreground">Theta:</strong> Time decay per day. Negative for long options — you lose value as expiry approaches.</div>
            <div><strong className="text-foreground">Vega:</strong> Sensitivity to IV. Higher Vega = more affected by volatility changes.</div>
            <div><strong className="text-foreground">Rho:</strong> Sensitivity to interest rates. Less critical for short-dated options.</div>
            <div><strong className="text-foreground">IV:</strong> Implied Volatility — market's expectation of future volatility.</div>
            <div className="p-2 bg-muted rounded text-xs">Greeks from provider when available, else Black-Scholes model (see src/lib/calculations/greeks.ts). Educational only.</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Full Chain Greeks</CardTitle></CardHeader>
        <CardContent className="overflow-auto">
          <div className="min-w-[800px] grid grid-cols-11 gap-2 text-xs font-mono">
            <div className="font-bold">Strike</div><div>Call Δ</div><div>Call Γ</div><div>Call Θ</div><div>Call Vega</div><div>IV</div><div>Put Δ</div><div>Put Γ</div><div>Put Θ</div><div>Put Vega</div><div>Moneyness</div>
            {chain?.rows?.map((r: any) => (
              <div key={r.strike} className={`contents ${r.isATM ? "bg-primary/10" : ""}`}>
                <div className="font-bold">{r.strike} {r.isATM ? "ATM" : ""}</div>
                <div>{r.call?.delta?.toFixed(2)}</div><div>{r.call?.gamma?.toFixed(4)}</div><div className="text-red-600">{r.call?.theta}</div><div>{r.call?.vega}</div>
                <div>{(r.call?.iv * 100).toFixed(1)}%</div>
                <div>{r.put?.delta?.toFixed(2)}</div><div>{r.put?.gamma?.toFixed(4)}</div><div className="text-red-600">{r.put?.theta}</div><div>{r.put?.vega}</div>
                <div>{r.strike < chain.spotPrice ? "ITM Call" : r.strike > chain.spotPrice ? "OTM Call" : "ATM"}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
