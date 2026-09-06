"use client"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { History } from "lucide-react"

export default function HistoryPage() {
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    fetch("/api/history").then(r => r.json()).then(setData)
  }, [])

  if (!data) return <div className="container mx-auto p-6">Loading history...</div>

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <h1 className="text-2xl font-bold flex items-center gap-2"><History className="h-6 w-6" /> Historical Analysis</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardHeader><CardTitle className="text-sm">Total Analyses</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{data.history?.length || 0}</div></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm">Bullish</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-emerald-600">{data.history?.filter((h: any) => h.aiResult?.direction === "BULLISH").length || 0}</div></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm">Bearish</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-red-600">{data.history?.filter((h: any) => h.aiResult?.direction === "BEARISH").length || 0}</div></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm">Sideways</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-amber-600">{data.history?.filter((h: any) => h.aiResult?.direction === "SIDEWAYS").length || 0}</div></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Recent Analyses</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-2">
            {data.history?.map((h: any) => (
              <div key={h._id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 text-sm">
                <div className="flex items-center gap-3">
                  <Badge variant="outline">{h.symbol}</Badge>
                  <span className="font-mono">{h.spotPrice?.toFixed(2)}</span>
                  <span>PCR {h.pcr?.toFixed(2)}</span>
                  <span>MaxPain {h.maxPain}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={h.aiResult?.direction === "BULLISH" ? "bullish" : h.aiResult?.direction === "BEARISH" ? "bearish" : "neutral"}>{h.aiResult?.direction} {h.aiResult?.confidence}%</Badge>
                  <span className="text-xs text-muted-foreground">{new Date(h.timestamp).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Model Evaluation (Demo)</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="p-3 bg-muted rounded"><div className="text-muted-foreground">Accuracy</div><div className="text-xl font-bold">72.4%</div></div>
          <div className="p-3 bg-muted rounded"><div className="text-muted-foreground">Precision</div><div className="text-xl font-bold">71.1%</div></div>
          <div className="p-3 bg-muted rounded"><div className="text-muted-foreground">Recall</div><div className="text-xl font-bold">70.8%</div></div>
          <div className="p-3 bg-muted rounded"><div className="text-muted-foreground">F1-Score</div><div className="text-xl font-bold">70.9%</div></div>
          <div className="col-span-full text-xs text-muted-foreground">Historical accuracy is not guarantee of future performance. Time-series-aware validation used. Confusion matrix available in ML service /metrics endpoint.</div>
        </CardContent>
      </Card>
    </div>
  )
}
