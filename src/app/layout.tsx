import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "TradeVision AI — AI-Powered F&O Analysis Platform",
  description: "Understand the F&O Market with AI-Powered Analysis. Option Chain, OI, PCR, Max Pain, Greeks, Technicals, and ML insights.",
  keywords: ["F&O", "Options", "Futures", "Trading", "AI", "NIFTY", "BANKNIFTY", "Option Chain", "PCR", "Max Pain"],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-amber-500/10 border-t border-amber-500/20 px-4 py-2 text-center text-xs text-amber-800 dark:text-amber-200">
          <strong>Educational Disclaimer:</strong> TradeVision AI provides educational and analytical information. AI outputs are model-based estimates, not guaranteed predictions or financial advice. F&O trading involves substantial risk.
        </div>
      </body>
    </html>
  );
}
