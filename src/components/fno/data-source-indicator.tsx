"use client"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Wifi, WifiOff, Clock, AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"

interface DataSourceIndicatorProps {
  source: "LIVE" | "DEMO" | string
  timestamp?: string
  lastSuccessfulUpdate?: string
  symbol?: string
  compact?: boolean
  className?: string
  latencyMs?: number
}

// FINAL TRUTHFUL IMPLEMENTATION - Never call fallback LIVE
// LIVE = real NSE/Yahoo data, FALLBACK = deterministic demo when NSE unavailable
export function DataSourceIndicator({ source, timestamp, lastSuccessfulUpdate, symbol, compact = false, className, latencyMs }: DataSourceIndicatorProps) {
  // Strict check: only LIVE is live, everything else is fallback
  const isLive = source === "LIVE" || source === "LIVE_REAL" || source === "ML_SERVICE_RF"
  const isFallback = !isLive

  const displayLabel = isLive ? "LIVE NSE" : "FALLBACK DEMO"
  const displaySubLabel = isLive 
    ? "NSE India + Yahoo Finance • Real-time"
    : "NSE unavailable (market closed / network) • Deterministic demo"

  if (compact) {
    return (
      <div className={cn("flex items-center gap-2 text-xs", className)}>
        <span className={cn("h-2 w-2 rounded-full", isLive ? "bg-emerald-500 animate-pulse" : "bg-amber-500")} />
        <span className={cn("font-bold font-mono tracking-wider", isLive ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400")}>
          {displayLabel}
        </span>
        {timestamp && (
          <span className="text-muted-foreground flex items-center gap-1 font-mono">
            <Clock className="h-3 w-3" />
            {new Date(timestamp).toLocaleTimeString()}
          </span>
        )}
        {latencyMs !== undefined && <span className="text-muted-foreground">{latencyMs}ms</span>}
        {symbol && <span className="text-muted-foreground font-mono">{symbol}</span>}
      </div>
    )
  }

  return (
    <Card className={cn("border-l-4", isLive ? "border-l-emerald-500 bg-emerald-500/[0.04]" : "border-l-amber-500 bg-amber-500/[0.06]", className)}>
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn("h-9 w-9 rounded-xl flex items-center justify-center border", isLive ? "bg-emerald-500/10 border-emerald-500/20" : "bg-amber-500/10 border-amber-500/20")}>
              {isLive ? <Wifi className="h-4 w-4 text-emerald-600" /> : <WifiOff className="h-4 w-4 text-amber-600" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold font-mono tracking-widest">DATA SOURCE</span>
                <Badge variant={isLive ? "default" : "outline"} className={cn("text-[10px] font-bold tracking-wider", isLive ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30")}>
                  <span className={cn("h-1.5 w-1.5 rounded-full mr-1.5", isLive ? "bg-emerald-500 animate-pulse" : "bg-amber-500")} />
                  {displayLabel}
                </Badge>
                {latencyMs !== undefined && <span className="text-[10px] text-muted-foreground font-mono">{latencyMs}ms</span>}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">{displaySubLabel}</div>
            </div>
          </div>
          <div className="text-right text-xs space-y-1">
            {timestamp && (
              <div className="flex items-center gap-1.5 text-muted-foreground font-mono justify-end">
                <Clock className="h-3 w-3" />
                Last: {new Date(timestamp).toLocaleTimeString()}
              </div>
            )}
            {lastSuccessfulUpdate && isFallback && (
              <div className="text-amber-700 dark:text-amber-300 text-[10px] font-mono">Last LIVE: {new Date(lastSuccessfulUpdate).toLocaleTimeString()}</div>
            )}
            {isLive && <div className="text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">● Real-time • Auto 30s</div>}
          </div>
        </div>
        {isFallback && (
          <div className="mt-3 flex items-start gap-2.5 text-[11px] leading-relaxed text-amber-900 dark:text-amber-100 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2.5">
            <AlertTriangle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
            <span>
              <strong>Truthful fallback:</strong> NSE live data unavailable (market closed, network block, or rate limit in sandbox). Showing <strong>deterministic demo data</strong> for {symbol || "analysis"} — same seed = same values, not random. 
              Demo is clearly labeled as FALLBACK and never presented as LIVE. On production with market open (IST 9:15-15:30), NSE returns LIVE NSE. 
              <code className="bg-muted px-1 py-0.5 rounded text-[10px] ml-1">MARKET_DATA_PROVIDER=REAL</code> is default.
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function DataSourceBadge({ source, timestamp, className, compact = false }: { source: string; timestamp?: string; className?: string; compact?: boolean }) {
  const isLive = source === "LIVE" || source === "LIVE_REAL" || source === "ML_SERVICE_RF"
  
  if (compact) {
    return (
      <span className={cn("inline-flex items-center gap-1 text-[10px] font-mono font-bold", isLive ? "text-emerald-600" : "text-amber-600", className)}>
        <span className={cn("h-1.5 w-1.5 rounded-full", isLive ? "bg-emerald-500 animate-pulse" : "bg-amber-500")} />
        {isLive ? "LIVE" : "DEMO"}
      </span>
    )
  }
  
  return (
    <Badge variant={isLive ? "default" : "outline"} className={cn(isLive ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20" : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20", "text-[10px] font-bold tracking-wider", className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full mr-1", isLive ? "bg-emerald-500 animate-pulse" : "bg-amber-500")} />
      {isLive ? "LIVE NSE" : "FALLBACK DEMO"}
      {timestamp && <span className="ml-1 opacity-70">• {new Date(timestamp).toLocaleTimeString()}</span>}
    </Badge>
  )
}
