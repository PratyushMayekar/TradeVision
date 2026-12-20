
"use client"

import { useCallback, useEffect, useRef, useState, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { formatNumber } from "@/lib/utils"
import { RefreshCw, Wifi, WifiOff } from "lucide-react"

type DataSource = "LIVE" | "DEMO" | "HISTORICAL"

interface OptionContract {
  symbol?: string
  strike?: number
  expiry?: string
  optionType?: "CE" | "PE"
  ltp?: number
  change?: number
  changePercent?: number
  oi?: number
  changeInOi?: number
  volume?: number
  iv?: number
  bidQty?: number
  bidPrice?: number
  askQty?: number
  askPrice?: number
  delta?: number
  gamma?: number
  theta?: number
  vega?: number
  rho?: number
}

interface OptionChainRow {
  strike: number
  isATM?: boolean
  call?: OptionContract | null
  put?: OptionContract | null
}

interface OptionChainResponse {
  spotPrice?: number
  expiry?: string
  expiries?: string[]
  rows?: OptionChainRow[]
  timestamp?: string
  source?: DataSource
}

type FilterType = "ALL" | "ITM" | "OTM"

function formatTimestamp(value?: string): string {
  if (!value) return "Not available"

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "Not available"
  }

  return date.toLocaleString("en-IN")
}

function formatExpiry(value: string): string {
  const date = new Date(`${value}T00:00:00`)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  })
}

function getDaysUntilExpiry(value: string): number {
  const expiryDate = new Date(`${value}T00:00:00`)
  const today = new Date()

  if (Number.isNaN(expiryDate.getTime())) return 0

  today.setHours(0, 0, 0, 0)

  return Math.max(
    0,
    Math.ceil(
      (expiryDate.getTime() - today.getTime()) / 86400000
    )
  )
}

function OptionChainContent() {
  const searchParams = useSearchParams()

  const initialSymbol = searchParams.get("symbol") || "NIFTY"

  const [symbol, setSymbol] = useState(initialSymbol)
  const [expiry, setExpiry] = useState("")
  const [chain, setChain] = useState<OptionChainResponse | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [filter, setFilter] = useState<FilterType>("ALL")
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const requestIdRef = useRef(0)

  const instruments = [
    "NIFTY",
    "BANKNIFTY",
    "FINNIFTY",
    "RELIANCE",
    "TCS",
    "INFY",
    "HDFCBANK",
    "ICICIBANK",
  ]

  const load = useCallback(async (showLoading = false) => {
    const requestId = ++requestIdRef.current

    if (showLoading) {
      setLoading(true)
    }

    try {
      const params = new URLSearchParams({
        symbol,
      })

      if (expiry) {
        params.set("expiry", expiry)
      }

      const response = await fetch(
        `/api/fno/option-chain?${params.toString()}`,
        {
          cache: "no-store",
        }
      )

      const data = await response.json() as OptionChainResponse & {
        error?: string
        message?: string
      }

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.error ||
          `Request failed with status ${response.status}`
        )
      }

      // Ignore an older response if a newer request has started.
      if (requestId !== requestIdRef.current) return

      setChain(data)
      setError(null)
      setLastUpdate(new Date())

      // Automatically select the first available expiry.
      if (!expiry && data.expiries?.length) {
        setExpiry(data.expiries[0])
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return

      console.error("Option chain loading error:", err)

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load option chain."
      )
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }, [symbol, expiry])

  // Load data when the instrument or expiry changes.
  useEffect(() => {
    void load(true)
  }, [load])

  // Automatically refresh the API response every 30 seconds.
  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(() => {
        void load(false)
      }, 30000)
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [autoRefresh, load])

  const rows = chain?.rows ?? []

  const filteredRows = rows.filter((row) => {
    if (filter === "ALL") return true

    const spot = chain?.spotPrice

    if (typeof spot !== "number") return true

    if (filter === "ITM") {
      return row.call && row.strike < spot
    }

    if (filter === "OTM") {
      return row.call && row.strike > spot
    }

    return true
  })

  const source = chain?.source ?? "UNKNOWN"
  const isLive = source === "LIVE"

  const sourceDescription =
    source === "LIVE"
      ? "Live NSE market data"
      : source === "HISTORICAL"
        ? "Historical market data"
        : source === "DEMO"
          ? "Demo / simulated market data"
          : "Data source unavailable"

  if (loading && !chain) {
    return (
      <div className="container mx-auto p-6">
        Loading option chain for {symbol}...
      </div>
    )
  }

  if (!chain && error) {
    return (
      <div className="container mx-auto p-6 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Unable to load Option Chain</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-destructive">{error}</p>
            <Button onClick={() => void load(true)}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-4 pb-20">

      {/* PAGE HEADER */}
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3 flex-wrap">
            Option Chain — {symbol}

            <Badge
              variant={isLive ? "default" : "demo"}
              className={
                isLive
                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                  : ""
              }
            >
              {isLive ? (
                <>
                  <Wifi className="h-3 w-3 mr-1" />
                  LIVE NSE
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3 mr-1" />
                  {source}
                </>
              )}
            </Badge>

            {loading && (
              <Badge variant="outline">
                Updating...
              </Badge>
            )}

            {lastUpdate && (
              <Badge variant="outline" className="text-[10px]">
                Fetched: {lastUpdate.toLocaleTimeString("en-IN")}
              </Badge>
            )}
          </h1>

          <p className="text-sm text-muted-foreground mt-2">
            Spot: {chain?.spotPrice ?? "N/A"} •
            Expiry: {chain?.expiry ?? expiry ?? "N/A"} •
            Source: {source} •
            {rows.length} strikes
          </p>

          <p className="text-xs text-muted-foreground mt-1">
            {sourceDescription}
          </p>

          <p className="text-xs text-muted-foreground mt-1">
            API timestamp: {formatTimestamp(chain?.timestamp)}
          </p>
        </div>

        {/* ACTIONS */}
        <div className="flex gap-2 flex-wrap items-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void load(true)}
            disabled={loading}
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Refresh
          </Button>

          <Button
            variant={autoRefresh ? "default" : "outline"}
            size="sm"
            onClick={() => setAutoRefresh((previous) => !previous)}
          >
            Auto-refresh: {autoRefresh ? "ON" : "OFF"}
          </Button>

          {instruments.map((instrument) => (
            <Button
              key={instrument}
              variant={symbol === instrument ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setExpiry("")
                setSymbol(instrument)
              }}
            >
              {instrument}
            </Button>
          ))}
        </div>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div
          role="alert"
          className="text-sm text-destructive bg-destructive/10 border border-destructive/20 p-3 rounded"
        >
          Latest refresh failed: {error}.
          Previously loaded data is still displayed.
        </div>
      )}

      {/* EXPIRY AND FILTERS */}
      <Card>
        <CardHeader className="flex flex-row justify-between items-center flex-wrap gap-3">
          <CardTitle>Available Expiries</CardTitle>

          <div className="flex gap-2 flex-wrap">
            <Button
              variant={filter === "ALL" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("ALL")}
            >
              All
            </Button>

            <Button
              variant={filter === "ITM" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("ITM")}
            >
              ITM Calls
            </Button>

            <Button
              variant={filter === "OTM" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("OTM")}
            >
              OTM Calls
            </Button>
          </div>
        </CardHeader>

        <CardContent className="flex gap-2 flex-wrap">
          {chain?.expiries?.length ? (
            chain.expiries.map((exp) => (
              <Button
                key={exp}
                variant={expiry === exp ? "default" : "outline"}
                size="sm"
                onClick={() => setExpiry(exp)}
              >
                {formatExpiry(exp)} ({getDaysUntilExpiry(exp)}d)
              </Button>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              No expiry dates available.
            </p>
          )}
        </CardContent>
      </Card>

      {/* OPTION CHAIN TABLE */}
      <Card className="border-l-2 border-l-primary/30">
        <CardContent className="p-0 overflow-auto">
          <div className="min-w-[1200px]">

            {/* TABLE HEADINGS */}
            <div className="grid grid-cols-[1fr_80px_1fr] bg-muted/50 p-2 text-xs font-semibold border-b sticky top-0">
              <div className="text-center text-emerald-600">
                CALLS — OI / Volume
              </div>

              <div className="text-center">
                STRIKE
                <div className="text-[10px] font-normal">
                  Spot: {chain?.spotPrice ?? "N/A"}
                </div>
              </div>

              <div className="text-center text-red-600">
                PUTS — OI / Volume
              </div>
            </div>

            {/* COLUMN HEADINGS */}
            <div className="grid grid-cols-[1fr_80px_1fr] bg-muted/30 p-1 text-[10px] font-mono border-b">
              <div className="grid grid-cols-7 gap-1 text-center">
                <div>OI</div>
                <div>CHG OI</div>
                <div>VOL</div>
                <div>IV</div>
                <div>LTP</div>
                <div>CHG</div>
                <div>DELTA</div>
              </div>

              <div className="text-center">—</div>

              <div className="grid grid-cols-7 gap-1 text-center">
                <div>DELTA</div>
                <div>CHG</div>
                <div>LTP</div>
                <div>IV</div>
                <div>VOL</div>
                <div>CHG OI</div>
                <div>OI</div>
              </div>
            </div>

            {/* TABLE ROWS */}
            {filteredRows.length > 0 ? (
              filteredRows.map((row) => (
                <div
                  key={row.strike}
                  className={`grid grid-cols-[1fr_80px_1fr] p-1 text-xs font-mono border-b hover:bg-muted/20 ${
                    row.isATM
                      ? "bg-primary/10 border-primary/20"
                      : ""
                  }`}
                >
                  {/* CALL DATA */}
                  <div className="grid grid-cols-7 gap-1 text-center">
                    <div
                      className={
                        (row.call?.changeInOi ?? 0) > 0
                          ? "text-emerald-600"
                          : "text-red-600"
                      }
                    >
                      {formatNumber(row.call?.oi || 0, 0)}
                    </div>

                    <div
                      className={
                        (row.call?.changeInOi ?? 0) > 0
                          ? "text-emerald-600"
                          : "text-red-600"
                      }
                    >
                      {formatNumber(row.call?.changeInOi || 0, 0)}
                    </div>

                    <div>
                      {formatNumber(row.call?.volume || 0, 0)}
                    </div>

                    <div>
                      {row.call?.iv?.toFixed(2) ?? "N/A"}
                    </div>

                    <div className="font-bold">
                      {row.call?.ltp?.toFixed(2) ?? "N/A"}
                    </div>

                    <div
                      className={
                        (row.call?.changePercent ?? 0) > 0
                          ? "text-emerald-600"
                          : "text-red-600"
                      }
                    >
                      {row.call?.changePercent?.toFixed(1) ?? "N/A"}%
                    </div>

                    <div>
                      {row.call?.delta?.toFixed(2) ?? "N/A"}
                    </div>
                  </div>

                  {/* STRIKE */}
                  <div className="text-center font-bold flex items-center justify-center gap-1">
                    {row.strike}

                    {row.isATM && (
                      <Badge
                        variant="outline"
                        className="text-[8px] h-4 bg-primary/10"
                      >
                        ATM
                      </Badge>
                    )}
                  </div>

                  {/* PUT DATA */}
                  <div className="grid grid-cols-7 gap-1 text-center">
                    <div>
                      {row.put?.delta?.toFixed(2) ?? "N/A"}
                    </div>

                    <div
                      className={
                        (row.put?.changePercent ?? 0) > 0
                          ? "text-emerald-600"
                          : "text-red-600"
                      }
                    >
                      {row.put?.changePercent?.toFixed(1) ?? "N/A"}%
                    </div>

                    <div className="font-bold">
                      {row.put?.ltp?.toFixed(2) ?? "N/A"}
                    </div>

                    <div>
                      {row.put?.iv?.toFixed(2) ?? "N/A"}
                    </div>

                    <div>
                      {formatNumber(row.put?.volume || 0, 0)}
                    </div>

                    <div
                      className={
                        (row.put?.changeInOi ?? 0) > 0
                          ? "text-emerald-600"
                          : "text-red-600"
                      }
                    >
                      {formatNumber(row.put?.changeInOi || 0, 0)}
                    </div>

                    <div
                      className={
                        (row.put?.changeInOi ?? 0) > 0
                          ? "text-emerald-600"
                          : "text-red-600"
                      }
                    >
                      {formatNumber(row.put?.oi || 0, 0)}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No option-chain rows available for this selection.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* DATA SOURCE DISCLAIMER */}
      <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded border">
        <p>
          <strong>Data source:</strong> {sourceDescription}.
          The page requests updates every 30 seconds when auto-refresh
          is enabled. Auto-refresh does not guarantee live exchange data.
          Always check the source label and API timestamp before interpreting
          the figures. ATM highlighting is based on the returned spot price.
          OI = Open Interest; CHG OI = Change in Open Interest.
          This platform is intended for educational and analytical purposes.
        </p>
      </div>
    </div>
  )
}

export default function OptionChainPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto p-6">
          Loading Option Chain...
        </div>
      }
    >
      <OptionChainContent />
    </Suspense>
  )
}