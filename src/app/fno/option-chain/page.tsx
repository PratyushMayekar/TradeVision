"use client"
import { useEffect, useState, Suspense, useRef } from "react"
import { useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { formatNumber } from "@/lib/utils"
import { RefreshCw, Wifi, WifiOff } from "lucide-react"

function OptionChainContent() {
  const searchParams = useSearchParams()
  const initialSymbol = searchParams.get("symbol") || "NIFTY"
  const [symbol, setSymbol] = useState(initialSymbol)
  const [expiry, setExpiry] = useState("")
  const [chain, setChain] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<"ALL" | "ITM" | "OTM">("ALL")
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const instruments = ["NIFTY", "BANKNIFTY", "FINNIFTY", "RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK"]

  const load = async (showLoading = false) => {
    if (showLoading) setLoading(true)
    try {
      const url = expiry ? `/api/fno/option-chain?symbol=${symbol}&expiry=${expiry}` : `/api/fno/option-chain?symbol=${symbol}`
      const res = await fetch(url)
      const data = await res.json()
      setChain(data)
      if (!expiry && data.expiries?.[0]) setExpiry(data.expiries[0])
      setLastUpdate(new Date())
    } catch (e) {
      console.error(e)
    } finally {
      if (showLoading) setLoading(false)
    }
  }

  useEffect(() => {
    load(true)
  }, [symbol, expiry])

  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(() => load(false), 30000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [symbol, expiry, autoRefresh])

  const filteredRows = chain?.rows?.filter((row: any) => {
    if (filter === "ALL") return true
    const spot = chain.spotPrice
    if (filter === "ITM") return row.call && row.call.strike < spot
    if (filter === "OTM") return row.call && row.call.strike > spot
    return true
  }) || []

  if (loading) return <div className="container mx-auto p-6">Loading live option chain from NSE...</div>

  const isLive = chain?.source === "LIVE"

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-4 pb-20">
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            Option Chain — {symbol} — Live
            <Badge variant={isLive ? "default" : "demo"} className={isLive ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : ""}>
              {isLive ? <><Wifi className="h-3 w-3 mr-1" />LIVE NSE</> : <><WifiOff className="h-3 w-3 mr-1" />DEMO</>}
            </Badge>
            {lastUpdate && <Badge variant="outline" className="text-[10px]">{lastUpdate.toLocaleTimeString()} • Auto 30s</Badge>}
          </h1>
          <p className="text-sm text-muted-foreground">
            Spot: {chain?.spotPrice} • Expiry: {chain?.expiry} • {chain?.source} • {chain?.rows?.length} strikes • 
            {isLive ? " Real NSE data" : " Demo fallback when NSE unavailable"} • Last: {lastUpdate?.toLocaleTimeString()}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <Button variant="outline" size="sm" onClick={() => load(false)}><RefreshCw className="h-3 w-3 mr-1" />Refresh</Button>
          <Button variant={autoRefresh ? "default" : "outline"} size="sm" onClick={() => setAutoRefresh(!autoRefresh)}>{autoRefresh ? "Live ON" : "Live OFF"}</Button>
          {instruments.map(s => (
            <Button key={s} variant={symbol === s ? "default" : "outline"} size="sm" onClick={() => setSymbol(s)}>{s}</Button>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row justify-between items-center">
          <CardTitle className="flex items-center gap-2">Expiries — Live from NSE {isLive && <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" />}</CardTitle>
          <div className="flex gap-2">
            <Button variant={filter === "ALL" ? "default" : "outline"} size="sm" onClick={() => setFilter("ALL")}>All</Button>
            <Button variant={filter === "ITM" ? "default" : "outline"} size="sm" onClick={() => setFilter("ITM")}>ITM Calls</Button>
            <Button variant={filter === "OTM" ? "default" : "outline"} size="sm" onClick={() => setFilter("OTM")}>OTM Calls</Button>
          </div>
        </CardHeader>
        <CardContent className="flex gap-2 flex-wrap">
          {chain?.expiries?.map((exp: string) => (
            <Button key={exp} variant={expiry === exp ? "default" : "outline"} size="sm" onClick={() => setExpiry(exp)}>
              {new Date(exp).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} ({Math.ceil((new Date(exp).getTime() - Date.now()) / 86400000)}d)
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card className="border-l-2 border-l-primary/30">
        <CardContent className="p-0 overflow-auto">
          <div className="min-w-[1200px]">
            <div className="grid grid-cols-[1fr_80px_1fr] bg-muted/50 p-2 text-xs font-semibold border-b sticky top-0">
              <div className="text-center text-emerald-600">CALLS — Live OI/Volume</div>
              <div className="text-center">STRIKE — Live Spot {chain?.spotPrice}</div>
              <div className="text-center text-red-600">PUTS — Live OI/Volume</div>
            </div>
            <div className="grid grid-cols-[1fr_80px_1fr] bg-muted/30 p-1 text-[10px] font-mono border-b">
              <div className="grid grid-cols-7 gap-1 text-center">
                <div>OI</div><div>CHG OI</div><div>VOL</div><div>IV</div><div>LTP</div><div>CHG</div><div>DELTA</div>
              </div>
              <div className="text-center">—</div>
              <div className="grid grid-cols-7 gap-1 text-center">
                <div>DELTA</div><div>CHG</div><div>LTP</div><div>IV</div><div>VOL</div><div>CHG OI</div><div>OI</div>
              </div>
            </div>
            {filteredRows.map((row: any) => (
              <div key={row.strike} className={`grid grid-cols-[1fr_80px_1fr] p-1 text-xs font-mono border-b hover:bg-muted/20 ${row.isATM ? "bg-primary/10 border-primary/20" : ""}`}>
                <div className="grid grid-cols-7 gap-1 text-center">
                  <div className={row.call?.changeInOi > 0 ? "text-emerald-600" : "text-red-600"}>{formatNumber(row.call?.oi || 0, 0)}</div>
                  <div className={row.call?.changeInOi > 0 ? "text-emerald-600" : "text-red-600"}>{formatNumber(row.call?.changeInOi || 0, 0)}</div>
                  <div>{formatNumber(row.call?.volume || 0, 0)}</div>
                  <div>{row.call?.iv?.toFixed(2)}</div>
                  <div className="font-bold">{row.call?.ltp?.toFixed(2)}</div>
                  <div className={row.call?.changePercent > 0 ? "text-emerald-600" : "text-red-600"}>{row.call?.changePercent?.toFixed(1)}%</div>
                  <div>{row.call?.delta?.toFixed(2)}</div>
                </div>
                <div className="text-center font-bold flex items-center justify-center gap-1">
                  {row.strike}
                  {row.isATM && <Badge variant="outline" className="text-[8px] h-4 bg-primary/10">ATM</Badge>}
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                  <div>{row.put?.delta?.toFixed(2)}</div>
                  <div className={row.put?.changePercent > 0 ? "text-emerald-600" : "text-red-600"}>{row.put?.changePercent?.toFixed(1)}%</div>
                  <div className="font-bold">{row.put?.ltp?.toFixed(2)}</div>
                  <div>{row.put?.iv?.toFixed(2)}</div>
                  <div>{formatNumber(row.put?.volume || 0, 0)}</div>
                  <div className={row.put?.changeInOi > 0 ? "text-emerald-600" : "text-red-600"}>{formatNumber(row.put?.changeInOi || 0, 0)}</div>
                  <div className={row.put?.changeInOi > 0 ? "text-emerald-600" : "text-red-600"}>{formatNumber(row.put?.oi || 0, 0)}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded border">
        <p><strong>Real-time:</strong> Fetches live from NSE India (https://www.nseindia.com/api/option-chain-indices) with cookie handling. Updates every 30s. Falls back to demo only when NSE unavailable or market closed. ATM highlighting based on live spot {chain?.spotPrice}. OI = Open Interest, CHG OI = Change in OI. Source: {chain?.source}</p>
      </div>
    </div>
  )
}

export default function OptionChainPage() {
  return (
    <Suspense fallback={<div className="container mx-auto p-6">Loading live NSE option chain...</div>}>
      <OptionChainContent />
    </Suspense>
  )
}
