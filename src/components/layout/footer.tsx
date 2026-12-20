"use client"
import { usePathname } from "next/navigation"

export function Footer() {
  const pathname = usePathname()
  if (pathname !== "/") return null
  
  return (
    <footer className="border-t bg-muted/30">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <h3 className="font-bold text-lg mb-3">TradeVision AI</h3>
            <p className="text-sm text-muted-foreground">Understand the F&O Market with AI-Powered Analysis.</p>
          </div>
          <div>
            <h4 className="font-semibold mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Option Chain</li>
              <li>OI Analysis</li>
              <li>PCR & Max Pain</li>
              <li>AI Insights</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-3">Learn</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>F&O Basics</li>
              <li>Greeks</li>
              <li>Technical Indicators</li>
              <li>Risk Management</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-3">Disclaimer</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              TradeVision AI provides educational and analytical information. AI outputs and market indicators are model-based estimates and are not guaranteed predictions, investment advice, or recommendations to buy or sell securities or derivatives.
            </p>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t text-center text-xs text-muted-foreground">
          © 2026 TradeVision AI. Educational platform. No real-money trading.
        </div>
      </div>
    </footer>
  )
}
