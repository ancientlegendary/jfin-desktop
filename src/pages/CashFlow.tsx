// ============================================================
// JFin Desktop — Cash Flow Page
// Ported from CashFlowView.swift + ExpensesContainerView.swift
// ============================================================

import { useEffect, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Search,
  TrendingUp,
  TrendingDown,
  Plus,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

import { DonutChart } from "../components/DonutChart";
import { AddTransactionModal } from "../components/AddTransactionModal";
import { useAppState } from "../hooks/useAppState";
import { getTransactions, getAccounts, deleteTransaction } from "../lib/database";
import { formatCurrency } from "../lib/currency";
import type { Transaction, Account } from "../lib/types";

type Tab = "revenue" | "expenses";
type TimeFilter = "day" | "month" | "all";

const CATEGORY_COLORS = [
  "#D4AF37", "#34c759", "#ff3b30", "#5856d6", "#ff9500",
  "#00c7be", "#ff2d55", "#af52de", "#64d2ff", "#ffd60a",
];

export function CashFlow() {
  const { activeProfile, currencyCode } = useAppState();
  const profileId = activeProfile?.id ?? null;

  const [tab, setTab] = useState<Tab>("expenses");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("month");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showAddTx, setShowAddTx] = useState(false);
  const [editTx, setEditTx] = useState<Transaction | null>(null);

  useEffect(() => { loadData(); }, [profileId]);

  async function loadData() {
    const [txns, accts] = await Promise.all([
      getTransactions(profileId, 500),
      getAccounts(profileId),
    ]);
    setTransactions(txns);
    setAccounts(accts);
  }

  // Filter transactions
  const now = new Date();
  const filtered = transactions.filter((t) => {
    const isCorrectType = tab === "expenses" ? t.isExpense : !t.isExpense;
    if (!isCorrectType) return false;

    if (timeFilter === "day") {
      return t.date.startsWith(now.toISOString().split("T")[0]);
    }
    if (timeFilter === "month") {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      return t.date >= monthStart;
    }
    return true;
  }).filter((t) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return t.note.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
    }
    return true;
  }).filter((t) => {
    if (selectedCategory) return t.category === selectedCategory;
    return true;
  });

  const total = filtered.reduce((s, t) => s + t.amount, 0);

  // Category breakdown for donut chart
  const categoryMap = new Map<string, number>();
  filtered.forEach((t) => {
    categoryMap.set(t.category, (categoryMap.get(t.category) ?? 0) + t.amount);
  });
  const chartSegments = Array.from(categoryMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([label, value], i) => ({
      label,
      value,
      color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
    }));

  // Monthly comparison for trend
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
  const currMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const prevTotal = transactions
    .filter((t) => (tab === "expenses" ? t.isExpense : !t.isExpense))
    .filter((t) => t.date >= prevMonthStart && t.date < currMonthStart)
    .reduce((s, t) => s + t.amount, 0);
  const trendPct = prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : 0;

  // Group by date
  const grouped = new Map<string, Transaction[]>();
  filtered.forEach((t) => {
    const key = t.date.split("T")[0];
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(t);
  });
  const sortedDates = Array.from(grouped.keys()).sort().reverse();

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Cash Flow</h2>
        <button onClick={() => setShowAddTx(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Transaction
        </button>
      </div>

      {/* Tab Switcher */}
      <div className="flex gap-2">
        {(["expenses", "revenue"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => { setTab(t); setSelectedCategory(null); }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              tab === t
                ? t === "expenses"
                  ? "bg-red-500/20 text-red-400 border border-red-500/30"
                  : "bg-green-500/20 text-green-400 border border-green-500/30"
                : "bg-jfin-card border border-jfin-border text-jfin-textSecondary"
            }`}
          >
            {t === "expenses" ? "Expenses" : "Revenue"}
          </button>
        ))}
        <div className="flex-1" />
        {/* Time Filters */}
        {(["day", "month", "all"] as TimeFilter[]).map((tf) => (
          <button
            key={tf}
            onClick={() => setTimeFilter(tf)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              timeFilter === tf
                ? "bg-gold-500/20 text-gold-500"
                : "text-jfin-textSecondary hover:text-white"
            }`}
          >
            {tf === "day" ? "Today" : tf === "month" ? "Month" : "All"}
          </button>
        ))}
        <button
          onClick={() => setShowSearch(!showSearch)}
          className="p-2 rounded-lg hover:bg-white/5 text-jfin-textSecondary"
        >
          <Search size={16} />
        </button>
      </div>

      {showSearch && (
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search transactions..."
          className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500"
          autoFocus
        />
      )}

      {/* Summary + Chart */}
      <div className="grid grid-cols-5 gap-4">
        {/* Donut Chart */}
        <div className="col-span-2 card flex flex-col items-center justify-center py-6">
          <DonutChart
            segments={chartSegments}
            centerValue={formatCurrency(total, currencyCode)}
            centerLabel={tab === "expenses" ? "Total Spent" : "Total Earned"}
            selectedIndex={selectedCategory ? chartSegments.findIndex((s) => s.label === selectedCategory) : null}
            onSegmentClick={(i) => {
              const cat = chartSegments[i]?.label;
              setSelectedCategory(selectedCategory === cat ? null : cat);
            }}
          />
          {trendPct !== 0 && timeFilter === "month" && (
            <div className={`flex items-center gap-1 mt-3 text-sm ${
              (tab === "expenses" ? trendPct > 0 : trendPct < 0)
                ? "text-jfin-danger" : "text-jfin-success"
            }`}>
              {trendPct > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {Math.abs(trendPct).toFixed(1)}% vs last month
            </div>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="col-span-3 card">
          <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4">By Category</h3>
          <div className="space-y-3">
            {chartSegments.map((seg, i) => (
              <button
                key={seg.label}
                onClick={() => setSelectedCategory(selectedCategory === seg.label ? null : seg.label)}
                className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors ${
                  selectedCategory === seg.label ? "bg-white/5" : "hover:bg-white/5"
                }`}
              >
                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                <span className="text-sm flex-1 text-left">{seg.label}</span>
                <span className="text-sm font-semibold">{formatCurrency(seg.value, currencyCode)}</span>
                <span className="text-xs text-jfin-textSecondary w-12 text-right">
                  {total > 0 ? ((seg.value / total) * 100).toFixed(0) : 0}%
                </span>
              </button>
            ))}
            {chartSegments.length === 0 && (
              <p className="text-sm text-jfin-textSecondary">No transactions for this period</p>
            )}
          </div>
        </div>
      </div>

      {/* Transaction List by Date */}
      <div className="space-y-4">
        {sortedDates.map((dateKey) => {
          const dayTxns = grouped.get(dateKey)!;
          const dayTotal = dayTxns.reduce((s, t) => s + t.amount, 0);
          const dateLabel = new Date(dateKey + "T12:00:00").toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
          });

          return (
            <div key={dateKey}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-jfin-textSecondary font-medium">{dateLabel}</span>
                <span className="text-xs font-semibold">{formatCurrency(dayTotal, currencyCode)}</span>
              </div>
              <div className="card space-y-1 p-3">
                {dayTxns.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { setEditTx(t); setShowAddTx(true); }}
                    className="w-full flex items-center justify-between py-2 px-2 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{t.emoji}</span>
                      <div className="text-left">
                        <p className="text-sm font-medium">{t.note || t.category}</p>
                        <p className="text-xs text-jfin-textSecondary">{t.category}</p>
                      </div>
                    </div>
                    <span className={`text-sm font-semibold ${
                      t.isExpense ? "text-jfin-danger" : "text-jfin-success"
                    }`}>
                      {t.isExpense ? "-" : "+"}{formatCurrency(t.amount, currencyCode)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        {sortedDates.length === 0 && (
          <div className="card text-center py-8 text-jfin-textSecondary text-sm">
            No transactions found
          </div>
        )}
      </div>

      <AddTransactionModal
        isOpen={showAddTx}
        onClose={() => { setShowAddTx(false); setEditTx(null); }}
        editTransaction={editTx}
        onSaved={loadData}
      />
    </div>
  );
}
