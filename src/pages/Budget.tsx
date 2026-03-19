// ============================================================
// JFin Desktop — Budget Page
// Ported from BudgetView.swift + BudgetViewModel.swift
// ============================================================

import { useEffect, useState } from "react";
import { Target, TrendingUp, AlertCircle } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";

import { useAppState } from "../hooks/useAppState";
import { getTransactions, getCategories, getRecurringItems, getSavingsGoals } from "../lib/database";
import { formatCurrency } from "../lib/currency";
import type { Transaction, UserCategory, RecurringItem, SavingsGoal } from "../lib/types";

export function Budget() {
  const { activeProfile, currencyCode } = useAppState();
  const profileId = activeProfile?.id ?? null;

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<UserCategory[]>([]);
  const [recurring, setRecurring] = useState<RecurringItem[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [customBudget, setCustomBudget] = useState<number | null>(null);
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  useEffect(() => { loadData(); }, [profileId]);

  async function loadData() {
    const [txns, cats, recs, gls] = await Promise.all([
      getTransactions(profileId, 500),
      getCategories(profileId),
      getRecurringItems(profileId),
      getSavingsGoals(profileId),
    ]);
    setTransactions(txns);
    setCategories(cats);
    setRecurring(recs);
    setGoals(gls);
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const monthTxns = transactions.filter((t) => t.date >= monthStart);

  const monthlyIncome = monthTxns.filter((t) => !t.isExpense).reduce((s, t) => s + t.amount, 0);
  const monthlyExpenses = monthTxns
    .filter((t) => t.isExpense && t.category !== "Transfer" && t.category !== "Debt Repayment")
    .reduce((s, t) => s + t.amount, 0);

  const effectiveBudget = customBudget ?? monthlyIncome;
  const spentPercent = effectiveBudget > 0 ? Math.min(1.5, monthlyExpenses / effectiveBudget) : 0;
  const remaining = effectiveBudget - monthlyExpenses;

  // Category spending breakdown
  const catSpending = new Map<string, number>();
  monthTxns.filter((t) => t.isExpense).forEach((t) => {
    catSpending.set(t.category, (catSpending.get(t.category) ?? 0) + t.amount);
  });

  const catData = categories
    .filter((c) => c.isExpense)
    .map((c) => ({
      ...c,
      spent: catSpending.get(c.name) ?? 0,
      percent: c.budgetLimit > 0 ? ((catSpending.get(c.name) ?? 0) / c.budgetLimit) : 0,
    }))
    .filter((c) => c.spent > 0 || c.budgetLimit > 0)
    .sort((a, b) => b.spent - a.spent);

  // Weekly spending chart (last 7 days)
  const weekData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().split("T")[0];
    const total = monthTxns
      .filter((t) => t.isExpense && t.date.startsWith(key))
      .reduce((s, t) => s + t.amount, 0);
    return {
      day: d.toLocaleDateString("en-US", { weekday: "short" }),
      amount: total,
    };
  });

  // Upcoming bills (next 14 days)
  const in14Days = new Date(now.getTime() + 14 * 86400000).toISOString();
  const upcomingBills = recurring
    .filter((r) => r.isExpense && r.renewalDate >= now.toISOString() && r.renewalDate <= in14Days)
    .sort((a, b) => a.renewalDate.localeCompare(b.renewalDate));

  // Budget ring color
  const ringColor = spentPercent > 1 ? "#ff3b30" : spentPercent > 0.8 ? "#ff9500" : "#D4AF37";

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <h2 className="text-2xl font-bold">Budget</h2>

      {/* Hero: Budget Ring + Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card flex flex-col items-center justify-center py-6">
          <div className="relative w-36 h-36">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle cx="60" cy="60" r="50" fill="none" stroke="#2a2a2a" strokeWidth="10" />
              <circle
                cx="60" cy="60" r="50" fill="none"
                stroke={ringColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${Math.min(spentPercent, 1) * 314} 314`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold">{(spentPercent * 100).toFixed(0)}%</span>
              <span className="text-xs text-jfin-textSecondary">used</span>
            </div>
          </div>
          <p className="text-xs text-jfin-textSecondary mt-2">
            {now.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </p>
        </div>

        <div className="space-y-3">
          <div className="card">
            <p className="stat-label">Budget</p>
            <p className="stat-value text-lg">{formatCurrency(effectiveBudget, currencyCode)}</p>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => setCustomBudget(null)}
                className={`text-xs px-2 py-1 rounded-lg ${!customBudget ? "bg-gold-500/20 text-gold-500" : "text-jfin-textSecondary"}`}
              >
                Auto
              </button>
              <input
                type="number"
                placeholder="Custom"
                className="text-xs bg-jfin-bg border border-jfin-border rounded-lg px-2 py-1 w-24 focus:outline-none focus:border-gold-500"
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setCustomBudget(isNaN(v) ? null : v);
                }}
              />
            </div>
          </div>
          <div className="card">
            <p className="stat-label">Spent</p>
            <p className="text-lg font-bold text-jfin-danger">{formatCurrency(monthlyExpenses, currencyCode)}</p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="card">
            <p className="stat-label">Remaining</p>
            <p className={`text-lg font-bold ${remaining >= 0 ? "text-jfin-success" : "text-jfin-danger"}`}>
              {formatCurrency(remaining, currencyCode)}
            </p>
          </div>
          <div className="card">
            <p className="stat-label">Income</p>
            <p className="text-lg font-bold text-jfin-success">{formatCurrency(monthlyIncome, currencyCode)}</p>
          </div>
        </div>
      </div>

      {/* Weekly Spending Chart */}
      <div className="card">
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4">Weekly Spending</h3>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={weekData}>
            <XAxis dataKey="day" tick={{ fill: "#a0a0a0", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#a0a0a0", fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 12, color: "#fff" }}
              formatter={(v: number) => [formatCurrency(v, currencyCode), "Spent"]}
            />
            <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
              {weekData.map((_, i) => (
                <Cell key={i} fill={i === weekData.length - 1 ? "#D4AF37" : "#2a2a2a"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Category Budgets */}
      <div className="card">
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4">Category Breakdown</h3>
        <div className="space-y-3">
          {catData.map((c) => {
            const barPercent = c.budgetLimit > 0 ? Math.min(1, c.spent / c.budgetLimit) : (c.spent > 0 ? 1 : 0);
            const barColor = c.percent > 1 ? "#ff3b30" : c.percent > 0.8 ? "#ff9500" : "#34c759";
            const isExpanded = expandedCat === c.name;

            return (
              <div key={c.id}>
                <button
                  onClick={() => setExpandedCat(isExpanded ? null : c.name)}
                  className="w-full"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm">
                      {c.emoji} {c.name}
                    </span>
                    <span className="text-xs text-jfin-textSecondary">
                      {formatCurrency(c.spent, currencyCode)}
                      {c.budgetLimit > 0 && ` / ${formatCurrency(c.budgetLimit, currencyCode)}`}
                    </span>
                  </div>
                  <div className="h-2 bg-jfin-border rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${barPercent * 100}%`, backgroundColor: barColor }}
                    />
                  </div>
                </button>
                {isExpanded && (
                  <div className="mt-2 ml-6 space-y-1">
                    {monthTxns
                      .filter((t) => t.isExpense && t.category === c.name)
                      .slice(0, 5)
                      .map((t) => (
                        <div key={t.id} className="flex justify-between text-xs text-jfin-textSecondary">
                          <span>{t.note || t.category}</span>
                          <span>{formatCurrency(t.amount, currencyCode)}</span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
          {catData.length === 0 && (
            <p className="text-sm text-jfin-textSecondary">No spending categories this month</p>
          )}
        </div>
      </div>

      {/* Upcoming Bills */}
      {upcomingBills.length > 0 && (
        <div className="card">
          <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4">Upcoming Bills</h3>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {upcomingBills.map((bill) => {
              const daysUntil = Math.ceil(
                (new Date(bill.renewalDate).getTime() - now.getTime()) / 86400000
              );
              return (
                <div
                  key={bill.id}
                  className={`shrink-0 w-40 p-3 rounded-xl border ${
                    daysUntil <= 3
                      ? "border-red-500/30 bg-red-500/10"
                      : "border-jfin-border bg-jfin-bg"
                  }`}
                >
                  <p className="text-sm font-semibold truncate">{bill.name}</p>
                  <p className="text-lg font-bold mt-1">{formatCurrency(bill.cost, currencyCode)}</p>
                  <p className="text-xs text-jfin-textSecondary mt-1">
                    {daysUntil === 0 ? "Due today" : daysUntil === 1 ? "Due tomorrow" : `In ${daysUntil} days`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Savings Goals */}
      {goals.length > 0 && (
        <div className="card">
          <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4 flex items-center gap-2">
            <Target size={16} /> Savings Goals
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {goals.map((g) => {
              const progress = g.targetAmount > 0 ? g.currentAmount / g.targetAmount : 0;
              return (
                <div key={g.id} className="bg-jfin-bg border border-jfin-border rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">{g.emoji}</span>
                    <span className="text-sm font-semibold">{g.name}</span>
                  </div>
                  <div className="h-2 bg-jfin-border rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full bg-gold-500 rounded-full transition-all"
                      style={{ width: `${Math.min(progress * 100, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-jfin-textSecondary">
                    <span>{formatCurrency(g.currentAmount, currencyCode)}</span>
                    <span>{formatCurrency(g.targetAmount, currencyCode)}</span>
                  </div>
                  {g.deadline && (
                    <p className="text-xs text-jfin-textSecondary mt-1">
                      Due {new Date(g.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
