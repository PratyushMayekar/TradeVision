"use client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default function SettingsPage() {
  return (
    <div className="container mx-auto p-4 md:p-6 max-w-3xl space-y-6 pb-20">
      <h1 className="text-2xl font-bold">Settings</h1>
      
      <Card>
        <CardHeader><CardTitle>Data Provider</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between"><span>Current Provider</span><Badge variant="demo">DemoMarketDataProvider</Badge></div>
          <div className="text-xs text-muted-foreground">Demo provider generates deterministic data for NIFTY, BANKNIFTY, etc. No API keys needed. For live data, set MARKET_DATA_API_KEY and MARKET_DATA_PROVIDER in .env.local. See docs/data-provider.md</div>
          <div className="p-3 bg-muted rounded text-xs font-mono">
            MARKET_DATA_PROVIDER=DEMO<br/>
            MONGODB_URI=mongodb+srv://...<br/>
            AUTH_SECRET=your-32-char-secret<br/>
            ML_SERVICE_URL=http://localhost:8001
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">Dark-first fintech terminal design. Theme is locked to dark for optimal data density and reduced eye strain during analysis. Light mode available via system preference but dark is recommended.</CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>About</CardTitle></CardHeader>
        <CardContent className="text-sm space-y-2">
          <div>TradeVision AI v1.0.0</div>
          <div className="text-muted-foreground">AI-Powered Futures & Options Analysis Platform</div>
          <div className="text-xs text-muted-foreground">Built with Next.js 16.3, React 19.2, Tailwind 4.3, MongoDB, FastAPI, Scikit-learn, TradingView Lightweight Charts</div>
        </CardContent>
      </Card>
    </div>
  )
}
