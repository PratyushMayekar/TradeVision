"use client"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { BookOpen, Search, CheckCircle, Play, Clock, Award, TrendingUp, Brain, BarChart3 } from "lucide-react"

interface Lesson {
  id: string
  title: string
  desc: string
  level: "Beginner" | "Intermediate" | "Advanced"
  content: string
  detailedContent: string
  example: string
  keyPoints: string[]
  duration: string
  category: string
}

const lessons: Lesson[] = [
  { 
    id: "fno-basics",
    title: "What is F&O?", 
    desc: "Futures & Options are derivatives — value derived from underlying like NIFTY.", 
    level: "Beginner", 
    content: "F&O allows hedging and speculation. Futures: buy/sell at future date. Options: CE (right to buy), PE (right to sell).",
    detailedContent: "Futures & Options (F&O) are derivative instruments whose value is derived from an underlying asset like NIFTY, BANKNIFTY, or stocks. They serve two main purposes: hedging (reducing risk) and speculation (profiting from price moves). In India, F&O trading is very popular with weekly expiries for indices. The F&O market provides insights into market sentiment through OI, PCR, and other metrics that TradeVision AI analyzes.",
    example: "Example: NIFTY is at 24,850. You expect it to rise. Instead of buying NIFTY ETF, you buy NIFTY 25,000 CE at ₹100 premium. If NIFTY goes to 25,200, your CE becomes ₹200 (100% profit) with limited risk of ₹100.",
    keyPoints: ["Derivatives derive value from underlying", "Futures = obligation, Options = right", "Lot size defines minimum quantity", "Expiry is when contract ends", "Premium is cost of option"],
    duration: "5 min",
    category: "Basics"
  },
  { 
    id: "futures",
    title: "Futures", 
    desc: "Agreement to buy/sell underlying at predetermined price on expiry.", 
    level: "Beginner", 
    content: "Futures price = spot + cost of carry. Premium/discount indicates contango/backwardation.",
    detailedContent: "A futures contract is an agreement to buy or sell an underlying asset at a predetermined price at a specified time in the future. In India, stock futures and index futures are cash-settled. The futures price is typically spot price plus cost of carry (interest, etc). If futures > spot, it's contango (bullish). If futures < spot, backwardation (bearish). Open Interest in futures shows participation.",
    example: "NIFTY spot 24,850, NIFTY futures 24,900 (premium 50). This 50 is cost of carry. If you buy futures at 24,900 and NIFTY goes to 25,000 at expiry, you profit 100 points × lot size 75 = ₹7,500.",
    keyPoints: ["Futures = obligation to buy/sell", "Cash settled in India", "Premium = Futures - Spot", "Contango = bullish, Backwardation = bearish", "OI shows trend strength"],
    duration: "6 min",
    category: "Basics"
  },
  { 
    id: "options-ce-pe",
    title: "Options - CE/PE", 
    desc: "Call = bullish bet, Put = bearish bet or hedge.", 
    level: "Beginner", 
    content: "CE: profit when underlying rises. PE: profit when underlying falls. Premium = price of option.",
    detailedContent: "Options give the buyer the right, but not obligation, to buy (Call) or sell (Put) underlying at strike price. CE (Call European) profits when underlying rises. PE (Put European) profits when underlying falls or as hedge. Option buyer has limited risk (premium) and unlimited profit potential. Seller has limited profit (premium) but unlimited risk (for naked calls). Options have Greeks that measure sensitivity.",
    example: "BANKNIFTY 51,230. You buy 51,000 PE at ₹150. If BANKNIFTY crashes to 50,000, PE becomes ₹1,000 (6x). If it stays above 51,000, PE expires worthless, you lose ₹150. This is why risk management is critical.",
    keyPoints: ["CE = right to buy, bullish", "PE = right to sell, bearish/hedge", "Buyer: limited risk, unlimited profit", "Seller: limited profit, unlimited risk", "Premium = option price"],
    duration: "7 min",
    category: "Basics"
  },
  { 
    id: "strike-premium",
    title: "Strike Price & Premium", 
    desc: "Strike = fixed price for exercise. Premium = option price.", 
    level: "Beginner", 
    content: "ATM: strike ~ spot. ITM: profitable if exercised now. OTM: not profitable if exercised now.",
    detailedContent: "Strike price is the fixed price at which option can be exercised. Premium is the price you pay to buy option, composed of intrinsic value (if ITM) + time value. ATM (At The Money) strike is closest to spot. ITM (In The Money) - Call: strike < spot, Put: strike > spot. OTM (Out of The Money) - Call: strike > spot, Put: strike < spot. ATM options have highest time value and liquidity.",
    example: "NIFTY 24,850: 24,800 CE is ITM (intrinsic 50), 24,850 CE is ATM (only time value), 25,000 CE is OTM (only time value). As expiry nears, time value decays (Theta).",
    keyPoints: ["Strike = exercise price", "Premium = intrinsic + time value", "ATM = closest to spot", "ITM = profitable if exercised", "OTM = only time value"],
    duration: "5 min",
    category: "Basics"
  },
  { 
    id: "expiry-lot",
    title: "Expiry & Lot Size", 
    desc: "Expiry = contract ends. Lot size = minimum quantity.", 
    level: "Beginner", 
    content: "Weekly expiry for indices (Thursday), monthly for stocks. NIFTY lot 75, BANKNIFTY 30.",
    detailedContent: "Every F&O contract has expiry date when it stops trading and settles. In India, index options have weekly expiry (Thursday) and monthly expiry (last Thursday). Stock options have monthly expiry. Lot size is minimum quantity you must trade - NIFTY 75, BANKNIFTY 30, FINNIFTY 65, RELIANCE 250 etc. As expiry approaches, time decay (Theta) accelerates, especially for ATM options. This is why option buyers lose money if underlying doesn't move fast enough.",
    example: "You buy NIFTY 25,000 CE 1 lot (75 qty) at ₹100 = ₹7,500. If NIFTY stays at 24,850 till expiry, CE expires 0, you lose full ₹7,500. Time decay is real cost of holding options.",
    keyPoints: ["Weekly expiry Thursday for indices", "Monthly expiry last Thursday", "Lot size varies per symbol", "Theta accelerates near expiry", "Options are wasting assets"],
    duration: "6 min",
    category: "Basics"
  },
  { 
    id: "oi",
    title: "Open Interest (OI)", 
    desc: "Total open contracts not yet settled.", 
    level: "Intermediate", 
    content: "OI ↑ + Price ↑ = Long buildup (bullish). OI ↑ + Price ↓ = Short buildup (bearish).",
    detailedContent: "Open Interest is total number of outstanding contracts that are not yet settled. It shows how much money is flowing into F&O. OI analysis is core to TradeVision AI. Long Buildup: Price ↑ + OI ↑ = fresh longs, bullish. Short Buildup: Price ↓ + OI ↑ = fresh shorts, bearish. Short Covering: Price ↑ + OI ↓ = shorts covering, bullish. Long Unwinding: Price ↓ + OI ↓ = longs exiting, bearish. Highest Call OI acts as resistance, Highest Put OI as support.",
    example: "NIFTY 24,850: Highest Call OI at 25,000 (1.2M) = resistance. Highest Put OI at 24,500 (1.5M) = support. If NIFTY breaks 25,000 with Call OI decreasing (short covering), bullish. If Call OI increasing at 25,000, bears adding shorts.",
    keyPoints: ["OI = outstanding contracts", "Long buildup = Price ↑ OI ↑ bullish", "Short buildup = Price ↓ OI ↑ bearish", "Short covering = Price ↑ OI ↓ bullish", "High OI strikes = support/resistance"],
    duration: "8 min",
    category: "F&O Analysis"
  },
  { 
    id: "volume",
    title: "Volume", 
    desc: "Number of contracts traded.", 
    level: "Beginner", 
    content: "High volume confirms trend. Low volume = weak conviction.",
    detailedContent: "Volume is number of contracts traded in a day. High volume confirms price move, low volume suggests weak conviction. Volume + OI together gives complete picture: High volume + High OI change = strong new positions. High volume + Low OI change = intraday squaring. In TradeVision AI, volume is shown alongside OI in option chain to identify active strikes.",
    example: "RELIANCE option chain: 2,900 CE has volume 500K and OI change +200K = fresh longs. If volume 500K but OI change only +10K, mostly intraday traders, not strong.",
    keyPoints: ["Volume = contracts traded", "High volume confirms trend", "Volume + OI = buildup picture", "Low volume = weak move", "Active strikes have high volume"],
    duration: "4 min",
    category: "F&O Analysis"
  },
  { 
    id: "pcr",
    title: "PCR", 
    desc: "Put Call Ratio = Put OI / Call OI.", 
    level: "Intermediate", 
    content: "PCR >1 = more puts than calls, often bullish (put writing). PCR <1 = bearish.",
    detailedContent: "Put Call Ratio = Total Put OI / Total Call OI. It's a sentiment indicator. PCR >1 means more puts than calls, often seen as bullish because it indicates put writing (bulls selling puts) or hedging. PCR <1 means more calls than puts, often bearish. But extreme PCR is contrarian: PCR >1.4 = overbought (too bullish, potential reversal), PCR <0.7 = oversold (too bearish, potential bounce). Never use PCR alone - combine with price action, OI, technicals as TradeVision AI does.",
    example: "NIFTY PCR 1.35 = high, suggests too much put writing, market overbought, contrarian bearish. PCR 0.65 = low, too much call writing, oversold, contrarian bullish. PCR 1.0 = neutral, balanced.",
    keyPoints: ["PCR = Put OI / Call OI", "PCR >1 = more puts, often bullish", "PCR <1 = more calls, often bearish", "Extreme PCR = contrarian indicator", "Don't use alone, combine with other factors"],
    duration: "6 min",
    category: "F&O Analysis"
  },
  { 
    id: "max-pain",
    title: "Max Pain", 
    desc: "Strike where option writers lose least.", 
    level: "Intermediate", 
    content: "Theory: price gravitates to Max Pain at expiry. Calculate total pain per strike.",
    detailedContent: "Max Pain is the strike where option writers (who are majority) lose least at expiry. Theory says price gravitates to Max Pain at expiry because writers hedge. Calculation: For each possible expiry price, calculate Call Pain = Σ (Expiry - Strike) * Call OI for ITM calls, Put Pain = Σ (Strike - Expiry) * Put OI for ITM puts, Total Pain = Call Pain + Put Pain. Strike with lowest total pain = Max Pain. This is theoretical framework, not guaranteed price magnet. Use as contextual reference only, as TradeVision AI does.",
    example: "NIFTY Max Pain 24,800, spot 24,850. Theory says NIFTY may be drawn to 24,800 into expiry as writers hedge. But if strong news, it can go opposite. Max Pain is reference, not prediction.",
    keyPoints: ["Max Pain = writers lose least", "Calculate pain for each strike", "Lowest pain = Max Pain", "Theoretical, not guaranteed", "Use as context, not target"],
    duration: "7 min",
    category: "F&O Analysis"
  },
  { 
    id: "iv",
    title: "Implied Volatility (IV)", 
    desc: "Market's expectation of future volatility.", 
    level: "Intermediate", 
    content: "High IV = expensive options, expected big move. Low IV = cheap options.",
    detailedContent: "Implied Volatility is market's expectation of future volatility, derived from option price using Black-Scholes reverse. High IV means options expensive, market expects big move (e.g., before results, elections). Low IV means options cheap, market expects consolidation. IV crush happens after event - IV drops sharply, option prices fall even if underlying doesn't move much. TradeVision AI shows IV in option chain and Greeks. Compare IV with Historical Volatility (HV) to find cheap/expensive options.",
    example: "RELIANCE results tomorrow: RELIANCE 2,900 CE IV 45% (high) vs normal 25%. After results, even if RELIANCE moves 2%, CE may fall due to IV crush from 45% to 25%. Long options lose money if IV crush > price move.",
    keyPoints: ["IV = expected future volatility", "High IV = expensive options", "Low IV = cheap options", "IV crush after events", "Compare IV vs HV"],
    duration: "6 min",
    category: "Greeks"
  },
  { 
    id: "delta",
    title: "Delta", 
    desc: "Change in option price per 1 point change in underlying.", 
    level: "Advanced", 
    content: "Call Delta 0 to 1, Put -1 to 0. ATM ~0.5. Deep ITM ~1.",
    detailedContent: "Delta measures how much option price changes for 1 point change in underlying. Call Delta 0 to 1, Put Delta -1 to 0. ATM Delta ~0.5 (50% chance of expiring ITM). Deep ITM Delta ~1 (moves like underlying), Deep OTM Delta ~0. Delta is also hedge ratio - if you have 1 lot NIFTY futures long, you need 2 lots of 0.5 Delta calls to hedge. Delta changes with underlying (Gamma), time (Charm), volatility (Vanna). TradeVision AI shows Delta in option chain and Greeks page.",
    example: "NIFTY 24,850: 24,850 CE Delta 0.52 means if NIFTY goes to 24,851 (+1), CE goes +0.52. 25,500 CE Delta 0.15 means it moves only 0.15 per NIFTY point - less sensitive, cheaper, but needs bigger move to profit.",
    keyPoints: ["Delta = price change per underlying point", "Call 0 to 1, Put -1 to 0", "ATM ~0.5, ITM ~1, OTM ~0", "Also approx probability of ITM", "Hedge ratio"],
    duration: "8 min",
    category: "Greeks"
  },
  { 
    id: "gamma",
    title: "Gamma", 
    desc: "Change in Delta per change in underlying.", 
    level: "Advanced", 
    content: "Highest at ATM, near expiry. High Gamma = Delta changes fast.",
    detailedContent: "Gamma is rate of change of Delta per 1 point change in underlying. Highest at ATM, near expiry. High Gamma means Delta changes fast - your option becomes more/less sensitive quickly. Long Gamma benefits from big moves (Delta increases in your favor). Short Gamma suffers from big moves. Gamma scalping is strategy where you hedge Delta continuously to profit from Gamma. In TradeVision AI, Gamma is shown for ATM and helps understand risk.",
    example: "NIFTY 24,850 CE Gamma 0.002 means if NIFTY goes from 24,850 to 24,851, Delta goes from 0.52 to 0.522. Near expiry, Gamma can be 0.01, so Delta jumps from 0.5 to 0.51 per point - very sensitive.",
    keyPoints: ["Gamma = change in Delta", "Highest at ATM, near expiry", "High Gamma = Delta changes fast", "Long Gamma benefits from big moves", "Gamma scalping strategy"],
    duration: "7 min",
    category: "Greeks"
  },
  { 
    id: "theta",
    title: "Theta", 
    desc: "Time decay per day.", 
    level: "Advanced", 
    content: "Negative for long options. Theta accelerates near expiry.",
    detailedContent: "Theta is time decay - how much option loses per day due to time passage. Negative for long options (you lose), positive for short options (you profit from decay). ATM options have highest Theta. Theta accelerates near expiry - last week, ATM NIFTY options can lose ₹20-30 per day even if NIFTY doesn't move. This is why option buying is tough - you need underlying to move more than Theta loss. TradeVision AI shows Theta in Greeks - always negative for long options.",
    example: "NIFTY 25,000 CE Theta -5 means you lose ₹5 per day per option if NIFTY stays same. 1 lot 75 qty = ₹375 per day loss. In 5 days, ₹1,875 loss just from time. Need NIFTY to rise >25 points to cover Theta.",
    keyPoints: ["Theta = time decay per day", "Negative for long, positive for short", "ATM has highest Theta", "Accelerates near expiry", "Option buying needs move > Theta"],
    duration: "6 min",
    category: "Greeks"
  },
  { 
    id: "vega",
    title: "Vega", 
    desc: "Sensitivity to IV change.", 
    level: "Advanced", 
    content: "Vega high for ATM, longer expiry. IV ↑ 1% => Option price ↑ by Vega.",
    detailedContent: "Vega measures sensitivity to Implied Volatility change. If Vega is 10, IV ↑ 1% => option price ↑ ₹10. Vega high for ATM, longer expiry. Long options = long Vega (benefit from IV rise). Short options = short Vega (lose if IV rises). Before events, IV high, Vega matters a lot. After events, IV crush, Vega causes loss for long options. TradeVision AI shows Vega alongside IV.",
    example: "RELIANCE 2,900 CE Vega 15, IV 25%. If IV goes to 26% (+1%), CE price ↑ ₹15. If you bought CE at ₹50, IV rise to 30% (+5%) => CE ↑ ₹75 from Vega alone, even if RELIANCE doesn't move. Conversely, IV crush 25% to 20% => CE ↓ ₹75.",
    keyPoints: ["Vega = sensitivity to IV", "High for ATM, longer expiry", "Long options = long Vega", "IV ↑ 1% => price ↑ Vega", "Important before events"],
    duration: "6 min",
    category: "Greeks"
  },
  { 
    id: "rsi",
    title: "RSI", 
    desc: "Relative Strength Index — momentum oscillator 0-100.", 
    level: "Intermediate", 
    content: "RSI >70 overbought, <30 oversold. Divergence signals.",
    detailedContent: "RSI is momentum oscillator 0-100 that measures speed and change of price moves. RSI >70 = overbought, potential pullback. RSI <30 = oversold, potential bounce. RSI divergence: price makes higher high but RSI lower high = bearish divergence, potential reversal. RSI is used in TradeVision AI's technical analysis and as feature for ML model. Don't use RSI alone - combine with trend, support/resistance.",
    example: "NIFTY RSI 78 = overbought, but can stay overbought in strong uptrend. Better to use RSI with SMA: if NIFTY above SMA20 and RSI 60-70 = strong uptrend, bullish. If NIFTY below SMA20 and RSI 30-40 = weak, bearish.",
    keyPoints: ["RSI 0-100 momentum oscillator", ">70 overbought, <30 oversold", "Divergence signals reversal", "Use with trend, not alone", "Feature for AI model"],
    duration: "5 min",
    category: "Technical"
  },
  { 
    id: "macd",
    title: "MACD", 
    desc: "Moving Average Convergence Divergence.", 
    level: "Intermediate", 
    content: "MACD = EMA12 - EMA26. Signal = EMA9 of MACD.",
    detailedContent: "MACD is trend-following momentum indicator: MACD Line = EMA12 - EMA26, Signal Line = EMA9 of MACD Line, Histogram = MACD - Signal. Bullish when MACD crosses above Signal, bearish when below. Histogram shows momentum strength. MACD is used in TradeVision AI for trend confirmation and as ML feature. MACD works best in trending markets, whipsaws in sideways.",
    example: "NIFTY MACD 15, Signal 10, Histogram +5 = bullish momentum. If Histogram decreasing from +10 to +5, momentum weakening even though still bullish. Watch for crossover: MACD crossing below Signal = bearish signal.",
    keyPoints: ["MACD = EMA12 - EMA26", "Signal = EMA9 of MACD", "Histogram = MACD - Signal", "Cross above = bullish, below = bearish", "Works best in trending markets"],
    duration: "5 min",
    category: "Technical"
  },
  { 
    id: "support-resistance",
    title: "Support & Resistance", 
    desc: "Price levels where buying/selling pressure emerges.", 
    level: "Intermediate", 
    content: "Support = demand zone, price bounces up. Resistance = supply zone.",
    detailedContent: "Support is price level where buying pressure emerges, price bounces up. Resistance is where selling pressure emerges, price rejected. Support becomes resistance when broken and vice versa. In F&O, high OI strikes act as support/resistance - e.g., NIFTY highest Put OI 24,500 = support, highest Call OI 25,000 = resistance. TradeVision AI shows support/resistance from both technical (swing highs/lows) and OI (high OI strikes). Breakout above resistance with volume + OI increase = bullish.",
    example: "NIFTY 24,850: Support 24,500 (high Put OI 1.5M), Resistance 25,000 (high Call OI 1.2M). If NIFTY breaks 25,000 with Call OI decreasing (short covering) and volume high, bullish breakout. If Call OI increasing at 25,000, bears adding shorts, may reject.",
    keyPoints: ["Support = demand, bounce up", "Resistance = supply, rejection", "High OI strikes = S/R", "Support becomes resistance when broken", "Breakout needs volume + OI confirmation"],
    duration: "6 min",
    category: "Technical"
  },
  { 
    id: "risk-management",
    title: "Risks of F&O", 
    desc: "Leverage, time decay, unlimited loss for naked shorts.", 
    level: "Beginner", 
    content: "F&O is high risk, high reward. Time decay kills long options.",
    detailedContent: "F&O trading involves substantial risk: Leverage - small capital controls large position, profits and losses magnified. Time decay - long options lose value daily (Theta). Unlimited loss for naked short calls. Gap risk - market can gap against you. Volatility risk - IV crush can cause loss even if direction correct. In India, 9 out of 10 F&O traders lose money (SEBI study). TradeVision AI provides educational calculators for risk management: always use stop loss, position sizing (risk 1-2% per trade), risk/reward at least 1:1.5, avoid overtrading. This is educational platform, not advice.",
    example: "Capital ₹100K, you risk 1% = ₹1,000 per trade. NIFTY 25,000 CE at ₹100, SL at ₹70 (30 points risk). Lot size 75, risk per lot = 30*75=₹2,250. So you can't even buy 1 lot with 1% risk. Need to either increase risk % (not recommended) or use tighter SL or smaller lot. This is why position sizing matters.",
    keyPoints: ["9/10 F&O traders lose money", "Leverage magnifies profits and losses", "Time decay kills long options", "Naked shorts have unlimited risk", "Risk 1-2% per trade, use SL, position sizing"],
    duration: "8 min",
    category: "Risk"
  },
]

const categories = ["All", "Basics", "F&O Analysis", "Greeks", "Technical", "Risk"]

export default function LearnPage() {
  const [search, setSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null)
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set())
  const [mounted, setMounted] = useState(false)

  // Load progress from localStorage - real persistence
  useEffect(() => {
    setMounted(true)
    const saved = localStorage.getItem("tradevision-learn-progress")
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setCompletedLessons(new Set(parsed))
      } catch {}
    }
  }, [])

  // Save progress
  useEffect(() => {
    if (!mounted) return
    localStorage.setItem("tradevision-learn-progress", JSON.stringify([...completedLessons]))
  }, [completedLessons, mounted])

  const filteredLessons = lessons.filter(lesson => {
    const matchesSearch = lesson.title.toLowerCase().includes(search.toLowerCase()) || 
                         lesson.desc.toLowerCase().includes(search.toLowerCase()) ||
                         lesson.content.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = selectedCategory === "All" || lesson.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const toggleComplete = (id: string) => {
    const newCompleted = new Set(completedLessons)
    if (newCompleted.has(id)) {
      newCompleted.delete(id)
    } else {
      newCompleted.add(id)
    }
    setCompletedLessons(newCompleted)
  }

  const progress = (completedLessons.size / lessons.length) * 100

  if (selectedLesson) {
    return (
      <div className="container mx-auto p-4 md:p-6 max-w-4xl space-y-6 pb-20">
        <Button variant="ghost" onClick={() => setSelectedLesson(null)} className="mb-4">
          ← Back to Courses
        </Button>
        
        <div className="flex flex-col md:flex-row justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant={selectedLesson.level === "Beginner" ? "secondary" : selectedLesson.level === "Intermediate" ? "outline" : "default"}>
                {selectedLesson.level}
              </Badge>
              <Badge variant="outline">{selectedLesson.category}</Badge>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" /> {selectedLesson.duration}
              </span>
            </div>
            <h1 className="text-3xl font-bold mb-2">{selectedLesson.title}</h1>
            <p className="text-muted-foreground">{selectedLesson.desc}</p>
          </div>
          <Button 
            variant={completedLessons.has(selectedLesson.id) ? "default" : "outline"}
            onClick={() => toggleComplete(selectedLesson.id)}
            className="h-fit"
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            {completedLessons.has(selectedLesson.id) ? "Completed" : "Mark Complete"}
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" /> Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="prose prose-sm dark:prose-invert max-w-none">
            <p className="text-sm leading-relaxed text-muted-foreground">{selectedLesson.detailedContent}</p>
          </CardContent>
        </Card>

        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Play className="h-4 w-4" /> Real Example
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed">{selectedLesson.example}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Key Points</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {selectedLesson.keyPoints.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="flex justify-between pt-6">
          <Button variant="outline" onClick={() => {
            const idx = lessons.findIndex(l => l.id === selectedLesson.id)
            if (idx > 0) setSelectedLesson(lessons[idx - 1])
          }} disabled={lessons.findIndex(l => l.id === selectedLesson.id) === 0}>
            ← Previous
          </Button>
          <Button onClick={() => {
            const idx = lessons.findIndex(l => l.id === selectedLesson.id)
            if (idx < lessons.length - 1) setSelectedLesson(lessons[idx + 1])
            else setSelectedLesson(null)
          }}>
            {lessons.findIndex(l => l.id === selectedLesson.id) === lessons.length - 1 ? "Finish Course" : "Next →"}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 pb-20">
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BookOpen className="h-7 w-7" /> Learning Center
          </h1>
          <p className="text-muted-foreground">Master F&O from basics to advanced — real market examples, not theory</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <div className="text-sm font-medium">{completedLessons.size}/{lessons.length} Completed</div>
            <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <Award className="h-8 w-8 text-primary" />
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search courses: PCR, Greeks, RSI..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {categories.map(cat => (
            <Button 
              key={cat} 
              variant={selectedCategory === cat ? "default" : "outline"} 
              size="sm"
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredLessons.map((lesson, idx) => {
          const isCompleted = completedLessons.has(lesson.id)
          const Icon = lesson.category === "Basics" ? BookOpen : 
                      lesson.category === "F&O Analysis" ? BarChart3 :
                      lesson.category === "Greeks" ? TrendingUp :
                      lesson.category === "Technical" ? BarChart3 : 
                      lesson.category === "Risk" ? Award : Brain
          
          return (
            <Card 
              key={lesson.id} 
              className={`hover:shadow-lg transition-all cursor-pointer group ${isCompleted ? "border-primary/50 bg-primary/5" : ""}`}
              onClick={() => setSelectedLesson(lesson)}
            >
              <CardHeader>
                <div className="flex justify-between items-start mb-2">
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${isCompleted ? "bg-primary text-primary-foreground" : "bg-primary/10 group-hover:bg-primary/20"}`}>
                    {isCompleted ? <CheckCircle className="h-5 w-5" /> : <Icon className="h-5 w-5 text-primary" />}
                  </div>
                  <div className="flex gap-1">
                    <Badge variant={lesson.level === "Beginner" ? "secondary" : lesson.level === "Intermediate" ? "outline" : "default"} className="text-[10px]">
                      {lesson.level}
                    </Badge>
                    {isCompleted && <Badge variant="default" className="text-[10px] bg-emerald-500">Done</Badge>}
                  </div>
                </div>
                <CardTitle className="text-base group-hover:text-primary transition-colors">
                  {lessons.indexOf(lesson) + 1}. {lesson.title}
                </CardTitle>
                <CardDescription className="text-xs line-clamp-2">{lesson.desc}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3 mb-3">{lesson.content}</p>
                <div className="flex justify-between items-center text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {lesson.duration}
                  </span>
                  <span className="flex items-center gap-1">
                    <Play className="h-3 w-3" /> Start →
                  </span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {filteredLessons.length === 0 && (
        <Card><CardContent className="p-8 text-center text-muted-foreground">No courses found for "{search}" in {selectedCategory}</CardContent></Card>
      )}

      <Card className="bg-gradient-to-br from-primary/5 to-violet-500/5 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5" /> Real Trading AI — How to Use This Knowledge
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-3">
          <p><strong className="text-foreground">TradeVision AI is real-time:</strong> It fetches live NSE data (NIFTY, BANKNIFTY, option chain) via NSE APIs, Yahoo Finance for candles, and calculates PCR, Max Pain, Greeks, technicals in real-time. No fake demo data when live available.</p>
          <p><strong className="text-foreground">Workflow:</strong> 1. Learn F&O basics here → 2. Go to Dashboard → 3. Select NIFTY + Expiry → 4. Analyze Option Chain, OI, PCR, Max Pain → 5. Check Technicals → 6. Get AI Insight (Bullish/Bearish/Sideways with confidence) → 7. Use Risk Calculator → 8. Track in Watchlist/History</p>
          <p><strong className="text-foreground">Risk:</strong> F&O is high risk. SEBI says 9/10 traders lose money. Always use stop loss, position sizing (1-2% risk), risk/reward. This is educational platform, not financial advice.</p>
        </CardContent>
      </Card>
    </div>
  )
}
