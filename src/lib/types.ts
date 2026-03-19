// ============================================================
// JFin Desktop — TypeScript Types
// Ported from Models.swift (SwiftData → TypeScript)
// ============================================================

// MARK: - Enums

export type AccountCategory = "Cash" | "Asset" | "Liability";

export type Frequency = "Daily" | "Weekly" | "Bi-Weekly" | "Monthly" | "Yearly";

export type ProviderCategory =
  | "IRA/Brokerage"
  | "Real Estate"
  | "Angel/Startup"
  | "Insurance"
  | "Crypto"
  | "Health Savings (HSA)"
  | "Commodities"
  | "Collectibles"
  | "Private Credit";

export type DarkModeStyle = "OLED Black" | "Dark Gray" | "Light";

export type AccentTheme = "Gold" | "Blue" | "Green" | "Purple" | "Red" | "Orange";

export type NavigationMode =
  | "dashboard"
  | "cashflow"
  | "networth"
  | "budget"
  | "investments"
  | "forecast"
  | "analysis"
  | "taxsaving"
  | "settings";

export type CurrencyCode = "USD" | "EUR" | "GBP" | "JPY" | "CAD" | "AUD" | "CHF" | "CNY" | "INR" | "KRW" | "SGD" | "HKD" | "TWD" | "BRL" | "MXN" | "SEK" | "NOK" | "NZD" | "ZAR";

export type ChartRange = "1D" | "1W" | "1M" | "3M" | "6M" | "1Y" | "5Y" | "MAX";

// MARK: - Core Models (match SwiftData @Model classes)

export interface Transaction {
  id: string; // UUID
  amount: number;
  date: string; // ISO date
  note: string;
  isExpense: boolean;
  category: string;
  emoji: string;
  tags: string;
  recurringId: string | null;
  accountId: string | null;
  profileId: string | null;
}

export interface Account {
  id: string;
  name: string;
  type: string; // "Checking", "Savings", "Credit Card", etc.
  colorHex: string;
  baseCapital: number;
  category: AccountCategory;
  userTags: string;
  isDefault: boolean;
  interestRate: number | null;
  creditLimit: number | null;
  purchasePrice: number | null;
  isLiquid: boolean;
  monthlyPayment: number | null;
  dueDate: number | null;
  minPayment: number | null;
  plannedPayment: number | null;
  autoPayEnabled: boolean;
  loanTermMonths: number | null;
  isFixedTerm: boolean;
  orderIndex: number;
  profileId: string | null;
}

export interface UserCategory {
  id: string;
  name: string;
  emoji: string;
  isExpense: boolean;
  budgetLimit: number;
  profileId: string | null;
}

export interface RecurringItem {
  id: string;
  name: string;
  cost: number;
  isExpense: boolean;
  category: string;
  frequency: Frequency;
  renewalDate: string; // ISO date
  lastProcessedDate: string; // ISO date
  accountId: string | null;
  profileId: string | null;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  emoji: string;
  deadline: string | null; // ISO date
  profileId: string | null;
}

export interface UserProfile {
  id: string;
  name: string;
  profileType: string;
  emoji: string;
  colorHex: string;
  isActive: boolean;
  createdAt: string;
}

// MARK: - Stock/Investment Models

export interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  previousClose: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  marketCap: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  avgVolume: number;
  pe: number;
  eps: number;
  dividend: number;
  dividendYield: number;
  exDivDate: string;
  exchange: string;
  marketState: string;
}

export interface ChartPoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StockHolding {
  symbol: string;
  shares: number;
  avgCost: number;
}

// MARK: - App Settings

export interface AppSettings {
  isDarkMode: boolean;
  darkModeStyle: DarkModeStyle;
  accentTheme: AccentTheme;
  currencyCode: string;
  activeProfileId: string | null;
  isBiometricEnabled: boolean;
  linkInvestmentsToNetWorth: boolean;
}

// MARK: - Dashboard Summary (computed)

export interface DashboardSummary {
  totalBalance: number;
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  accountCount: number;
  recentTransactions: Transaction[];
}
