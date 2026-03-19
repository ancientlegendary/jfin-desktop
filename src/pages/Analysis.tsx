// ============================================================
// JFin Desktop — Analysis Page
// Ported from AnalysisView.swift
// ============================================================

import { useEffect, useState } from "react";
import {
  Activity, AlertTriangle, TrendingUp, TrendingDown, Calendar,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line,
} from "recharts";

import { DonutChart } from "../components/DonutChart";
import { useAppState } from "../hooks/useAppState";
import { getTransactions, getRecurringItems, getCategories } from "../lib/database";
import { formatCurrency } from "../lib/currency";
import type { Transaction, RecurringItem } from "../lib/types";

type TimeRange = "month" | "ytd" | "1y" | "all";

const COLORS = ["#D4AF37", "#34c759", "#ff3b30", "#5856d6", "#ff9500", "#00c7be", "#ff2d55", "#af52de", "#64d2ff", "#ffd60a"];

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

export function Analysis() {
  const { activeProfile, currencyCode } = useAppState();
  const profileId = activeProfile?.id ?? null;

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [recurring, setRecurring] = useState<RecurringItem[]>([]);
  const [timeRange, setTimeRange] = useState<TimeRange>("month");

  useEffect(() => { loadData(); }, [profileId]);

  async function loadData() {
    const [txns, recs] = await Promise.all([
      getTransactions(profileId, 1000),
      getRecurringItems(profileId),
    ]);
    setTransactions(txns);
    setRecurring(recs);
  }

  const now = new Date();
  const filterDate = (() => {
    switch (timeRange) {
      case "month": return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      case "ytd": return new Date(now.getFullYear(), 0, 1).toISOString();
      case "1y": { const d = new Date(); d.setFullYear(d.getFullYear() - 1); return d.toISOString(); }
      default: return "1970-01-01";
    }
  })();

  const filtered = transactions.filter((t) => t.date >= filterDate);
  const income = filtered.filter((t) => !t.isExpense).reduce((s, t) => s + t.amount, 0);
  const expenses = filtered.filter((t) => t.isExpense).reduce((s, t) => s + t.amount, 0);
  const netIncome = income - expenses;
  const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;

  // Category breakdown
  const catMap = new Map<string, { amount: number; emoji: string }>();
  filtered.filter((t) => t.isExpense).forEach((t) => {
    const prev = catMap.get(t.category) ?? { amount: 0, emoji: t.emoji };
    catMap.set(t.category, { amount: prev.amount + t.amount, emoji: t.emoji });
  });
  const catBreakdown = Array.from(catMap.entries())
    .map(([name, { amount, emoji }]) => ({ name, amount, emoji }))
    .sort((a, b) => b.amount - a.amount);

  const chartSegments = catBreakdown.map((c, i) => ({
    label: c.name, value: c.amount, color: COLORS[i % COLORS.length],
  }));

  // Anomaly detection (spending spikes vs prev month)
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
  const currMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const prevMonthEnd = currMonthStart;

  const prevCatMap = new Map<string, number>();
  transactions.filter((t) => t.isExpense && t.date >= prevMonthStart && t.date < prevMonthEnd)
    .forEach((t) => prevCatMap.set(t.category, (prevCatMap.get(t.category) ?? 0) + t.amount));

  const currCatMap = new Map<string, number>();
  transactions.filter((t) => t.isExpense && t.date >= currMonthStart)
    .forEach((t) => currCatMap.set(t.category, (currCatMap.get(t.category) ?? 0) + t.amount));

  const anomalies = Array.from(currCatMap.entries())
    .filter(([cat, amt]) => amt > 50 && amt > (prevCatMap.get(cat) ?? 0) * 1.1)
    .map(([cat, amt]) => ({
      category: cat,
      current: amt,
      previous: prevCatMap.get(cat) ?? 0,
      increase: prevCatMap.get(cat) ? ((amt - (prevCatMap.get(cat) ?? 0)) / (prevCatMap.get(cat) ?? 1)) * 100 : 100,
    }))
    .sort((a, b) => b.increase - a.increase);

  // 6-month trend
  const trendData = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (5 - i));
    const mStart = new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
    const mEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1).toISOString();
    const mTxns = transactions.filter((t) => t.date >= mStart && t.date < mEnd);
    return {
      month: d.toLocaleDateString("en-US", { month: "short" }),
      income: mTxns.filter((t) => !t.isExpense).reduce((s, t) => s + t.amount, 0),
      expenses: mTxns.filter((t) => t.isExpense).reduce((s, t) => s + t.amount, 0),
    };
  });

  // Recurring summary
  const recurringIncome = recurring.filter((r) => !r.isExpense).reduce((s, r) => s + toMonthly(r.cost, r.frequency), 0);
  const recurringExpenses = recurring.filter((r) => r.isExpense).reduce((s, r) => s + toMonthly(r.cost, r.frequency), 0);

  // Upcoming bills
  const in30Days = new Date(now.getTime() + 30 * 86400000).toISOString();
  const upcomingBills = recurring
    .filter((r) => r.isExpense && r.renewalDate <= in30Days)
    .sort((a, b) => a.renewalDate.localeCompare(b.renewalDate));

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Analysis</h2>
        <div className="flex gap-1">
          {(["month", "ytd", "1y", "all"] as TimeRange[]).map((tr) => (
            <button key={tr} onClick={() => setTimeRange(tr)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${timeRange === tr ? "bg-gold-500/20 text-gold-500" : "text-jfin-textSecondary hover:text-white"}`}>
              {tr === "month" ? "Month" : tr === "ytd" ? "YTD" : tr === "1y" ? "1 Year" : "All"}
            </button>
          ))}
        </div>
      </div>

      {/* Financial Pulse */}
      <div className="card">
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4 flex items-center gap-2">
          <Activity size={16} /> Financial Pulse
        </h3>
        <div className="grid grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-jfin-textSecondary">Income</p>
            <p className="text-lg font-bold text-jfin-success">{formatCurrency(income, currencyCode)}</p>
            <div className="h-1.5 bg-jfin-border rounded-full mt-2">
              <div className="h-full bg-jfin-success rounded-full" style={{ width: "100%" }} />
            </div>
          </div>
          <div>
            <p className="text-xs text-jfin-textSecondary">Expenses</p>
            <p className="text-lg font-bold text-jfin-danger">{formatCurrency(expenses, currencyCode)}</p>
            <div className="h-1.5 bg-jfin-border rounded-full mt-2">
              <div className="h-full bg-jfin-danger rounded-full" style={{ width: `${income > 0 ? Math.min(100, (expenses / income) * 100) : 0}%` }} />
            </div>
          </div>
          <div>
            <p className="text-xs text-jfin-textSecondary">Net Income</p>
            <p className={`text-lg font-bold ${netIncome >= 0 ? "text-jfin-success" : "text-jfin-danger"}`}>
              {formatCurrency(netIncome, currencyCode)}
            </p>
          </div>
          <div>
            <p className="text-xs text-jfin-textSecondary">Savings Rate</p>
            <p className={`text-lg font-bold ${savingsRate >= 20 ? "text-jfin-success" : savingsRate >= 0 ? "text-gold-500" : "text-jfin-danger"}`}>
              {savingsRate.toFixed(1)}%
            </p>
          </div>
        </div>
      </div>

      {/* Spending Spikes */}
      {anomalies.length > 0 && (
        <div className="card border-orange-500/20">
          <h3 className="text-sm font-semibold text-orange-400 mb-3 flex items-center gap-2">
            <AlertTriangle size={16} /> Spending Spikes
          </h3>
          <div className="space-y-2">
            {anomalies.slice(0, 5).map((a) => (
              <div key={a.category} className="flex items-center justify-between bg-orange-500/5 rounded-lg px-3 py-2">
                <span className="text-sm">{a.category}</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-jfin-textSecondary">{formatCurrency(a.previous, currencyCode)} → {formatCurrency(a.current, currencyCode)}</span>
                  <span className="text-xs font-semibold text-orange-400">+{a.increase.toFixed(0)}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6-Month Trend + Category Breakdown */}
      <div className="grid grid-cols-5 gap-4">
        <div className="col-span-3 card">
          <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4">6-Month Cash Flow Trend</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={trendData}>
              <XAxis dataKey="month" tick={{ fill: "#a0a0a0", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#a0a0a0", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 12, color: "#fff" }}
                formatter={(v: number, n: string) => [formatCurrency(v, currencyCode), n]} />
              <Bar dataKey="income" name="Income" fill="#34c759" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill="#ff3b30" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="col-span-2 card flex flex-col items-center justify-center py-4">
          <h3 className="text-sm font-semibold text-jfin-textSecondary mb-3">Expense Composition</h3>
          <DonutChart
            segments={chartSegments}
            size={160}
            centerValue={formatCurrency(expenses, currencyCode)}
            centerLabel="Total"
          />
        </div>
      </div>

      {/* Category Table */}
      <div className="card">
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-3">Category Breakdown</h3>
        <div className="space-y-2">
          {catBreakdown.slice(0, 12).map((c, i) => (
            <div key={c.name} className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
              <span className="text-sm flex-1">{c.emoji} {c.name}</span>
              <span className="text-sm font-semibold">{formatCurrency(c.amount, currencyCode)}</span>
              <span className="text-xs text-jfin-textSecondary w-12 text-right">
                {expenses > 0 ? ((c.amount / expenses) * 100).toFixed(0) : 0}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Recurring Summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card">
          <h3 className="text-sm font-semibold text-jfin-textSecondary mb-3">Recurring Summary (Monthly)</h3>
          <div className="flex justify-between mb-3">
            <div>
              <p className="text-xs text-jfin-textSecondary">Income</p>
              <p className="text-lg font-bold text-jfin-success">{formatCurrency(recurringIncome, currencyCode)}</p>
            </div>
            <div>
              <p className="text-xs text-jfin-textSecondary">Expenses</p>
              <p className="text-lg font-bold text-jfin-danger">{formatCurrency(recurringExpenses, currencyCode)}</p>
            </div>
            <div>
              <p className="text-xs text-jfin-textSecondary">Net</p>
              <p className={`text-lg font-bold ${recurringIncome - recurringExpenses >= 0 ? "text-jfin-success" : "text-jfin-danger"}`}>
                {formatCurrency(recurringIncome - recurringExpenses, currencyCode)}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="text-sm font-semibold text-jfin-textSecondary mb-3 flex items-center gap-2">
            <Calendar size={14} /> Upcoming Bills ({upcomingBills.length})
          </h3>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {upcomingBills.map((b) => (
              <div key={b.id} className="flex justify-between text-sm">
                <span>{b.name}</span>
                <span className="text-jfin-danger">{formatCurrency(b.cost, currencyCode)}</span>
              </div>
            ))}
            {upcomingBills.length === 0 && (
              <p className="text-xs text-jfin-textSecondary">No upcoming bills</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
