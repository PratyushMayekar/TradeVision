
"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

import {
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
  BarChart3,
  Target,
  Brain,
  Layers,
  RefreshCw,
  Wifi,
  WifiOff,
} from "lucide-react"

import { formatNumber, formatPercent } from "@/lib/utils"

interface OverviewQuote {
  symbol: string
  ltp: number
  change: number
  changePercent: number
  volume: number
  timestamp: string
  source: string
}

interface Overview {
  indices: OverviewQuote[]
  marketStatus: string
  source: string
  timestamp: string
}

interface OptionRow {
  strike: number
  isATM?: boolean
  call?: {
    oi?: number
    changeInOi?: number
    ltp?: number
  } | null
  put?: {
    oi?: number
    changeInOi?: number
    ltp?: number
  } | null
}

interface OptionChain {
  rows?: OptionRow[]
  spotPrice?: number
  expiry?: string
  timestamp?: string
  source?: string
}

interface DashboardData {
  pcr?: {
    pcr?: number
    callOi?: number
    putOi?: number
    source?: string
    interpretation?: {
      sentiment?: string
    }
  }
  maxPain?: {
    maxPainStrike?: number
    spotPrice?: number
  }
  ai?: {
    source?: string
    dataSource?: string
    timestamp?: string
    ai?: {
      modelVersion?: string
      horizon?: string
      direction?: string
      confidence?: number
      probability?: {
        bullish?: number
        bearish?: number
        sideways?: number
      }
      features?: Array<{
        name: string
        value: unknown
      }>
      explanation?: string
    }
  }
  technical?: {
    indicators?: {
      rsi?: number
      trend?: string
    }
  }
}

function displayTime(value?: string): string {
  if (!value) return "—"

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return "—"

  return date.toLocaleTimeString("en-IN")
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<Overview | null>(null)
  const [selected, setSelected] = useState("NIFTY")

  const [chain, setChain] = useState<OptionChain | null>(null)
const [pcr, setPcr] = useState<DashboardData["pcr"] | null>(null)
const [maxPain, setMaxPain] = useState<DashboardData["maxPain"] | null>(null)
const [ai, setAi] = useState<DashboardData["ai"] | null>(null)
const [technical, setTechnical] = useState<DashboardData["technical"] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)

  const requestIdRef = useRef(0)

  const instruments = [
    "NIFTY",
    "BANKNIFTY",
    "FINNIFTY",
    "RELIANCE",
    "TCS",
    "INFY",
  ]

  const loadData = useCallback(async (showLoading = false) => {
    const requestId = ++requestIdRef.current

    if (showLoading) {
      setLoading(true)
    }

    try {
      const getJSON = async (url: string) => {
        const response = await fetch(url, {
          cache: "no-store",
        })

        if (!response.ok) {
          throw new Error(`API request failed: ${response.status}`)
        }

        return response.json()
      }

      const [
        ovRes,
        chainRes,
        pcrRes,
        mpRes,
        aiRes,
        techRes,
      ] = await Promise.all([
        getJSON("/api/market/overview"),
        getJSON(`/api/fno/option-chain?symbol=${selected}`),
        getJSON(`/api/fno/pcr?symbol=${selected}`),
        getJSON(`/api/fno/max-pain?symbol=${selected}`),
        getJSON(`/api/analysis/ai?symbol=${selected}`),
        getJSON(`/api/analysis/technical?symbol=${selected}`),
      ])

      // Ignore older requests if a newer request has started.
      if (requestId !== requestIdRef.current) return

      setOverview(ovRes)
      setChain(chainRes)
      setPcr(pcrRes)
      setMaxPain(mpRes)
      setAi(aiRes)
      setTechnical(techRes)

      setLastUpdate(new Date())
      setError(null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return

      console.error("Dashboard loading error:", err)

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard data."
      )
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }, [selected])

  // Load dashboard data when the selected instrument changes.
  useEffect(() => {
    void loadData(true)

    return () => {
      requestIdRef.current += 1
    }
  }, [loadData])

  // Refresh the API data every 30 seconds when enabled.
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      void loadData(false)
    }, 30000)

    return () => clearInterval(interval)
  }, [autoRefresh, loadData])

  if (loading && !overview && !chain) {
    return (
      <div className="container mx-auto p-4 md:p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-20 bg-muted rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  const overviewSource = overview?.source ?? "UNKNOWN"
  const chainSource = chain?.source ?? "UNKNOWN"

  // Dashboard is marked LIVE only when both main data sources are LIVE.
  const isLive =
    overviewSource === "LIVE" &&
    chainSource === "LIVE"

  const dashboardSource =
    overviewSource === chainSource
      ? overviewSource
      : "MIXED DATA"

  const rows = chain?.rows ?? []

  const highestCallOiRow = [...rows].sort(
    (a, b) => (b.call?.oi ?? 0) - (a.call?.oi ?? 0)
  )[0]

  const highestPutOiRow = [...rows].sort(
    (a, b) => (b.put?.oi ?? 0) - (a.put?.oi ?? 0)
  )[0]

  const aiSource =
    ai?.dataSource ??
    ai?.source ??
    "Not specified"

  const rsi = technical?.indicators?.rsi
  const trend = technical?.indicators?.trend

  const quickLinks = [
    {
      href: `/fno/option-chain?symbol=${selected}`,
      label: "Option Chain",
      icon: Layers,
    },
    {
      href: `/fno/oi-analysis?symbol=${selected}`,
      label: "OI Analysis",
      icon: Activity,
    },
    {
      href: `/fno/pcr?symbol=${selected}`,
      label: "PCR Analysis",
      icon: BarChart3,
    },
    {
      href: `/fno/max-pain?symbol=${selected}`,
      label: "Max Pain",
      icon: Target,
    },
    {
      href: `/analysis/technical?symbol=${selected}`,
      label: "Technical Analysis",
      icon: TrendingUp,
    },
    {
      href: `/risk?symbol=${selected}`,
      label: "Risk Analysis",
      icon: Activity,
    },
  ]

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">

      {/* DASHBOARD HEADER */}
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-3 flex-wrap">
            F&O Dashboard — Market Analysis

            <Badge
              variant={isLive ? "default" : "outline"}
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
                  {dashboardSource}
                </>
              )}
            </Badge>

            <Badge variant="outline" className="text-[10px]">
              {overview?.marketStatus ?? "STATUS UNKNOWN"}
              {" • "}
              {lastUpdate
                ? `Updated ${lastUpdate.toLocaleTimeString("en-IN")}`
                : "Not updated"}
            </Badge>
          </h1>

          <p className="text-sm text-muted-foreground mt-2">
            Market analysis • Overview: {overviewSource}
            {" • "}
            Option Chain: {chainSource}
            {" • "}
            {rows.length} strikes
          </p>
        </div>

        {/* CONTROLS */}
        <div className="flex gap-2 flex-wrap items-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadData(true)}
            className="h-8"
            disabled={loading}
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Refresh
          </Button>

          <Button
            variant={autoRefresh ? "default" : "outline"}
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className="h-8"
          >
            {autoRefresh ? "Auto: ON" : "Auto: OFF"}
          </Button>

          {instruments.map((sym) => (
            <Button
              key={sym}
              variant={selected === sym ? "default" : "outline"}
              size="sm"
              onClick={() => setSelected(sym)}
              className="h-8"
            >
              {sym}
            </Button>
          ))}
        </div>
      </div>

      {/* API ERROR */}
      {error && (
        <div
          role="alert"
          className="text-sm text-destructive bg-destructive/10 border border-destructive/20 p-3 rounded"
        >
          Dashboard refresh failed: {error}.
          Previously loaded data, if available, remains displayed.
        </div>
      )}

      {/* MARKET OVERVIEW */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {overview?.indices?.map((q) => (
          <Card
            key={q.symbol}
            className="hover:shadow-md transition-shadow border-l-2 border-l-primary/30"
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex justify-between items-center">
                <span className="flex items-center gap-2">
                  {q.symbol}

                  {q.source === "LIVE" && (
                    <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" />
                  )}
                </span>

                <Badge
                  variant={q.change >= 0 ? "bullish" : "bearish"}
                  className="text-[10px]"
                >
                  {q.change >= 0 ? (
                    <TrendingUp className="h-3 w-3 mr-1" />
                  ) : (
                    <TrendingDown className="h-3 w-3 mr-1" />
                  )}

                  {formatPercent(q.changePercent ?? 0)}
                </Badge>
              </CardTitle>
            </CardHeader>

            <CardContent>
              <div className="text-2xl font-bold font-mono">
                {typeof q.ltp === "number"
                  ? formatNumber(q.ltp, 2)
                  : "—"}
              </div>

              <div className="text-xs text-muted-foreground">
                Vol: {((q.volume ?? 0) / 1e6).toFixed(1)}M
                {" • "}
                {q.source}
                {" • "}
                {displayTime(q.timestamp)}
              </div>

              <div className="w-full h-1 bg-muted rounded-full mt-2 overflow-hidden">
                <div
                  className={`h-full ${
                    q.change >= 0
                      ? "bg-emerald-500"
                      : "bg-red-500"
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.abs(q.changePercent ?? 0) * 10
                    )}%`,
                  }}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* F&O SUMMARY AND AI INSIGHT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* F&O SUMMARY */}
        <Card className="lg:col-span-2 border-l-2 border-l-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 flex-wrap">
              <Layers className="h-5 w-5" />
              {selected} F&O Summary

              {chainSource === "LIVE" && (
                <Badge
                  variant="default"
                  className="bg-emerald-500/10 text-emerald-600 text-[10px]"
                >
                  LIVE NSE
                </Badge>
              )}

              {chainSource !== "LIVE" && (
                <Badge variant="outline" className="text-[10px]">
                  {chainSource}
                </Badge>
              )}
            </CardTitle>

            <CardDescription>
              Spot: {chain?.spotPrice ?? "—"}
              {" • "}
              Expiry: {chain?.expiry ?? "—"}
              {" • "}
              Source: {chainSource}
              {" • "}
              {displayTime(chain?.timestamp)}
            </CardDescription>
          </CardHeader>

          <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">

            {/* PCR */}
            <div className="p-3 rounded-lg bg-muted/50 border">
              <div className="text-xs text-muted-foreground flex justify-between">
                PCR
                <span className="text-[9px]">
                  CALCULATED • {pcr?.source ?? chainSource}
                </span>
              </div>

              <div className="text-xl font-bold font-mono">
                {pcr?.pcr?.toFixed(3) ?? "—"}
              </div>

              <div className="text-[10px] text-muted-foreground truncate">
                {pcr?.interpretation?.sentiment ?? "—"}
              </div>
            </div>

            {/* MAX PAIN */}
            <div className="p-3 rounded-lg bg-muted/50 border">
              <div className="text-xs text-muted-foreground">
                Max Pain
              </div>

              <div className="text-xl font-bold font-mono">
                {maxPain?.maxPainStrike ?? "—"}
              </div>

              <div className="text-[10px] text-muted-foreground">
                {maxPain?.spotPrice && maxPain?.maxPainStrike
                  ? (
                      (
                        (maxPain.maxPainStrike - maxPain.spotPrice) /
                        maxPain.spotPrice
                      ) * 100
                    ).toFixed(2) + "% from spot"
                  : "—"}
              </div>
            </div>

            {/* HIGHEST CALL OI */}
            <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/10">
              <div className="text-xs text-muted-foreground">
                Highest Call OI (Resistance Proxy)
              </div>

              <div className="text-lg font-bold font-mono">
                {highestCallOiRow?.strike ?? "—"}
              </div>

              <div className="text-[10px] text-muted-foreground">
                {highestCallOiRow?.call?.oi
                  ? formatNumber(highestCallOiRow.call.oi, 0) + " OI"
                  : "—"}
              </div>
            </div>

            {/* HIGHEST PUT OI */}
            <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
              <div className="text-xs text-muted-foreground">
                Highest Put OI (Support Proxy)
              </div>

              <div className="text-lg font-bold font-mono">
                {highestPutOiRow?.strike ?? "—"}
              </div>

              <div className="text-[10px] text-muted-foreground">
                {highestPutOiRow?.put?.oi
                  ? formatNumber(highestPutOiRow.put.oi, 0) + " OI"
                  : "—"}
              </div>
            </div>

            {/* CALL OI */}
            <div className="p-3 rounded-lg bg-muted/50 border">
              <div className="text-xs text-muted-foreground">
                Call OI Total
              </div>

              <div className="text-lg font-bold font-mono">
                {pcr?.callOi
                  ? (pcr.callOi / 1e6).toFixed(2) + "M"
                  : "—"}
              </div>

              <div className="text-[9px] text-muted-foreground">
                Calculated OI total
              </div>
            </div>

            {/* PUT OI */}
            <div className="p-3 rounded-lg bg-muted/50 border">
              <div className="text-xs text-muted-foreground">
                Put OI Total
              </div>

              <div className="text-lg font-bold font-mono">
                {pcr?.putOi
                  ? (pcr.putOi / 1e6).toFixed(2) + "M"
                  : "—"}
              </div>

              <div className="text-[9px] text-muted-foreground">
                Calculated OI total
              </div>
            </div>

            {/* RSI */}
            <div className="p-3 rounded-lg bg-muted/50 border">
              <div className="text-xs text-muted-foreground">
                RSI
              </div>

              <div className="text-lg font-bold font-mono">
                {typeof rsi === "number"
                  ? rsi.toFixed(1)
                  : "—"}
              </div>

              <div className="text-[10px] text-muted-foreground">
                {typeof rsi !== "number"
                  ? "Not available"
                  : rsi > 70
                    ? "Overbought"
                    : rsi < 30
                      ? "Oversold"
                      : "Neutral"}
              </div>
            </div>

            {/* TREND */}
            <div className="p-3 rounded-lg bg-muted/50 border">
              <div className="text-xs text-muted-foreground">
                Trend
              </div>

              <div className="text-lg font-bold flex items-center gap-1">
                {trend === "BULLISH" && (
                  <TrendingUp className="h-4 w-4 text-emerald-500" />
                )}

                {trend === "BEARISH" && (
                  <TrendingDown className="h-4 w-4 text-red-500" />
                )}

                {trend === "SIDEWAYS" && (
                  <Minus className="h-4 w-4 text-amber-500" />
                )}

                {trend ?? "—"}
              </div>

              <div className="text-[9px] text-muted-foreground">
                From available candle data
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI MARKET INSIGHT */}
        <Card
          className={`${
            ai?.ai?.direction === "BULLISH"
              ? "border-emerald-500/30 bg-emerald-500/5"
              : ai?.ai?.direction === "BEARISH"
                ? "border-red-500/30 bg-red-500/5"
                : "border-amber-500/30 bg-amber-500/5"
          } border-2`}
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5" />
              AI Market Insight
            </CardTitle>

            <CardDescription>
              Model: {ai?.ai?.modelVersion ?? "Not specified"}
              {" • "}
              {ai?.ai?.horizon ?? "—"}
              {" • "}
              Data: {aiSource}
              {" • "}
              {displayTime(ai?.timestamp)}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="text-center">
              <Badge
                variant={
                  ai?.ai?.direction === "BULLISH"
                    ? "bullish"
                    : ai?.ai?.direction === "BEARISH"
                      ? "bearish"
                      : "neutral"
                }
                className="text-sm px-4 py-1"
              >
                {ai?.ai?.direction ?? "NO SIGNAL"}
              </Badge>

              <div className="text-3xl font-bold mt-2">
                {typeof ai?.ai?.confidence === "number"
                  ? `${ai.ai.confidence}%`
                  : "—"}
              </div>

              <div className="text-xs text-muted-foreground">
                Model confidence (not guaranteed)
              </div>
            </div>

            {/* DIRECTION PROBABILITIES */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
                <div className="font-bold">
                  {ai?.ai?.probability?.bullish ?? "—"}
                  {typeof ai?.ai?.probability?.bullish === "number" ? "%" : ""}
                </div>
                <div>Bull</div>
              </div>

              <div className="p-2 rounded bg-red-500/10 border border-red-500/20">
                <div className="font-bold">
                  {ai?.ai?.probability?.bearish ?? "—"}
                  {typeof ai?.ai?.probability?.bearish === "number" ? "%" : ""}
                </div>
                <div>Bear</div>
              </div>

              <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20">
                <div className="font-bold">
                  {ai?.ai?.probability?.sideways ?? "—"}
                  {typeof ai?.ai?.probability?.sideways === "number" ? "%" : ""}
                </div>
                <div>Side</div>
              </div>
            </div>

            {/* MODEL FACTORS */}
            <div className="space-y-2">
              <div className="text-xs font-semibold">
                Key Contributing Factors:
              </div>

              {ai?.ai?.features?.slice(0, 3).map((f, i) => (
                <div
                  key={i}
                  className="text-xs flex justify-between p-1.5 rounded bg-background border"
                >
                  <span className="truncate mr-2">
                    {f.name}
                  </span>

                  <span className="font-mono flex-shrink-0">
                    {String(f.value)}
                  </span>
                </div>
              ))}

              {!ai?.ai?.features?.length && (
                <p className="text-xs text-muted-foreground">
                  No contributing factors available.
                </p>
              )}
            </div>

            <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-4">
              {ai?.ai?.explanation ??
                "AI market explanation is currently unavailable."}
            </p>

            <Link href={`/analysis/ai?symbol=${selected}`}>
              <Button size="sm" className="w-full">
                View Detailed AI Analysis
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* QUICK NAVIGATION */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {quickLinks.map((item) => {
          const Icon = item.icon

          return (
            <Link key={item.href} href={item.href}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer h-full border-l-2 border-l-primary/30 hover:border-l-primary">
                <CardContent className="p-4 text-center">
                  <Icon className="h-6 w-6 mx-auto mb-2 text-primary" />

                  <div className="text-sm font-medium">
                    {item.label}
                  </div>

                  <div className="text-[9px] text-muted-foreground">
                    Open module
                  </div>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      {/* DASHBOARD FOOTER */}
      <Card className="bg-muted/30">
        <CardContent className="p-3 text-xs text-muted-foreground flex flex-col md:flex-row justify-between gap-2">
          <span>
            API auto-refresh: Every 30 seconds
            {" • "}
            Overview: {overviewSource}
            {" • "}
            Option Chain: {chainSource}
            {" • "}
            Last update: {lastUpdate?.toLocaleTimeString("en-IN") ?? "—"}
          </span>

          <span className="flex items-center gap-1">
            <span
              className={`h-2 w-2 rounded-full ${
                error ? "bg-amber-500" : "bg-emerald-500"
              }`}
            />
            {error ? "Data refresh issue" : "Dashboard Active"}
          </span>
        </CardContent>
      </Card>

    </div>
  )
}
