"use client"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Brain } from "lucide-react"

export default function AnalysisPage() {
  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <h1 className="text-2xl font-bold">Analysis</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link href="/analysis/technical">
          <Card className="hover:shadow-lg"><CardHeader><CardTitle className="flex gap-2"><LineChart className="h-5 w-5" /> Technical Analysis</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">SMA, EMA, RSI, MACD, Bollinger, Support/Resistance</CardContent></Card>
        </Link>
        <Link href="/analysis/ai">
          <Card className="hover:shadow-lg"><CardHeader><CardTitle className="flex gap-2"><Brain className="h-5 w-5" /> AI Market Insight</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Bullish/Bearish/Sideways with confidence & explainability</CardContent></Card>
        </Link>
      </div>
    </div>
  )
}
