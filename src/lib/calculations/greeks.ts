// Black-Scholes Greeks calculation for educational purposes
// Note: In production, prefer provider-supplied Greeks when available

export function normalCDF(x: number): number {
  const a1 = 0.254829592
  const a2 = -0.284496736
  const a3 = 1.421413741
  const a4 = -1.453152027
  const a5 = 1.061405429
  const p = 0.3275911
  
  const sign = x < 0 ? -1 : 1
  const absX = Math.abs(x)
  const t = 1 / (1 + p * absX)
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX / 2)
  // Actually use erf approximation
  return 0.5 * (1 + sign * y)
}

// More accurate erf-based CDF
export function normCDF(x: number): number {
  return 0.5 * (1 + erf(x / Math.sqrt(2)))
}

function erf(x: number): number {
  const a1 = 0.254829592
  const a2 = -0.284496736
  const a3 = 1.421413741
  const a4 = -1.453152027
  const a5 = 1.061405429
  const p = 0.3275911
  
  const sign = x < 0 ? -1 : 1
  const absX = Math.abs(x)
  const t = 1 / (1 + p * absX)
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX)
  return sign * y
}

function normPDF(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI)
}

export interface GreeksInput {
  spot: number
  strike: number
  timeToExpiry: number // in years
  volatility: number // 0.2 = 20%
  riskFreeRate?: number // default 0.06
  optionType: "CE" | "PE"
}

export interface GreeksResult {
  delta: number
  gamma: number
  theta: number
  vega: number
  rho: number
  price: number
}

export function calculateGreeks(input: GreeksInput): GreeksResult {
  const { spot, strike, timeToExpiry, volatility, riskFreeRate = 0.06, optionType } = input
  
  if (timeToExpiry <= 0 || volatility <= 0 || spot <= 0 || strike <= 0) {
    return { delta: 0, gamma: 0, theta: 0, vega: 0, rho: 0, price: 0 }
  }
  
  const sqrtT = Math.sqrt(timeToExpiry)
  const d1 = (Math.log(spot / strike) + (riskFreeRate + 0.5 * volatility * volatility) * timeToExpiry) / (volatility * sqrtT)
  const d2 = d1 - volatility * sqrtT
  
  const nd1 = normCDF(d1)
  const nd2 = normCDF(d2)
  const nMinusD1 = normCDF(-d1)
  const nMinusD2 = normCDF(-d2)
  const pdfD1 = normPDF(d1)
  
  let price: number
  let delta: number
  let rho: number
  
  if (optionType === "CE") {
    price = spot * nd1 - strike * Math.exp(-riskFreeRate * timeToExpiry) * nd2
    delta = nd1
    rho = strike * timeToExpiry * Math.exp(-riskFreeRate * timeToExpiry) * nd2 / 100
  } else {
    price = strike * Math.exp(-riskFreeRate * timeToExpiry) * nMinusD2 - spot * nMinusD1
    delta = nd1 - 1
    rho = -strike * timeToExpiry * Math.exp(-riskFreeRate * timeToExpiry) * nMinusD2 / 100
  }
  
  const gamma = pdfD1 / (spot * volatility * sqrtT)
  const vega = spot * pdfD1 * sqrtT / 100
  
  const thetaPart1 = -(spot * pdfD1 * volatility) / (2 * sqrtT)
  const thetaPart2 = optionType === "CE"
    ? riskFreeRate * strike * Math.exp(-riskFreeRate * timeToExpiry) * nd2
    : -riskFreeRate * strike * Math.exp(-riskFreeRate * timeToExpiry) * nMinusD2
  
  const theta = (thetaPart1 - thetaPart2) / 365
  
  return {
    delta: Number(delta.toFixed(4)),
    gamma: Number(gamma.toFixed(6)),
    theta: Number(theta.toFixed(4)),
    vega: Number(vega.toFixed(4)),
    rho: Number(rho.toFixed(4)),
    price: Number(price.toFixed(2)),
  }
}
