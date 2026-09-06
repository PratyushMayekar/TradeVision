import { describe, it, expect } from "vitest"
import { calculateRisk, calculatePositionSize } from "./risk"

describe("Risk Calculations", () => {
  it("calculates risk for long position", () => {
    const result = calculateRisk({
      entryPrice: 100,
      targetPrice: 110,
      stopLoss: 95,
      quantity: 1,
      lotSize: 75,
    })
    expect(result.potentialProfit).toBe(750) // (110-100)*75
    expect(result.potentialLoss).toBe(375) // (100-95)*75
    expect(result.riskReward).toBeCloseTo(2, 1)
  })

  it("calculates position size", () => {
    const pos = calculatePositionSize({
      capital: 100000,
      riskPercent: 1,
      entryPrice: 100,
      stopLoss: 95,
      lotSize: 75,
    })
    expect(pos.riskAmount).toBe(1000)
    expect(pos.quantity).toBe(200) // 1000 / 5
  })
})
