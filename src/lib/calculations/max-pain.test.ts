import { describe, it, expect } from "vitest"
import { calculateMaxPain } from "./max-pain"
import { OptionChain } from "@/types"

describe("Max Pain Calculation", () => {
  it("calculates max pain correctly with known dataset", () => {
    // Simple known case: strikes 100,110,120
    // Call OI: 1000@100, 2000@110, 1500@120
    // Put OI: 1500@100, 1000@110, 500@120
    // For expiry 110: Call pain (110-100)*1000=10000, Put pain (120-110)*500=5000 total 15000
    // For expiry 100: Call pain 0, Put pain (110-100)*1000 + (120-100)*500 = 1000*10? Let's compute
    // Expiry 100: Put pain (110-100)*1000=10000 + (120-100)*500=10000 total 20000
    // Expiry 120: Call pain (120-100)*1000=20000 + (120-110)*2000=20000 total 40000
    // So max pain should be 110
    const mockChain = {
      spotPrice: 110,
      rows: [
        { strike: 100, call: { oi: 1000 } as any, put: { oi: 1500 } as any },
        { strike: 110, call: { oi: 2000 } as any, put: { oi: 1000 } as any },
        { strike: 120, call: { oi: 1500 } as any, put: { oi: 500 } as any },
      ],
    } as unknown as OptionChain

    const result = calculateMaxPain(mockChain)
    expect(result.maxPainStrike).toBe(110)
    expect(result.painByStrike.length).toBe(3)
    // Pain at 110 should be minimum
    const pain110 = result.painByStrike.find(p => p.strike === 110)?.totalPain
    const pain100 = result.painByStrike.find(p => p.strike === 100)?.totalPain
    const pain120 = result.painByStrike.find(p => p.strike === 120)?.totalPain
    expect(pain110).toBeLessThan(pain100!)
    expect(pain110).toBeLessThan(pain120!)
  })

  it("handles single strike", () => {
    const mockChain = {
      spotPrice: 100,
      rows: [{ strike: 100, call: { oi: 1000 } as any, put: { oi: 1000 } as any }],
    } as unknown as OptionChain
    const result = calculateMaxPain(mockChain)
    expect(result.maxPainStrike).toBe(100)
  })
})
