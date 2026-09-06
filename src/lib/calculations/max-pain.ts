import { OptionChain } from "@/types"

export interface MaxPainResult {
  maxPainStrike: number
  painByStrike: { strike: number; totalPain: number }[]
  callPainByStrike: { strike: number; pain: number }[]
  putPainByStrike: { strike: number; pain: number }[]
}

export function calculateMaxPain(optionChain: OptionChain): MaxPainResult {
  const strikes = optionChain.rows.map(r => r.strike).sort((a, b) => a - b)
  let minPain = Infinity
  let maxPainStrike = strikes[Math.floor(strikes.length / 2)]
  
  const painByStrike: { strike: number; totalPain: number }[] = []
  const callPainByStrike: { strike: number; pain: number }[] = []
  const putPainByStrike: { strike: number; pain: number }[] = []
  
  for (const expiryPrice of strikes) {
    let totalCallPain = 0
    let totalPutPain = 0
    
    for (const row of optionChain.rows) {
      if (row.call && expiryPrice > row.strike) {
        totalCallPain += (expiryPrice - row.strike) * row.call.oi
      }
      if (row.put && expiryPrice < row.strike) {
        totalPutPain += (row.strike - expiryPrice) * row.put.oi
      }
    }
    
    const totalPain = totalCallPain + totalPutPain
    painByStrike.push({ strike: expiryPrice, totalPain })
    callPainByStrike.push({ strike: expiryPrice, pain: totalCallPain })
    putPainByStrike.push({ strike: expiryPrice, pain: totalPutPain })
    
    if (totalPain < minPain) {
      minPain = totalPain
      maxPainStrike = expiryPrice
    }
  }
  
  return {
    maxPainStrike,
    painByStrike,
    callPainByStrike,
    putPainByStrike,
  }
}

export function explainMaxPain(maxPainStrike: number, spotPrice: number): string {
  const diff = maxPainStrike - spotPrice
  const diffPercent = (diff / spotPrice) * 100
  
  if (Math.abs(diffPercent) < 0.5) {
    return `Max Pain at ${maxPainStrike} is near spot price (${spotPrice.toFixed(2)}), suggesting expiry near current levels minimizes total option writer losses.`
  } else if (diff > 0) {
    return `Max Pain at ${maxPainStrike} is ${diffPercent.toFixed(2)}% above spot. Theory suggests price may be drawn toward ${maxPainStrike} into expiry as writers hedge, but this is not guaranteed.`
  } else {
    return `Max Pain at ${maxPainStrike} is ${Math.abs(diffPercent).toFixed(2)}% below spot. Theory suggests price may be drawn toward ${maxPainStrike} into expiry, but treat as theoretical framework only.`
  }
}
