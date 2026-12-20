"use client"
import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { calculateRisk, calculatePositionSize } from "@/lib/calculations/risk"

export default function RiskPage() {
  const [entry, setEntry] = useState(24850)
  const [target, setTarget] = useState(25000)
  const [stop, setStop] = useState(24700)
  const [qty, setQty] = useState(1)
  const [lotSize, setLotSize] = useState(75)
  const [capital, setCapital] = useState(100000)
  const [riskPct, setRiskPct] = useState(1)

  const risk = calculateRisk({ entryPrice: entry, targetPrice: target, stopLoss: stop, quantity: qty, lotSize })
  const posSize = calculatePositionSize({ capital, riskPercent: riskPct, entryPrice: entry, stopLoss: stop, lotSize })

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <div>
        <h1 className="text-2xl font-bold">Risk Analysis — Educational Calculator</h1>
        <p className="text-sm text-muted-foreground">Not financial advice. F&O involves substantial risk.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>P&L Calculator</CardTitle><CardDescription>Entry, Target, Stop Loss, Quantity</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Entry Price</Label><Input type="number" value={entry} onChange={e => setEntry(Number(e.target.value))} /></div>
              <div><Label>Target Price</Label><Input type="number" value={target} onChange={e => setTarget(Number(e.target.value))} /></div>
              <div><Label>Stop Loss</Label><Input type="number" value={stop} onChange={e => setStop(Number(e.target.value))} /></div>
              <div><Label>Lots</Label><Input type="number" value={qty} onChange={e => setQty(Number(e.target.value))} /></div>
              <div><Label>Lot Size</Label><Input type="number" value={lotSize} onChange={e => setLotSize(Number(e.target.value))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20"><div className="text-xs text-muted-foreground">Potential Profit</div><div className="text-xl font-bold font-mono text-emerald-600">₹{risk.potentialProfit.toLocaleString("en-IN")}</div></div>
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20"><div className="text-xs text-muted-foreground">Potential Loss</div><div className="text-xl font-bold font-mono text-red-600">₹{risk.potentialLoss.toLocaleString("en-IN")}</div></div>
              <div className="p-3 rounded-lg bg-muted"><div className="text-xs text-muted-foreground">Risk/Reward</div><div className="text-xl font-bold font-mono">{risk.riskReward}</div></div>
              <div className="p-3 rounded-lg bg-muted"><div className="text-xs text-muted-foreground">Max Loss</div><div className="text-xl font-bold font-mono">₹{risk.maxLoss.toLocaleString("en-IN")}</div></div>
            </div>
            <div className="text-xs text-muted-foreground">Total Qty: {qty * lotSize} • Direction: {target > entry ? "Long" : "Short"}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Position Sizing</CardTitle><CardDescription>Based on capital & risk %</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Capital (₹)</Label><Input type="number" value={capital} onChange={e => setCapital(Number(e.target.value))} /></div>
              <div><Label>Risk %</Label><Input type="number" value={riskPct} onChange={e => setRiskPct(Number(e.target.value))} /></div>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4">
              <div className="p-3 rounded-lg bg-muted"><div className="text-xs text-muted-foreground">Risk Amount</div><div className="font-bold font-mono">₹{posSize.riskAmount.toLocaleString()}</div></div>
              <div className="p-3 rounded-lg bg-muted"><div className="text-xs text-muted-foreground">Qty</div><div className="font-bold font-mono">{posSize.quantity}</div></div>
              <div className="p-3 rounded-lg bg-muted"><div className="text-xs text-muted-foreground">Lots</div><div className="font-bold font-mono">{posSize.lots}</div></div>
            </div>
            <div className="text-xs text-muted-foreground p-3 bg-amber-500/10 border border-amber-500/20 rounded">
              Educational calculator — not financial advice. Never risk more than you can afford to lose. F&O is high risk, high leverage.
            </div>
            <div className="space-y-2 text-xs">
              <h4 className="font-semibold">Risk Management Rules (Educational):</h4>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>Risk 1-2% of capital per trade</li>
                <li>Always use stop loss</li>
                <li>Risk/Reward at least 1:1.5 preferred</li>
                <li>Position size based on stop, not target</li>
                <li>Avoid overtrading & revenge trading</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
