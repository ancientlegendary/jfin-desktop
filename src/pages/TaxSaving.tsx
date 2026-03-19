// ============================================================
// JFin Desktop — Tax & Saving Page
// Ported from TaxSavingView.swift + TaxSavingModels.swift
// ============================================================

import { useState } from "react";
import { Calculator, DollarSign, Receipt, CreditCard, Percent } from "lucide-react";
import { formatCurrency } from "../lib/currency";
import { useAppState } from "../hooks/useAppState";

interface TaxAccount {
  name: string;
  type: string;
  balance: number;
  ytdContribution: number;
  limit: number;
  emoji: string;
}

interface Deduction {
  name: string;
  amount: number;
  emoji: string;
}

// 2025 Federal Tax Brackets (Single)
const BRACKETS = [
  { min: 0, max: 11925, rate: 0.10 },
  { min: 11925, max: 48475, rate: 0.12 },
  { min: 48475, max: 103350, rate: 0.22 },
  { min: 103350, max: 197300, rate: 0.24 },
  { min: 197300, max: 250525, rate: 0.32 },
  { min: 250525, max: 626350, rate: 0.35 },
  { min: 626350, max: Infinity, rate: 0.37 },
];

function calculateFederalTax(taxableIncome: number): number {
  let tax = 0;
  for (const bracket of BRACKETS) {
    if (taxableIncome <= bracket.min) break;
    const taxable = Math.min(taxableIncome, bracket.max) - bracket.min;
    tax += taxable * bracket.rate;
  }
  return tax;
}

export function TaxSaving() {
  const { currencyCode } = useAppState();

  // Tax profile inputs
  const [wages, setWages] = useState(105000);
  const [capitalGains, setCapitalGains] = useState(2400);
  const [dividendIncome, setDividendIncome] = useState(740);
  const [interestIncome, setInterestIncome] = useState(1500);
  const [ytdWithholding, setYtdWithholding] = useState(22000);
  const [filingStatus] = useState("Single");
  const standardDeduction = 15700; // 2025

  // Tax accounts
  const taxAccounts: TaxAccount[] = [
    { name: "401(k)", type: "Traditional", balance: 67500, ytdContribution: 11250, limit: 23500, emoji: "🏛️" },
    { name: "Roth IRA", type: "Roth", balance: 42000, ytdContribution: 3250, limit: 7000, emoji: "🌟" },
    { name: "HSA", type: "Pre-Tax", balance: 8200, ytdContribution: 1925, limit: 4300, emoji: "🏥" },
  ];

  // Deductions
  const deductions: Deduction[] = [
    { name: "Student Loan Interest", amount: 2500, emoji: "🎓" },
    { name: "HSA Contribution", amount: 3850, emoji: "🏥" },
    { name: "Charitable Donations", amount: 1200, emoji: "❤️" },
  ];

  const totalDeductions = deductions.reduce((s, d) => s + d.amount, 0);
  const effectiveDeduction = Math.max(standardDeduction, totalDeductions);
  const usingStandard = standardDeduction >= totalDeductions;

  // Tax calculations
  const grossIncome = wages + capitalGains + dividendIncome + interestIncome;
  const agi = grossIncome - taxAccounts[0].ytdContribution - taxAccounts[2].ytdContribution;
  const taxableIncome = Math.max(0, agi - effectiveDeduction);
  const federalTax = calculateFederalTax(taxableIncome);
  const capitalGainsTax = capitalGains * 0.15;
  const totalTax = federalTax + capitalGainsTax;
  const effectiveRate = grossIncome > 0 ? (totalTax / grossIncome) * 100 : 0;
  const marginalRate = BRACKETS.find((b) => taxableIncome >= b.min && taxableIncome < b.max)?.rate ?? 0.22;
  const refundOrOwed = ytdWithholding - totalTax;

  // Tax savings from contributions
  const taxSaved = (taxAccounts[0].ytdContribution + taxAccounts[2].ytdContribution) * marginalRate;

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <h2 className="text-2xl font-bold">Tax & Saving</h2>

      {/* Tax Summary */}
      <div className="grid grid-cols-4 gap-4">
        <div className="card">
          <p className="stat-label flex items-center gap-1"><DollarSign size={12} /> Gross Income</p>
          <p className="text-lg font-bold">{formatCurrency(grossIncome, currencyCode)}</p>
          <p className="text-xs text-jfin-textSecondary mt-1">{filingStatus} filer</p>
        </div>
        <div className="card">
          <p className="stat-label flex items-center gap-1"><Calculator size={12} /> Federal Tax</p>
          <p className="text-lg font-bold text-jfin-danger">{formatCurrency(totalTax, currencyCode)}</p>
          <p className="text-xs text-jfin-textSecondary mt-1">Effective: {effectiveRate.toFixed(1)}%</p>
        </div>
        <div className="card">
          <p className="stat-label flex items-center gap-1"><Percent size={12} /> Marginal Rate</p>
          <p className="text-lg font-bold text-gold-500">{(marginalRate * 100).toFixed(0)}%</p>
          <p className="text-xs text-jfin-textSecondary mt-1">Federal bracket</p>
        </div>
        <div className="card">
          <p className="stat-label">{refundOrOwed >= 0 ? "Estimated Refund" : "Estimated Owed"}</p>
          <p className={`text-lg font-bold ${refundOrOwed >= 0 ? "text-jfin-success" : "text-jfin-danger"}`}>
            {formatCurrency(Math.abs(refundOrOwed), currencyCode)}
          </p>
          <p className="text-xs text-jfin-textSecondary mt-1">Based on withholding</p>
        </div>
      </div>

      {/* Income Breakdown */}
      <div className="card">
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4">Income Breakdown</h3>
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: "W-2 Wages", value: wages, setter: setWages },
            { label: "Capital Gains", value: capitalGains, setter: setCapitalGains },
            { label: "Dividend Income", value: dividendIncome, setter: setDividendIncome },
            { label: "Interest Income", value: interestIncome, setter: setInterestIncome },
          ].map((field) => (
            <div key={field.label}>
              <label className="text-xs text-jfin-textSecondary mb-1 block">{field.label}</label>
              <input
                type="number"
                value={field.value}
                onChange={(e) => field.setter(parseFloat(e.target.value) || 0)}
                className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-gold-500"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Tax Accounts */}
      <div className="card">
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4 flex items-center gap-2">
          <CreditCard size={16} /> Tax-Advantaged Accounts
        </h3>
        <div className="space-y-4">
          {taxAccounts.map((acct) => {
            const progress = acct.limit > 0 ? acct.ytdContribution / acct.limit : 0;
            return (
              <div key={acct.name}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span>{acct.emoji}</span>
                    <span className="text-sm font-semibold">{acct.name}</span>
                    <span className="text-xs text-jfin-textSecondary">({acct.type})</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-semibold">{formatCurrency(acct.balance, currencyCode)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 bg-jfin-border rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gold-500 rounded-full transition-all"
                      style={{ width: `${Math.min(100, progress * 100)}%` }}
                    />
                  </div>
                  <span className="text-xs text-jfin-textSecondary whitespace-nowrap">
                    {formatCurrency(acct.ytdContribution, currencyCode)} / {formatCurrency(acct.limit, currencyCode)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 p-3 bg-green-500/10 border border-green-500/20 rounded-xl">
          <p className="text-xs text-green-400 font-semibold">Tax Savings from Contributions</p>
          <p className="text-lg font-bold text-green-400">{formatCurrency(taxSaved, currencyCode)}</p>
        </div>
      </div>

      {/* Deductions */}
      <div className="card">
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4 flex items-center gap-2">
          <Receipt size={16} /> Deductions
        </h3>
        <div className="flex gap-3 mb-4">
          <div className={`flex-1 p-3 rounded-xl border ${usingStandard ? "border-gold-500/30 bg-gold-500/10" : "border-jfin-border"}`}>
            <p className="text-xs text-jfin-textSecondary">Standard</p>
            <p className="text-sm font-bold">{formatCurrency(standardDeduction, currencyCode)}</p>
          </div>
          <div className={`flex-1 p-3 rounded-xl border ${!usingStandard ? "border-gold-500/30 bg-gold-500/10" : "border-jfin-border"}`}>
            <p className="text-xs text-jfin-textSecondary">Itemized</p>
            <p className="text-sm font-bold">{formatCurrency(totalDeductions, currencyCode)}</p>
          </div>
        </div>
        <div className="space-y-2">
          {deductions.map((d) => (
            <div key={d.name} className="flex items-center justify-between py-1.5">
              <span className="text-sm">{d.emoji} {d.name}</span>
              <span className="text-sm font-semibold">{formatCurrency(d.amount, currencyCode)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tax Bracket Visualization */}
      <div className="card">
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4">2025 Federal Tax Brackets (Single)</h3>
        <div className="space-y-2">
          {BRACKETS.filter((b) => b.max !== Infinity).map((b) => {
            const inBracket = taxableIncome > b.min;
            const bracketFill = inBracket
              ? Math.min(1, (Math.min(taxableIncome, b.max) - b.min) / (b.max - b.min))
              : 0;
            return (
              <div key={b.rate} className="flex items-center gap-3">
                <span className="text-xs font-semibold w-8 text-right">{(b.rate * 100).toFixed(0)}%</span>
                <div className="flex-1 h-4 bg-jfin-border rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${bracketFill * 100}%`,
                      backgroundColor: inBracket ? `hsl(${40 - b.rate * 100}, 80%, 50%)` : "#2a2a2a",
                    }}
                  />
                </div>
                <span className="text-xs text-jfin-textSecondary w-40 text-right">
                  {formatCurrency(b.min, currencyCode)} — {formatCurrency(b.max, currencyCode)}
                </span>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-jfin-textSecondary mt-3">
          Taxable income: {formatCurrency(taxableIncome, currencyCode)} (AGI {formatCurrency(agi, currencyCode)} − deduction {formatCurrency(effectiveDeduction, currencyCode)})
        </p>
      </div>
    </div>
  );
}
