import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value)
}

export function formatPercent(value: number, decimals = 2): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(decimals)}%`
}

export function getExpiryLabel(expiry: string): string {
  try {
    const date = new Date(expiry)
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  } catch {
    return expiry
  }
}

export function getDaysToExpiry(expiry: string): number {
  const expiryDate = new Date(expiry)
  const today = new Date()
  const diff = expiryDate.getTime() - today.getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

export function isATM(strike: number, spot: number, threshold = 0.5): boolean {
  const percentDiff = Math.abs(strike - spot) / spot * 100
  return percentDiff <= threshold
}

export function getMoneyness(strike: number, spot: number, type: "CE" | "PE"): "ITM" | "ATM" | "OTM" {
  if (isATM(strike, spot)) return "ATM"
  if (type === "CE") {
    return strike < spot ? "ITM" : "OTM"
  } else {
    return strike > spot ? "ITM" : "OTM"
  }
}
