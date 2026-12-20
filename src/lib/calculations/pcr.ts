import { OptionChain } from "@/types"

export function calculatePCR(optionChain: OptionChain): number {
  let callOi = 0
  let putOi = 0
  
  for (const row of optionChain.rows) {
    callOi += row.call?.oi || 0
    putOi += row.put?.oi || 0
  }
  
  if (callOi === 0) return 0
  return putOi / callOi
}

export function calculatePCRByVolume(optionChain: OptionChain): number {
  let callVol = 0
  let putVol = 0
  
  for (const row of optionChain.rows) {
    callVol += row.call?.volume || 0
    putVol += row.put?.volume || 0
  }
  
  if (callVol === 0) return 0
  return putVol / callVol
}

export function interpretPCR(pcr: number): { sentiment: string; description: string } {
  if (pcr < 0.7) {
    return {
      sentiment: "Oversold / Potentially Bearish Exhaustion",
      description: "Low PCR indicates heavy call writing or put selling. Market may be overbought, but contrarian view suggests potential reversal if PCR is extremely low.",
    }
  } else if (pcr < 0.9) {
    return {
      sentiment: "Mildly Bearish",
      description: "PCR below 1 suggests more call OI than put OI, indicating cautious optimism or call writing.",
    }
  } else if (pcr <= 1.1) {
    return {
      sentiment: "Neutral",
      description: "Balanced PCR around 1 indicates equilibrium between put and call open interest.",
    }
  } else if (pcr <= 1.4) {
    return {
      sentiment: "Mildly Bullish",
      description: "PCR above 1 suggests more put OI than call OI, often seen as bullish due to put writing or hedging.",
    }
  } else {
    return {
      sentiment: "Overbought / Potentially Bullish Exhaustion",
      description: "High PCR indicates heavy put writing. Contrarian view suggests market may be oversold and due for bounce, but high put OI can also indicate fear.",
    }
  }
}
