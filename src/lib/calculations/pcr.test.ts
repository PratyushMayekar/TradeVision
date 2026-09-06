import { describe, it, expect } from "vitest"
import { calculatePCR, interpretPCR } from "./pcr"
import { OptionChain } from "@/types"

describe("PCR Calculation", () => {
  it("calculates PCR correctly", () => {
    const mockChain = {
      rows: [
        { strike: 24800, call: { oi: 1000000 } as any, put: { oi: 1500000 } as any },
        { strike: 24900, call: { oi: 2000000 } as any, put: { oi: 1000000 } as any },
      ],
    } as OptionChain

    const pcr = calculatePCR(mockChain)
    expect(pcr).toBeCloseTo(2500000 / 3000000, 3)
  })

  it("returns 0 when call OI is 0", () => {
    const mockChain = {
      rows: [{ strike: 24800, call: { oi: 0 } as any, put: { oi: 1000000 } as any }],
    } as OptionChain
    expect(calculatePCR(mockChain)).toBe(0)
  })

  it("interprets PCR correctly", () => {
    expect(interpretPCR(0.5).sentiment).toContain("Oversold")
    expect(interpretPCR(1.0).sentiment).toContain("Neutral")
    expect(interpretPCR(1.2).sentiment).toContain("Bullish")
  })
})
