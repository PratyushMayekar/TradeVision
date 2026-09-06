"use client"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Layers, BarChart3, Target, Activity, TrendingUp } from "lucide-react"

const modules = [
  { href: "/fno/option-chain", title: "Option Chain", desc: "Strike, LTP, OI, Change OI, Volume, IV, Greeks", icon: Layers },
  { href: "/fno/oi-analysis", title: "OI Analysis", desc: "Highest OI, buildup, distribution", icon: Activity },
  { href: "/fno/pcr", title: "PCR", desc: "Put-Call Ratio with history & interpretation", icon: BarChart3 },
  { href: "/fno/max-pain", title: "Max Pain", desc: "Theoretical max pain strike calculation", icon: Target },
  { href: "/fno/futures", title: "Futures", desc: "Futures price, premium, OI, basis", icon: TrendingUp },
  { href: "/fno/greeks", title: "Greeks", desc: "Delta, Gamma, Theta, Vega, Rho, IV", icon: Layers },
]

export default function FNOPage() {
  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <h1 className="text-2xl font-bold">F&O Analysis — Main Module</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.map(m => {
          const Icon = m.icon
          return (
            <Link key={m.href} href={m.href}>
              <Card className="hover:shadow-lg transition-shadow h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Icon className="h-5 w-5 text-primary" />{m.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">{m.desc}</CardContent>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
