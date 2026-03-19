// ============================================================
// JFin Desktop — Forecast / Roadmap Page
// Ported from ForecastView.swift
// ============================================================

import { useEffect, useState } from "react";
import { Flame, TrendingUp, TrendingDown, Calendar } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  Legend, ReferenceLine,
} from "recharts";

import { useAppState } from "../hooks/useAppState";
import { getAccounts, getRecurringItems, getTransactions } from "../lib/database";
import { formatCurrency } from "../lib/currency";
import type { Account, RecurringItem } from "../lib/types";

type Horizon = "1m" | "6m" | "1y";

function toMonthly(cost: number, freq: string): number {
  switch (freq) {
    case "Daily": return cost * 30;
    case "Weekly": return cost * 4.33;
    case "Bi-Weekly": return cost * 2.17;
    case "Monthly": return cost;
    case "Yearly": return cost / 12;
    default: return cost;
  }
}

export function Forecast() {
  const { activeProfile, currencyCode } = useAppState();
  const profileId = activeProfile?.id ?? null;

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [recurring, setRecurring] = useState<RecurringItem[]>([]);
  const [horizon, setHorizon] = useState<Horizon>("6m");
  const [discretionary, setDiscretionary] = useState(0);

  useEffect(() => { loadData(); }, [profileId]);

  async function loadData() {
    const [accts, recs] = await Promise.all([
      getAccounts(profileId),
      getRecurringItems(profileId),
    ]);
    setAccounts(accts);
    setRecurring(recs);
  }

  // Calculations (matching ForecastView.swift)
  const liquidAssets = accounts
    .filter((a) => a.category === "Cash")
    .reduce((s, a) => s + a.baseCapital, 0);
  const creditDebt = accounts
    .filter((a) => a.category === "Liability" && a.isLiquid)
    .reduce((s, a) => s + a.baseCapital, 0);
  const totalLiquidCapital = liquidAssets - creditDebt;

  const monthlyIncome = recurring
    .filter((r) => !r.isExpense)
    .reduce((s, r) => s + toMonthly(r.cost, r.frequency), 0);

  const monthlyFixedExpenses = recurring
    .filter((r) => r.isExpense)
    .reduce((s, r) => s + toMonthly(r.cost, r.frequency), 0);

  const monthlyTotalExpense = monthlyFixedExpenses + discretionary;
  const netMonthlyFlow = monthlyIncome - monthlyTotalExpense;
  const burnRate = monthlyIncome > 0 ? Math.min(1.5, monthlyTotalExpense / monthlyIncome) : 0;

  const runwayMonths = netMonthlyFlow < 0
    ? Math.floor(totalLiquidCapital / Math.abs(netMonthlyFlow))
    : null;

  // Projection data
  const months = horizon === "1m" ? 1 : horizon === "6m" ? 6 : 12;
  const projectionData = Array.from({ length: months }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() + i + 1);
    const balance = totalLiquidCapital + netMonthlyFlow * (i + 1);
    return {
      month: d.toLocaleDateString("en-US", { month: "short" }),
      income: Math.round(monthlyIncome),
      expenses: Math.round(monthlyTotalExpense),
      balance: Math.round(balance),
    };
  });

  const burnColor = burnRate > 1 ? "#ff3b30" : burnRate > 0.8 ? "#ff9500" : "#34c759";

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <h2 className="text-2xl font-bold">Financial Forecast</h2>

      {/* Hero: Burn Rate + Summary */}
      <div className="grid grid-cols-4 gap-4">
        {/* Burn Rate Ring */}
        <div className="card flex flex-col items-center justify-center py-6">
          <div className="relative w-28 h-28">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle cx="60" cy="60" r="50" fill="none" stroke="#2a2a2a" strokeWidth="10" />
              <circle
                cx="60" cy="60" r="50" fill="none"
                stroke={burnColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${Math.min(burnRate, 1) * 314} 314`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <Flame size={18} style={{ color: burnColor }} />
              <span className="text-sm font-bold">{(burnRate * 100).toFixed(0)}%</span>
            </div>
          </div>
          <p className="text-xs text-jfin-textSecondary mt-2">Burn Rate</p>
        </div>

        {/* Stats */}
        <div className="card">
          <p className="stat-label">Liquid Capital</p>
          <p className="stat-value text-lg">{formatCurrency(totalLiquidCapital, currencyCode)}</p>
          {runwayMonths != null && (
            <p className="text-xs text-jfin-danger mt-1">
              ~{runwayMonths} months runway
            </p>
          )}
        </div>

        <div className="card">
          <p className="stat-label">Monthly Income</p>
          <p className="text-lg font-bold text-jfin-success">{formatCurrency(monthlyIncome, currencyCode)}</p>
          <p className="text-xs text-jfin-textSecondary mt-1">
            From {recurring.filter((r) => !r.isExpense).length} sources
          </p>
        </div>

        <div className="card">
          <p className="stat-label">Net Monthly Flow</p>
          <p className={`text-lg font-bold flex items-center gap-1 ${netMonthlyFlow >= 0 ? "text-jfin-success" : "text-jfin-danger"}`}>
            {netMonthlyFlow >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            {formatCurrency(Math.abs(netMonthlyFlow), currencyCode)}
          </p>
          <p className="text-xs text-jfin-textSecondary mt-1">
            {netMonthlyFlow >= 0 ? "Surplus" : "Deficit"}/month
          </p>
        </div>
      </div>

      {/* Settings */}
      <div className="card">
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-3">Forecast Settings</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-jfin-textSecondary mb-1 block">Discretionary Spending (monthly)</label>
            <input
              type="number"
              value={discretionary || ""}
              onChange={(e) => setDiscretionary(parseFloat(e.target.value) || 0)}
              placeholder="0.00"
              className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500"
            />
          </div>
          <div>
            <label className="text-xs text-jfin-textSecondary mb-1 block">Projection Horizon</label>
            <div className="flex gap-2">
              {(["1m", "6m", "1y"] as Horizon[]).map((h) => (
                <button
                  key={h}
                  onClick={() => setHorizon(h)}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${
                    horizon === h
                      ? "bg-gold-500/20 text-gold-500 border border-gold-500/30"
                      : "bg-jfin-bg border border-jfin-border text-jfin-textSecondary"
                  }`}
                >
                  {h === "1m" ? "1 Month" : h === "6m" ? "6 Months" : "1 Year"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Projection Chart */}
      <div className="card">
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4">Monthly Projection</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={projectionData}>
            <XAxis dataKey="month" tick={{ fill: "#a0a0a0", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#a0a0a0", fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 12, color: "#fff" }}
              formatter={(v: number, name: string) => [formatCurrency(v, currencyCode), name]}
            />
            <Legend />
            <ReferenceLine y={0} stroke="#2a2a2a" />
            <Bar dataKey="income" name="Income" fill="#34c759" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expenses" name="Expenses" fill="#ff3b30" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Balance Projection */}
      <div className="card">
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4">Projected Balance</h3>
        <div className="space-y-2">
          {projectionData.map((p, i) => {
            const isNegative = p.balance < 0;
            return (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs text-jfin-textSecondary w-10">{p.month}</span>
                <div className="flex-1 h-6 bg-jfin-border rounded-full overflow-hidden relative">
                  <div
                    className={`h-full rounded-full transition-all ${isNegative ? "bg-jfin-danger" : "bg-gold-500"}`}
                    style={{
                      width: `${Math.min(100, Math.abs(p.balance) / (Math.max(...projectionData.map(d => Math.abs(d.balance))) || 1) * 100)}%`,
                    }}
                  />
                </div>
                <span className={`text-xs font-semibold w-24 text-right ${isNegative ? "text-jfin-danger" : ""}`}>
                  {formatCurrency(p.balance, currencyCode)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Flow Breakdown */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card">
          <h3 className="text-sm font-semibold text-jfin-textSecondary mb-3">Recurring Income</h3>
          <div className="space-y-2">
            {recurring.filter((r) => !r.isExpense).map((r) => (
              <div key={r.id} className="flex justify-between text-sm">
                <span>{r.name}</span>
                <span className="text-jfin-success">{formatCurrency(toMonthly(r.cost, r.frequency), currencyCode)}/mo</span>
              </div>
            ))}
            {recurring.filter((r) => !r.isExpense).length === 0 && (
              <p className="text-xs text-jfin-textSecondary">No recurring income</p>
            )}
          </div>
        </div>
        <div className="card">
          <h3 className="text-sm font-semibold text-jfin-textSecondary mb-3">Recurring Expenses</h3>
          <div className="space-y-2">
            {recurring.filter((r) => r.isExpense).map((r) => (
              <div key={r.id} className="flex justify-between text-sm">
                <span>{r.name}</span>
                <span className="text-jfin-danger">{formatCurrency(toMonthly(r.cost, r.frequency), currencyCode)}/mo</span>
              </div>
            ))}
            {recurring.filter((r) => r.isExpense).length === 0 && (
              <p className="text-xs text-jfin-textSecondary">No recurring expenses</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
