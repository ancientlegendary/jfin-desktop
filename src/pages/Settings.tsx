// ============================================================
// JFin Desktop — Settings Page
// Ported from SettingsView.swift
// ============================================================

import { useEffect, useState } from "react";
import {
  Plus, Trash2, ChevronDown, ChevronRight,
  Wallet, Tag, Repeat, Globe, Link2, AlertTriangle,
} from "lucide-react";
import { v4 as uuidv4 } from "uuid";

import { Modal } from "../components/Modal";
import { AddAccountModal } from "../components/AddAccountModal";
import { useAppState } from "../hooks/useAppState";
import {
  getAccounts, getCategories, getRecurringItems,
  insertCategory, deleteAccount,
} from "../lib/database";
import { formatCurrency, SUPPORTED_CURRENCIES } from "../lib/currency";
import type { Account, UserCategory, RecurringItem, CurrencyCode } from "../lib/types";

export function Settings() {
  const { activeProfile, currencyCode, setCurrencyCode } = useAppState();
  const profileId = activeProfile?.id ?? null;

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<UserCategory[]>([]);
  const [recurring, setRecurring] = useState<RecurringItem[]>([]);

  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(["accounts"]));
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatEmoji, setNewCatEmoji] = useState("🏷️");
  const [newCatIsExpense, setNewCatIsExpense] = useState(true);

  useEffect(() => { loadData(); }, [profileId]);

  async function loadData() {
    const [accts, cats, recs] = await Promise.all([
      getAccounts(profileId),
      getCategories(profileId),
      getRecurringItems(profileId),
    ]);
    setAccounts(accts);
    setCategories(cats);
    setRecurring(recs);
  }

  function toggleSection(key: string) {
    const next = new Set(expandedSections);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setExpandedSections(next);
  }

  async function handleDeleteAccount(id: string) {
    await deleteAccount(id);
    loadData();
  }

  async function handleAddCategory() {
    if (!newCatName.trim()) return;
    await insertCategory({
      id: uuidv4(),
      name: newCatName.trim(),
      emoji: newCatEmoji,
      isExpense: newCatIsExpense,
      budgetLimit: 0,
      profileId,
    });
    setNewCatName("");
    setNewCatEmoji("🏷️");
    setShowAddCategory(false);
    loadData();
  }

  const assets = accounts.filter((a) => a.category !== "Liability");
  const liabilities = accounts.filter((a) => a.category === "Liability");
  const expenseCats = categories.filter((c) => c.isExpense);
  const revenueCats = categories.filter((c) => !c.isExpense);

  function SectionHeader({ id, icon, label, count }: { id: string; icon: React.ReactNode; label: string; count: number }) {
    const isOpen = expandedSections.has(id);
    return (
      <button
        onClick={() => toggleSection(id)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors rounded-xl"
      >
        {icon}
        <span className="text-sm font-semibold flex-1 text-left">{label}</span>
        <span className="text-xs text-jfin-textSecondary mr-2">{count}</span>
        {isOpen ? <ChevronDown size={16} className="text-jfin-textSecondary" /> : <ChevronRight size={16} className="text-jfin-textSecondary" />}
      </button>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-2xl">
      <h2 className="text-2xl font-bold mb-6">Settings</h2>

      {/* Accounts Section */}
      <div className="card p-0 overflow-hidden">
        <SectionHeader id="accounts" icon={<Wallet size={18} className="text-gold-500" />} label="Accounts" count={accounts.length} />
        {expandedSections.has("accounts") && (
          <div className="px-4 pb-4 space-y-3">
            {assets.length > 0 && (
              <div>
                <p className="text-xs text-jfin-success font-semibold mb-2">Assets / Cash</p>
                {assets.map((a) => (
                  <div key={a.id} className="flex items-center justify-between py-2 group">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold" style={{ backgroundColor: a.colorHex + "22", color: a.colorHex }}>
                        {a.name.charAt(0)}
                      </div>
                      <span className="text-sm">{a.name}</span>
                      <span className="text-xs text-jfin-textSecondary">{a.type}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{formatCurrency(a.baseCapital, currencyCode)}</span>
                      <button onClick={() => handleDeleteAccount(a.id)} className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-500/20 text-jfin-textSecondary hover:text-red-400">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {liabilities.length > 0 && (
              <div>
                <p className="text-xs text-jfin-danger font-semibold mb-2">Liabilities</p>
                {liabilities.map((a) => (
                  <div key={a.id} className="flex items-center justify-between py-2 group">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold bg-red-500/10 text-red-400">
                        {a.name.charAt(0)}
                      </div>
                      <span className="text-sm">{a.name}</span>
                      <span className="text-xs text-jfin-textSecondary">{a.type}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-jfin-danger">-{formatCurrency(a.baseCapital, currencyCode)}</span>
                      <button onClick={() => handleDeleteAccount(a.id)} className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-500/20 text-jfin-textSecondary hover:text-red-400">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button onClick={() => setShowAddAccount(true)} className="btn-secondary text-sm w-full flex items-center justify-center gap-2">
              <Plus size={14} /> Add Account
            </button>
          </div>
        )}
      </div>

      {/* Categories Section */}
      <div className="card p-0 overflow-hidden">
        <SectionHeader id="categories" icon={<Tag size={18} className="text-gold-500" />} label="Categories" count={categories.length} />
        {expandedSections.has("categories") && (
          <div className="px-4 pb-4 space-y-3">
            {expenseCats.length > 0 && (
              <div>
                <p className="text-xs text-jfin-danger font-semibold mb-2">Expense Categories</p>
                <div className="flex flex-wrap gap-2">
                  {expenseCats.map((c) => (
                    <span key={c.id} className="bg-red-500/10 text-red-400 text-xs px-3 py-1.5 rounded-lg">
                      {c.emoji} {c.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {revenueCats.length > 0 && (
              <div>
                <p className="text-xs text-jfin-success font-semibold mb-2">Revenue Categories</p>
                <div className="flex flex-wrap gap-2">
                  {revenueCats.map((c) => (
                    <span key={c.id} className="bg-green-500/10 text-green-400 text-xs px-3 py-1.5 rounded-lg">
                      {c.emoji} {c.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <button onClick={() => setShowAddCategory(true)} className="btn-secondary text-sm w-full flex items-center justify-center gap-2">
              <Plus size={14} /> Add Category
            </button>
          </div>
        )}
      </div>

      {/* Recurring Section */}
      <div className="card p-0 overflow-hidden">
        <SectionHeader id="recurring" icon={<Repeat size={18} className="text-gold-500" />} label="Recurring Items" count={recurring.length} />
        {expandedSections.has("recurring") && (
          <div className="px-4 pb-4 space-y-2">
            {recurring.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm">{r.name}</p>
                  <p className="text-xs text-jfin-textSecondary">{r.frequency} &middot; {r.category}</p>
                </div>
                <span className={`text-sm font-semibold ${r.isExpense ? "text-jfin-danger" : "text-jfin-success"}`}>
                  {r.isExpense ? "-" : "+"}{formatCurrency(r.cost, currencyCode)}
                </span>
              </div>
            ))}
            {recurring.length === 0 && (
              <p className="text-xs text-jfin-textSecondary py-2">No recurring items</p>
            )}
          </div>
        )}
      </div>

      {/* Currency Section */}
      <div className="card p-0 overflow-hidden">
        <SectionHeader id="currency" icon={<Globe size={18} className="text-gold-500" />} label="Currency" count={0} />
        {expandedSections.has("currency") && (
          <div className="px-4 pb-4">
            <select
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value as CurrencyCode)}
              className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>{c.symbol} {c.name} ({c.code})</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Add Category Modal */}
      <Modal isOpen={showAddCategory} onClose={() => setShowAddCategory(false)} title="New Category">
        <div className="space-y-4">
          <div>
            <label className="text-xs text-jfin-textSecondary mb-1 block">Name</label>
            <input type="text" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="Category name" className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500" autoFocus />
          </div>
          <div>
            <label className="text-xs text-jfin-textSecondary mb-1 block">Emoji</label>
            <input type="text" value={newCatEmoji} onChange={(e) => setNewCatEmoji(e.target.value)} className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500" maxLength={2} />
          </div>
          <div className="flex gap-2">
            <button onClick={() => setNewCatIsExpense(true)} className={`flex-1 py-2 rounded-xl text-sm font-semibold ${newCatIsExpense ? "bg-red-500/20 text-red-400 border border-red-500/30" : "bg-jfin-card border border-jfin-border text-jfin-textSecondary"}`}>Expense</button>
            <button onClick={() => setNewCatIsExpense(false)} className={`flex-1 py-2 rounded-xl text-sm font-semibold ${!newCatIsExpense ? "bg-green-500/20 text-green-400 border border-green-500/30" : "bg-jfin-card border border-jfin-border text-jfin-textSecondary"}`}>Revenue</button>
          </div>
          <button onClick={handleAddCategory} disabled={!newCatName.trim()} className="w-full btn-primary py-3 disabled:opacity-40">Add Category</button>
        </div>
      </Modal>

      <AddAccountModal isOpen={showAddAccount} onClose={() => setShowAddAccount(false)} onSaved={loadData} />
    </div>
  );
}
