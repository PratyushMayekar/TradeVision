
"use client"

import { useEffect, useState, useRef } from "react"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Brain,
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  Wifi,
  WifiOff,
  Zap,
} from "lucide-react"

export default function AIPage() {
  const [symbol, setSymbol] = useState("NIFTY")
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const load = async (showLoading = false) => {
    if (showLoading) setLoading(true)

    try {
      const res = await fetch(`/api/analysis/ai?symbol=${symbol}`)

      if (!res.ok) {
        throw new Error(`AI API request failed: ${res.status}`)
      }

      const json = await res.json()
      setData(json)
      setLastUpdate(new Date())
    } catch (e) {
      console.error("Failed to load AI analysis:", e)
    } finally {
      if (showLoading) setLoading(false)
    }
  }

  useEffect(() => {
    load(true)
  }, [symbol])

  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(() => load(false), 30000)
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [symbol, autoRefresh])

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        Loading market analysis...
      </div>
    )
  }

  const ai = data?.ai

  // Only label data LIVE when the API explicitly reports LIVE.
  // Conflicting or unverified source labels are not treated as LIVE.
  const sourceCandidates = [data?.source, data?.dataSource]
    .filter((value) => typeof value === "string")
    .map((value) => value.toUpperCase())

  const isLive =
    sourceCandidates.length > 0 &&
    sourceCandidates.every((value) => value === "LIVE")

  const isHistorical =
    !sourceCandidates.includes("DEMO") &&
    !sourceCandidates.includes("LIVE") &&
    sourceCandidates.includes("HISTORICAL")

  const sourceLabel = isLive
    ? "LIVE"
    : isHistorical
      ? "HISTORICAL"
      : "DEMO"

  const sourceDescription = isLive
    ? "Verified live market data"
    : isHistorical
      ? "Historical market data"
      : "Demo / fallback market data"

  const modelDescription = ai?.mlAvailable
    ? "ML service connected"
    : "Heuristic analysis"

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3 flex-wrap">
            <Brain className="h-6 w-6" />
            AI Market Insight — {symbol}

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
                  LIVE
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3 mr-1" />
                  {sourceLabel}
                </>
              )}
            </Badge>

            {lastUpdate && (
              <Badge variant="outline" className="text-[10px]">
                Updated {lastUpdate.toLocaleTimeString()}
              </Badge>
            )}
          </h1>

          <p className="text-sm text-muted-foreground mt-2">
            Model: {ai?.modelVersion ?? "Not available"} •
            Horizon: {ai?.horizon ?? "Not available"} •
            Source: {sourceLabel} •
            Spot: {data?.spotPrice ?? "N/A"} •
            {sourceDescription} • {modelDescription}
          </p>
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => load(false)}
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Refresh
          </Button>

          <Button
            variant={autoRefresh ? "default" : "outline"}
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
          >
            Auto-refresh: {autoRefresh ? "ON" : "OFF"}
          </Button>

          {["NIFTY", "BANKNIFTY", "RELIANCE", "TCS"].map((s) => (
            <Button
              key={s}
              variant={symbol === s ? "default" : "outline"}
              size="sm"
              onClick={() => setSymbol(s)}
            >
              {s}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          className={`lg:col-span-1 border-2 ${
            ai?.direction === "BULLISH"
              ? "border-emerald-500/50 bg-emerald-500/5"
              : ai?.direction === "BEARISH"
                ? "border-red-500/50 bg-red-500/5"
                : "border-amber-500/50 bg-amber-500/5"
          }`}
        >
          <CardHeader className="text-center">
            <CardTitle className="flex justify-center items-center gap-2">
              {ai?.direction === "BULLISH" && (
                <TrendingUp className="h-5 w-5 text-emerald-600" />
              )}

              {ai?.direction === "BEARISH" && (
                <TrendingDown className="h-5 w-5 text-red-600" />
              )}

              {ai?.direction === "SIDEWAYS" && (
                <Minus className="h-5 w-5 text-amber-600" />
              )}

              Market Direction
            </CardTitle>

            <CardDescription>
              {modelDescription} •{" "}
              {data?.timestamp
                ? new Date(data.timestamp).toLocaleTimeString()
                : ""}
            </CardDescription>
          </CardHeader>

          <CardContent className="text-center space-y-4">
            <Badge
              variant={
                ai?.direction === "BULLISH"
                  ? "bullish"
                  : ai?.direction === "BEARISH"
                    ? "bearish"
                    : "neutral"
              }
              className="text-lg px-6 py-2"
            >
              {ai?.direction ?? "NOT AVAILABLE"}
            </Badge>

            <div>
              <div className="text-5xl font-bold">
                {ai?.confidence ?? "N/A"}
                {ai?.confidence != null ? "%" : ""}
              </div>

              <div className="text-sm text-muted-foreground">
                {ai?.mlAvailable
                  ? "Model confidence estimate"
                  : "Heuristic analysis score"}
              </div>

              <div className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1">
                Risk: {ai?.riskLevel ?? "N/A"} •
                <Zap className="h-3 w-3" />
                {sourceLabel} data
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <div className="text-lg font-bold">
                  {ai?.probability?.bullish ?? "N/A"}
                  {ai?.probability?.bullish != null ? "%" : ""}
                </div>
                Bullish
              </div>

              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                <div className="text-lg font-bold">
                  {ai?.probability?.bearish ?? "N/A"}
                  {ai?.probability?.bearish != null ? "%" : ""}
                </div>
                Bearish
              </div>

              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <div className="text-lg font-bold">
                  {ai?.probability?.sideways ?? "N/A"}
                  {ai?.probability?.sideways != null ? "%" : ""}
                </div>
                Sideways
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed text-left bg-background p-3 rounded border">
              {ai?.explanation ?? "Analysis explanation is not available."}
            </p>

            <div className="text-[10px] text-muted-foreground">
              Updates every 30 seconds when auto-refresh is enabled.
              Data source: {sourceLabel}.
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          <Card className="border-l-2 border-l-primary/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                Main Contributing Factors
                <span className="h-2 w-2 bg-emerald-500 rounded-full" />
              </CardTitle>

              <CardDescription>
                Analysis based on available RSI, SMA, MACD, PCR,
                Open Interest and volatility data.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-3">
              {ai?.features?.map((f: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="font-medium text-sm flex items-center gap-2 flex-wrap">
                      {f.name}

                      <Badge variant="outline" className="text-[10px]">
                        Imp {f.importance}
                      </Badge>

                      <Badge variant="secondary" className="text-[9px]">
                        {sourceLabel}
                      </Badge>
                    </div>

                    <div className="text-xs text-muted-foreground">
                      {f.description}
                    </div>
                  </div>

                  <div className="text-right ml-4">
                    <div className="font-mono font-bold text-sm">
                      {String(f.value)}
                    </div>

                    <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden mt-1">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(100, Number(f.importance) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  Technical Context
                  <span className="h-2 w-2 bg-emerald-500 rounded-full" />
                </CardTitle>
              </CardHeader>

              <CardContent className="text-xs space-y-1 font-mono">
                <div className="flex justify-between">
                  <span>RSI</span>
                  <span>{data?.indicators?.rsi?.toFixed(2) ?? "N/A"}</span>
                </div>

                <div className="flex justify-between">
                  <span>SMA20</span>
                  <span>
                    {data?.indicators?.sma?.[0]?.value?.toFixed(2) ?? "N/A"}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>MACD</span>
                  <span>
                    {data?.indicators?.macd?.macd?.toFixed(2) ?? "N/A"}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>Volatility</span>
                  <span>
                    {data?.indicators?.volatility != null
                      ? `${(data.indicators.volatility * 100).toFixed(1)}%`
                      : "N/A"}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>Price</span>
                  <span>{data?.spotPrice ?? "N/A"}</span>
                </div>

                <div className="flex justify-between">
                  <span>Source</span>
                  <span className="text-[10px]">{sourceLabel}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  F&O Context
                  <span className="h-2 w-2 bg-emerald-500 rounded-full" />
                </CardTitle>
              </CardHeader>

              <CardContent className="text-xs space-y-1 font-mono">
                <div className="flex justify-between">
                  <span>PCR</span>
                  <span>{data?.pcr?.toFixed(3) ?? "N/A"}</span>
                </div>

                <div className="flex justify-between">
                  <span>Spot</span>
                  <span>{data?.spotPrice ?? "N/A"}</span>
                </div>

                <div className="flex justify-between">
                  <span>Model Ver</span>
                  <span>{ai?.modelVersion ?? "N/A"}</span>
                </div>

                <div className="flex justify-between">
                  <span>Source</span>
                  <span>{sourceLabel}</span>
                </div>

                <div className="flex justify-between">
                  <span>Horizon</span>
                  <span>{ai?.horizon ?? "N/A"}</span>
                </div>

                <div className="flex justify-between">
                  <span>Data status</span>
                  <span>{sourceLabel}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Card className="border-l-2 border-l-primary/30">
        <CardHeader>
          <CardTitle>AI Market Analysis — How It Works</CardTitle>
        </CardHeader>

        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            <strong className="text-foreground">Market Data:</strong>{" "}
            The application attempts to retrieve market information
            from NSE and Yahoo Finance. When external data is unavailable,
            demo data is used as a fallback.
          </p>

          <p>
            <strong className="text-foreground">Technical Features:</strong>{" "}
            RSI, MACD, SMA, EMA, volatility, Open Interest and PCR
            are used for educational market analysis. Values depend
            on the available data source.
          </p>

          <p>
            <strong className="text-foreground">AI Model:</strong>{" "}
            The application uses heuristic analysis when the machine
            learning service is unavailable. Random Forest model
            performance has not yet been fully verified.
          </p>

          <p>
            <strong className="text-foreground">Data Limitation:</strong>{" "}
            Demo and fallback data must not be interpreted as verified
            live exchange data. Automatic refresh does not guarantee
            live market information.
          </p>

          <p className="p-3 bg-amber-500/10 border border-amber-500/20 rounded text-amber-800 dark:text-amber-200">
            Disclaimer: AI outputs are educational estimates, not
            guaranteed predictions or financial advice. Verify market
            information independently before making trading decisions.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}