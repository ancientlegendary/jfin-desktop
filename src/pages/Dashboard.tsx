// ============================================================
// JFin Desktop — Dashboard Page
// Ported from DashboardView.swift
// ============================================================

import { useEffect, useState } from "react";
import {
  Wallet,
  ArrowDownCircle,
  ArrowUpCircle,
  Activity,
  Plus,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { StatCard } from "../components/StatCard";
import { AddTransactionModal } from "../components/AddTransactionModal";
import { useAppState } from "../hooks/useAppState";
import { getAccounts, getTransactions } from "../lib/database";
import { formatCurrency } from "../lib/currency";
import type { Account, Transaction } from "../lib/types";

export function Dashboard() {
  const { activeProfile, currencyCode } = useAppState();
  const profileId = activeProfile?.id ?? null;

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddTx, setShowAddTx] = useState(false);

  useEffect(() => {
    loadData();
  }, [profileId]);

  async function loadData() {
    setLoading(true);
    try {
      const [accts, txns] = await Promise.all([
        getAccounts(profileId),
        getTransactions(profileId, 100),
      ]);
      setAccounts(accts);
      setTransactions(txns);
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    }
    setLoading(false);
  }

  // Compute summary
  const totalBalance = accounts.reduce((sum, a) => {
    if (a.category === "Liability") return sum - a.baseCapital;
    return sum + a.baseCapital;
  }, 0);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const monthTxns = transactions.filter((t) => t.date >= monthStart);
  const totalIncome = monthTxns
    .filter((t) => !t.isExpense)
    .reduce((s, t) => s + t.amount, 0);
  const totalExpenses = monthTxns
    .filter((t) => t.isExpense)
    .reduce((s, t) => s + t.amount, 0);
  const netCashFlow = totalIncome - totalExpenses;

  // Chart data: running balance over last 30 days
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000).toISOString();
  const recentTxns = transactions
    .filter((t) => t.date >= thirtyDaysAgo)
    .sort((a, b) => a.date.localeCompare(b.date));

  let runningBalance = totalBalance;
  // Walk backwards to find starting balance
  for (const t of [...recentTxns].reverse()) {
    runningBalance += t.isExpense ? t.amount : -t.amount;
  }

  const chartData: { date: string; balance: number }[] = [];
  let bal = runningBalance;
  for (const t of recentTxns) {
    bal += t.isExpense ? -t.amount : t.amount;
    const label = new Date(t.date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    chartData.push({ date: label, balance: Math.round(bal * 100) / 100 });
  }

  // Recent transactions (last 10)
  const recentList = transactions.slice(0, 10);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gold-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <p className="text-sm text-jfin-textSecondary mt-1">
          {now.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </p>
        </div>
        <button onClick={() => setShowAddTx(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Transaction
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Total Balance"
          value={formatCurrency(totalBalance, currencyCode)}
          icon={<Wallet size={18} />}
        />
        <StatCard
          label="Income (This Month)"
          value={formatCurrency(totalIncome, currencyCode)}
          trend="up"
          icon={<ArrowDownCircle size={18} />}
        />
        <StatCard
          label="Expenses (This Month)"
          value={formatCurrency(totalExpenses, currencyCode)}
          trend="down"
          icon={<ArrowUpCircle size={18} />}
        />
        <StatCard
          label="Net Cash Flow"
          value={formatCurrency(netCashFlow, currencyCode)}
          trend={netCashFlow >= 0 ? "up" : "down"}
          icon={<Activity size={18} />}
        />
      </div>

      {/* Balance chart + recent transactions side-by-side */}
      <div className="grid grid-cols-5 gap-4">
        {/* Chart */}
        <div className="col-span-3 card">
          <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4">
            Balance Trend (30 Days)
          </h3>
          {chartData.length > 1 ? (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="balGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  tick={{ fill: "#a0a0a0", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#a0a0a0", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    `$${(v / 1000).toFixed(0)}k`
                  }
                />
                <Tooltip
                  contentStyle={{
                    background: "#1a1a1a",
                    border: "1px solid #2a2a2a",
                    borderRadius: "12px",
                    color: "#fff",
                  }}
                  formatter={(value: number) => [
                    formatCurrency(value, currencyCode),
                    "Balance",
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="balance"
                  stroke="#D4AF37"
                  fill="url(#balGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-jfin-textSecondary text-sm">
              Add transactions to see your balance trend
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="col-span-2 card max-h-[340px] overflow-y-auto">
          <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4">
            Recent Transactions
          </h3>
          {recentList.length === 0 ? (
            <p className="text-sm text-jfin-textSecondary">
              No transactions yet
            </p>
          ) : (
            <div className="space-y-3">
              {recentList.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between py-1"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{t.emoji}</span>
                    <div>
                      <p className="text-sm font-medium">
                        {t.note || t.category}
                      </p>
                      <p className="text-xs text-jfin-textSecondary">
                        {t.category} &middot;{" "}
                        {new Date(t.date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      t.isExpense ? "text-jfin-danger" : "text-jfin-success"
                    }`}
                  >
                    {t.isExpense ? "-" : "+"}
                    {formatCurrency(t.amount, currencyCode)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Accounts Grid */}
      <div>
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-3">
          Accounts ({accounts.length})
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {accounts.map((a) => (
            <div key={a.id} className="card flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold"
                style={{ backgroundColor: a.colorHex + "22", color: a.colorHex }}
              >
                {a.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{a.name}</p>
                <p className="text-xs text-jfin-textSecondary">{a.type}</p>
              </div>
              <span className="text-sm font-semibold">
                {formatCurrency(a.baseCapital, currencyCode)}
              </span>
            </div>
          ))}
          {accounts.length === 0 && (
            <p className="text-sm text-jfin-textSecondary col-span-3">
              No accounts yet — add one to get started
            </p>
          )}
        </div>
      </div>

      <AddTransactionModal
        isOpen={showAddTx}
        onClose={() => setShowAddTx(false)}
        onSaved={loadData}
      />
    </div>
  );
}
