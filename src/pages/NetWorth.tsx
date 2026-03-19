// ============================================================
// JFin Desktop — Net Worth Page
// Ported from AssetsView.swift + LiabilitiesView.swift
// ============================================================

import { useEffect, useState } from "react";
import { Plus, Search, Trash2, Star, ArrowUpDown } from "lucide-react";

import { DonutChart } from "../components/DonutChart";
import { AddAccountModal } from "../components/AddAccountModal";
import { useAppState } from "../hooks/useAppState";
import { getAccounts, getTransactions, deleteAccount } from "../lib/database";
import { formatCurrency } from "../lib/currency";
import type { Account, Transaction } from "../lib/types";

type View = "assets" | "liabilities";
type Filter = "all" | "liquid" | "fixed";

export function NetWorth() {
  const { activeProfile, currencyCode } = useAppState();
  const profileId = activeProfile?.id ?? null;

  const [view, setView] = useState<View>("assets");
  const [filter, setFilter] = useState<Filter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [selectedChartIdx, setSelectedChartIdx] = useState<number | null>(null);

  useEffect(() => { loadData(); }, [profileId]);

  async function loadData() {
    const accts = await getAccounts(profileId);
    setAccounts(accts);
  }

  const assets = accounts.filter((a) => a.category !== "Liability");
  const liabilities = accounts.filter((a) => a.category === "Liability");
  const totalAssets = assets.reduce((s, a) => s + a.baseCapital, 0);
  const totalLiabilities = liabilities.reduce((s, a) => s + a.baseCapital, 0);
  const netWorth = totalAssets - totalLiabilities;

  const currentAccounts = view === "assets" ? assets : liabilities;

  const filteredAccounts = currentAccounts
    .filter((a) => {
      if (filter === "liquid") return a.isLiquid;
      if (filter === "fixed") return !a.isLiquid;
      return true;
    })
    .filter((a) => {
      if (searchQuery) return a.name.toLowerCase().includes(searchQuery.toLowerCase());
      return true;
    });

  // Chart segments
  const liquidTotal = currentAccounts.filter((a) => a.isLiquid).reduce((s, a) => s + a.baseCapital, 0);
  const fixedTotal = currentAccounts.filter((a) => !a.isLiquid).reduce((s, a) => s + a.baseCapital, 0);

  const chartSegments = view === "assets"
    ? [
        { label: "Liquid", value: liquidTotal, color: "#34c759" },
        { label: "Fixed", value: fixedTotal, color: "#5856d6" },
      ]
    : [
        { label: "Revolving", value: liquidTotal, color: "#ff9500" },
        { label: "Fixed", value: fixedTotal, color: "#ff3b30" },
      ];

  async function handleDelete(id: string) {
    await deleteAccount(id);
    loadData();
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Net Worth</h2>
          <p className={`text-lg font-semibold mt-1 ${netWorth >= 0 ? "text-jfin-success" : "text-jfin-danger"}`}>
            {formatCurrency(netWorth, currencyCode)}
          </p>
        </div>
        <button onClick={() => setShowAddAccount(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Account
        </button>
      </div>

      {/* Net Worth Bar */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-jfin-textSecondary">Assets vs Liabilities</span>
        </div>
        <div className="flex gap-1 h-4 rounded-full overflow-hidden bg-jfin-border">
          {totalAssets + totalLiabilities > 0 && (
            <>
              <div
                className="bg-jfin-success rounded-l-full transition-all"
                style={{ width: `${(totalAssets / (totalAssets + totalLiabilities)) * 100}%` }}
              />
              <div
                className="bg-jfin-danger rounded-r-full transition-all"
                style={{ width: `${(totalLiabilities / (totalAssets + totalLiabilities)) * 100}%` }}
              />
            </>
          )}
        </div>
        <div className="flex justify-between mt-2 text-xs">
          <span className="text-jfin-success">Assets: {formatCurrency(totalAssets, currencyCode)}</span>
          <span className="text-jfin-danger">Liabilities: {formatCurrency(totalLiabilities, currencyCode)}</span>
        </div>
      </div>

      {/* View Switcher + Filters */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => { setView("assets"); setFilter("all"); setSelectedChartIdx(null); }}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            view === "assets"
              ? "bg-green-500/20 text-green-400 border border-green-500/30"
              : "bg-jfin-card border border-jfin-border text-jfin-textSecondary"
          }`}
        >
          Assets ({assets.length})
        </button>
        <button
          onClick={() => { setView("liabilities"); setFilter("all"); setSelectedChartIdx(null); }}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            view === "liabilities"
              ? "bg-red-500/20 text-red-400 border border-red-500/30"
              : "bg-jfin-card border border-jfin-border text-jfin-textSecondary"
          }`}
        >
          Liabilities ({liabilities.length})
        </button>

        <div className="flex-1" />

        {(["all", "liquid", "fixed"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === f ? "bg-gold-500/20 text-gold-500" : "text-jfin-textSecondary hover:text-white"
            }`}
          >
            {f === "all" ? "All" : f === "liquid" ? "Liquid" : "Fixed"}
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
          placeholder="Search accounts..."
          className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500"
          autoFocus
        />
      )}

      {/* Chart + Accounts */}
      <div className="grid grid-cols-5 gap-4">
        {/* Donut */}
        <div className="col-span-2 card flex flex-col items-center justify-center py-6">
          <DonutChart
            segments={chartSegments}
            centerValue={formatCurrency(
              currentAccounts.reduce((s, a) => s + a.baseCapital, 0),
              currencyCode
            )}
            centerLabel={view === "assets" ? "Total Assets" : "Total Debt"}
            selectedIndex={selectedChartIdx}
            onSegmentClick={(i) => {
              if (selectedChartIdx === i) {
                setSelectedChartIdx(null);
                setFilter("all");
              } else {
                setSelectedChartIdx(i);
                setFilter(i === 0 ? "liquid" : "fixed");
              }
            }}
          />
        </div>

        {/* Account List */}
        <div className="col-span-3 space-y-2">
          {filteredAccounts.map((a) => (
            <div
              key={a.id}
              className="card flex items-center gap-3 group"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0"
                style={{ backgroundColor: a.colorHex + "22", color: a.colorHex }}
              >
                {a.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">{a.name}</p>
                  {a.isDefault && <Star size={12} className="text-gold-500 fill-gold-500" />}
                </div>
                <p className="text-xs text-jfin-textSecondary">
                  {a.type} &middot; {a.isLiquid ? "Liquid" : "Fixed"}
                  {a.interestRate ? ` &middot; ${a.interestRate}% APR` : ""}
                </p>
              </div>
              <span className={`text-sm font-semibold ${
                view === "liabilities" ? "text-jfin-danger" : ""
              }`}>
                {view === "liabilities" && "-"}{formatCurrency(a.baseCapital, currencyCode)}
              </span>
              <button
                onClick={() => handleDelete(a.id)}
                className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-500/20 text-jfin-textSecondary hover:text-red-400 transition-all"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {filteredAccounts.length === 0 && (
            <div className="card text-center py-8 text-jfin-textSecondary text-sm">
              No {view} found
            </div>
          )}
        </div>
      </div>

      <AddAccountModal isOpen={showAddAccount} onClose={() => setShowAddAccount(false)} onSaved={loadData} />
    </div>
  );
}
