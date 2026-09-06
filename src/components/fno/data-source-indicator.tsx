"use client"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Wifi, WifiOff, Clock, AlertTriangle, Database } from "lucide-react"
import { cn } from "@/lib/utils"

interface DataSourceIndicatorProps {
  source: "LIVE" | "DEMO" | "LIVE_REAL" | "LIVE_HYBRID" | "ML_SERVICE_RF" | string
  timestamp?: string
  lastSuccessfulUpdate?: string
  symbol?: string
  compact?: boolean
  className?: string
}

export function DataSourceIndicator({ source, timestamp, lastSuccessfulUpdate, symbol, compact = false, className }: DataSourceIndicatorProps) {
  const isLive = source === "LIVE" || source === "LIVE_REAL" || source === "ML_SERVICE_RF" || source?.includes("LIVE")
  const isDemo = source === "DEMO" || source === "DEMO_HEURISTIC" || source === "LIVE_HYBRID" || source?.includes("DEMO")

  // Normalize: never call fallback LIVE
  const displaySource = isLive ? "LIVE" : "FALLBACK"
  const displayLabel = isLive ? "LIVE NSE" : "FALLBACK"
  const displaySubLabel = isLive 
    ? (source === "ML_SERVICE_RF" ? "NSE + ML Model" : "NSE India + Yahoo Finance")
    : "NSE unavailable • Demo data"

  if (compact) {
    return (
      <div className={cn("flex items-center gap-2 text-xs", className)}>
        <span className={cn("h-2 w-2 rounded-full", isLive ? "bg-emerald-500 animate-pulse" : "bg-amber-500")} />
        <span className={cn("font-medium font-mono", isLive ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400")}>
          {displayLabel}
        </span>
        {timestamp && (
          <span className="text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {new Date(timestamp).toLocaleTimeString()}
          </span>
        )}
        {symbol && <span className="text-muted-foreground">{symbol}</span>}
      </div>
    )
  }

  return (
    <Card className={cn("border-l-2", isLive ? "border-l-emerald-500 bg-emerald-500/5" : "border-l-amber-500 bg-amber-500/5", className)}>
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center", isLive ? "bg-emerald-500/10" : "bg-amber-500/10")}>
              {isLive ? <Wifi className="h-4 w-4 text-emerald-600" /> : <WifiOff className="h-4 w-4 text-amber-600" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold font-mono">DATA SOURCE</span>
                <Badge variant={isLive ? "default" : "outline"} className={isLive ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]" : "bg-amber-500/10 text-amber-600 border-amber-500/20 text-[10px]"}>
                  <span className={cn("h-1.5 w-1.5 rounded-full mr-1", isLive ? "bg-emerald-500 animate-pulse" : "bg-amber-500")} />
                  {displayLabel}
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground">{displaySubLabel}</div>
            </div>
          </div>
          <div className="text-right text-xs">
            {timestamp && (
              <div className="flex items-center gap-1 text-muted-foreground">
                <Clock className="h-3 w-3" />
                Last: {new Date(timestamp).toLocaleTimeString()}
              </div>
            )}
            {lastSuccessfulUpdate && !isLive && (
              <div className="text-amber-600 text-[10px]">Last success: {new Date(lastSuccessfulUpdate).toLocaleTimeString()}</div>
            )}
            {isLive && <div className="text-emerald-600 text-[10px]">Real-time • Updates 30s</div>}
          </div>
        </div>
        {!isLive && (
          <div className="mt-2 flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-200 bg-amber-500/10 border border-amber-500/20 rounded p-2">
            <AlertTriangle className="h-3 w-3 mt-0.5 flex-shrink-0" />
            <span>
              NSE live data unavailable (market closed, network, or rate limit). Showing deterministic demo data for {symbol || "analysis"}. 
              Demo data is clearly labeled and used only as fallback — never presented as live. Set <code className="bg-muted px-1 rounded">MARKET_DATA_PROVIDER=REAL</code> for live mode (default).
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function DataSourceBadge({ source, timestamp, className }: { source: string; timestamp?: string; className?: string }) {
  const isLive = source === "LIVE" || source?.includes("LIVE") && !source?.includes("DEMO") && !source?.includes("HYBRID") && source !== "LIVE_HYBRID"
  const normalizedIsLive = source === "LIVE" || source === "LIVE_REAL" || source === "ML_SERVICE_RF"
  
  return (
    <Badge variant={normalizedIsLive ? "default" : "demo"} className={cn(normalizedIsLive ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : "", "text-[10px]", className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full mr-1", normalizedIsLive ? "bg-emerald-500 animate-pulse" : "bg-violet-500")} />
      {normalizedIsLive ? "LIVE NSE" : "FALLBACK DEMO"}
      {timestamp && ` • ${new Date(timestamp).toLocaleTimeString()}`}
    </Badge>
  )
}
