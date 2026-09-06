"use client"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { Star, Trash2, TrendingUp } from "lucide-react"

export default function WatchlistPage() {
  const [watchlist, setWatchlist] = useState<any[]>([])
  const [symbol, setSymbol] = useState("")
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/watchlist")
      const data = await res.json()
      setWatchlist(data.watchlist || [])
    } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const add = async () => {
    if (!symbol) return
    await fetch("/api/watchlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ symbol }) })
    setSymbol("")
    load()
  }

  const remove = async (sym: string) => {
    await fetch(`/api/watchlist?symbol=${sym}`, { method: "DELETE" })
    load()
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold flex items-center gap-2"><Star className="h-6 w-6" /> Watchlist</h1>
        <Badge variant="demo">Persisted to MongoDB when configured</Badge>
      </div>

      <Card>
        <CardHeader><CardTitle>Add Instrument</CardTitle></CardHeader>
        <CardContent className="flex gap-2">
          <Input placeholder="NIFTY, BANKNIFTY, RELIANCE..." value={symbol} onChange={e => setSymbol(e.target.value.toUpperCase())} />
          <Button onClick={add}>Add</Button>
        </CardContent>
      </Card>

      {loading ? <div>Loading...</div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {watchlist.map((item: any) => (
            <Card key={item.symbol} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row justify-between items-center">
                <CardTitle className="text-base">{item.symbol}</CardTitle>
                <Button variant="ghost" size="icon" onClick={() => remove(item.symbol)}><Trash2 className="h-4 w-4" /></Button>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="text-xs text-muted-foreground">Added: {new Date(item.addedAt).toLocaleDateString()}</div>
                <div className="flex gap-2">
                  <Link href={`/fno/option-chain?symbol=${item.symbol}`}><Button size="sm" variant="outline"><TrendingUp className="h-3 w-3 mr-1" />Analyze</Button></Link>
                  <Link href={`/dashboard?symbol=${item.symbol}`}><Button size="sm" variant="outline">Dashboard</Button></Link>
                </div>
              </CardContent>
            </Card>
          ))}
          {watchlist.length === 0 && <Card><CardContent className="p-6 text-center text-muted-foreground">No instruments in watchlist. Add NIFTY, BANKNIFTY, etc.</CardContent></Card>}
        </div>
      )}
    </div>
  )
}
