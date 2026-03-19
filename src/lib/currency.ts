// ============================================================
// JFin Desktop — Currency Manager
// Ported from CurrencyManager.swift
// ============================================================

export const SUPPORTED_CURRENCIES = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen" },
  { code: "CAD", symbol: "CA$", name: "Canadian Dollar" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  { code: "CHF", symbol: "CHF", name: "Swiss Franc" },
  { code: "CNY", symbol: "¥", name: "Chinese Yuan" },
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "KRW", symbol: "₩", name: "Korean Won" },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar" },
  { code: "HKD", symbol: "HK$", name: "Hong Kong Dollar" },
  { code: "TWD", symbol: "NT$", name: "Taiwan Dollar" },
  { code: "BRL", symbol: "R$", name: "Brazilian Real" },
  { code: "MXN", symbol: "MX$", name: "Mexican Peso" },
  { code: "SEK", symbol: "kr", name: "Swedish Krona" },
  { code: "NOK", symbol: "kr", name: "Norwegian Krone" },
  { code: "NZD", symbol: "NZ$", name: "New Zealand Dollar" },
  { code: "ZAR", symbol: "R", name: "South African Rand" },
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]["code"];

export function formatCurrency(
  amount: number,
  currencyCode: CurrencyCode = "USD"
): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCompact(
  amount: number,
  currencyCode: CurrencyCode = "USD"
): string {
  if (Math.abs(amount) >= 1_000_000_000) {
    return formatCurrency(amount / 1_000_000_000, currencyCode).replace(
      /\.00$/,
      ""
    ) + "B";
  }
  if (Math.abs(amount) >= 1_000_000) {
    return formatCurrency(amount / 1_000_000, currencyCode).replace(
      /\.00$/,
      ""
    ) + "M";
  }
  if (Math.abs(amount) >= 1_000) {
    return formatCurrency(amount / 1_000, currencyCode).replace(
      /\.00$/,
      ""
    ) + "K";
  }
  return formatCurrency(amount, currencyCode);
}
