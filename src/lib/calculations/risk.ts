import { RiskResult } from "@/types"

export function calculateRisk(params: {
  entryPrice: number
  targetPrice: number
  stopLoss: number
  quantity: number
  lotSize?: number
}): RiskResult {
  const { entryPrice, targetPrice, stopLoss, quantity, lotSize = 1 } = params
  
  const totalQty = quantity * lotSize
  const isLong = targetPrice > entryPrice
  
  let potentialProfit: number
  let potentialLoss: number
  
  if (isLong) {
    potentialProfit = (targetPrice - entryPrice) * totalQty
    potentialLoss = (entryPrice - stopLoss) * totalQty
  } else {
    potentialProfit = (entryPrice - targetPrice) * totalQty
    potentialLoss = (stopLoss - entryPrice) * totalQty
  }
  
  const riskReward = potentialLoss !== 0 ? Math.abs(potentialProfit / potentialLoss) : 0
  const maxLoss = Math.abs(potentialLoss)
  
  const breakeven = isLong ? entryPrice : entryPrice
  
  return {
    entryPrice,
    targetPrice,
    stopLoss,
    quantity,
    lotSize,
    potentialProfit: Number(potentialProfit.toFixed(2)),
    potentialLoss: Number(Math.abs(potentialLoss).toFixed(2)),
    riskReward: Number(riskReward.toFixed(2)),
    maxLoss: Number(maxLoss.toFixed(2)),
    breakeven,
  }
}

export function calculatePositionSize(params: {
  capital: number
  riskPercent: number
  entryPrice: number
  stopLoss: number
  lotSize?: number
}): { quantity: number; lots: number; riskAmount: number } {
  const { capital, riskPercent, entryPrice, stopLoss, lotSize = 1 } = params
  
  const riskAmount = capital * (riskPercent / 100)
  const perShareRisk = Math.abs(entryPrice - stopLoss)
  
  if (perShareRisk === 0) {
    return { quantity: 0, lots: 0, riskAmount }
  }
  
  const quantity = Math.floor(riskAmount / perShareRisk)
  const lots = Math.floor(quantity / lotSize)
  
  return {
    quantity,
    lots,
    riskAmount: Number(riskAmount.toFixed(2)),
  }
}
