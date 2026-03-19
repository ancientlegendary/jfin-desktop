// ============================================================
// JFin Desktop — Add/Edit Transaction Modal
// Ported from AddTransactionView.swift
// ============================================================

import { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { ArrowDownCircle, ArrowUpCircle, Calendar, Tag, Repeat } from "lucide-react";
import { Modal } from "./Modal";
import { useAppState } from "../hooks/useAppState";
import {
  getAccounts,
  getCategories,
  insertTransaction,
  updateTransaction,
  insertCategory,
  getRecurringItems,
} from "../lib/database";
import type { Transaction, Account, UserCategory, Frequency } from "../lib/types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editTransaction?: Transaction | null;
  onSaved: () => void;
}

const FREQUENCIES: Frequency[] = ["Daily", "Weekly", "Bi-Weekly", "Monthly", "Yearly"];

export function AddTransactionModal({ isOpen, onClose, editTransaction, onSaved }: Props) {
  const { activeProfile } = useAppState();
  const profileId = activeProfile?.id ?? null;

  const [isExpense, setIsExpense] = useState(true);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [category, setCategory] = useState("Misc");
  const [emoji, setEmoji] = useState("💰");
  const [tags, setTags] = useState("");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<Frequency>("Monthly");

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<UserCategory[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [newCatEmoji, setNewCatEmoji] = useState("🏷️");
  const [showNewCat, setShowNewCat] = useState(false);
  const [accountFilter, setAccountFilter] = useState<"asset" | "liability">("asset");

  useEffect(() => {
    if (isOpen) loadData();
  }, [isOpen]);

  useEffect(() => {
    if (editTransaction) {
      setIsExpense(editTransaction.isExpense);
      setAmount(editTransaction.amount.toString());
      setNote(editTransaction.note);
      setDate(editTransaction.date.split("T")[0]);
      setCategory(editTransaction.category);
      setEmoji(editTransaction.emoji);
      setTags(editTransaction.tags);
      setAccountId(editTransaction.accountId);
    } else {
      resetForm();
    }
  }, [editTransaction]);

  async function loadData() {
    const [accts, cats] = await Promise.all([
      getAccounts(profileId),
      getCategories(profileId),
    ]);
    setAccounts(accts);
    setCategories(cats);
  }

  function resetForm() {
    setIsExpense(true);
    setAmount("");
    setNote("");
    setDate(new Date().toISOString().split("T")[0]);
    setCategory("Misc");
    setEmoji("💰");
    setTags("");
    setAccountId(null);
    setIsRecurring(false);
    setFrequency("Monthly");
  }

  async function handleSave() {
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;

    const txn: Transaction = {
      id: editTransaction?.id ?? uuidv4(),
      amount: parsedAmount,
      date: new Date(date).toISOString(),
      note,
      isExpense,
      category,
      emoji,
      tags,
      recurringId: null,
      accountId,
      profileId,
    };

    if (editTransaction) {
      await updateTransaction(txn);
    } else {
      await insertTransaction(txn);
    }

    onSaved();
    onClose();
    resetForm();
  }

  async function handleAddCategory() {
    if (!newCatName.trim()) return;
    const cat: UserCategory = {
      id: uuidv4(),
      name: newCatName.trim(),
      emoji: newCatEmoji,
      isExpense,
      budgetLimit: 0,
      profileId,
    };
    await insertCategory(cat);
    setCategories([...categories, cat]);
    setCategory(cat.name);
    setEmoji(cat.emoji);
    setShowNewCat(false);
    setNewCatName("");
  }

  const filteredAccounts = accounts.filter((a) =>
    accountFilter === "asset"
      ? a.category !== "Liability"
      : a.category === "Liability"
  );

  const filteredCategories = categories.filter((c) => c.isExpense === isExpense);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editTransaction ? "Edit Transaction" : "New Transaction"}
      width="max-w-xl"
    >
      <div className="space-y-5">
        {/* Type Toggle */}
        <div className="flex gap-2">
          <button
            onClick={() => setIsExpense(true)}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-colors ${
              isExpense
                ? "bg-red-500/20 text-red-400 border border-red-500/30"
                : "bg-jfin-card border border-jfin-border text-jfin-textSecondary"
            }`}
          >
            <ArrowUpCircle size={18} />
            Expense
          </button>
          <button
            onClick={() => setIsExpense(false)}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-colors ${
              !isExpense
                ? "bg-green-500/20 text-green-400 border border-green-500/30"
                : "bg-jfin-card border border-jfin-border text-jfin-textSecondary"
            }`}
          >
            <ArrowDownCircle size={18} />
            Revenue
          </button>
        </div>

        {/* Amount */}
        <div>
          <label className="text-xs text-jfin-textSecondary mb-1 block">Amount</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-3 text-2xl font-bold focus:outline-none focus:border-gold-500 transition-colors"
            autoFocus
          />
        </div>

        {/* Description */}
        <div>
          <label className="text-xs text-jfin-textSecondary mb-1 block">Description</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What was this for?"
            className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500 transition-colors"
          />
        </div>

        {/* Date & Category Row */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-jfin-textSecondary mb-1 flex items-center gap-1">
              <Calendar size={12} /> Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500 transition-colors"
            />
          </div>
          <div>
            <label className="text-xs text-jfin-textSecondary mb-1 flex items-center gap-1">
              <Tag size={12} /> Category
            </label>
            <select
              value={category}
              onChange={(e) => {
                if (e.target.value === "__new__") {
                  setShowNewCat(true);
                } else {
                  setCategory(e.target.value);
                  const cat = categories.find((c) => c.name === e.target.value);
                  if (cat) setEmoji(cat.emoji);
                }
              }}
              className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500 transition-colors"
            >
              <option value="Misc">💰 Misc</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.emoji} {c.name}
                </option>
              ))}
              <option value="__new__">+ New Category</option>
            </select>
          </div>
        </div>

        {/* New Category Inline */}
        {showNewCat && (
          <div className="flex gap-2 items-end bg-jfin-bg border border-jfin-border rounded-xl p-3">
            <div className="flex-1">
              <label className="text-xs text-jfin-textSecondary mb-1 block">Name</label>
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Category name"
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
            <div className="w-16">
              <label className="text-xs text-jfin-textSecondary mb-1 block">Emoji</label>
              <input
                type="text"
                value={newCatEmoji}
                onChange={(e) => setNewCatEmoji(e.target.value)}
                className="w-full bg-transparent text-sm text-center focus:outline-none"
                maxLength={2}
              />
            </div>
            <button onClick={handleAddCategory} className="btn-primary text-sm px-3 py-1.5">
              Add
            </button>
          </div>
        )}

        {/* Tags */}
        <div>
          <label className="text-xs text-jfin-textSecondary mb-1 block">Tags (comma-separated)</label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="e.g. groceries, weekly"
            className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500 transition-colors"
          />
        </div>

        {/* Account Selection */}
        <div>
          <label className="text-xs text-jfin-textSecondary mb-2 block">Account</label>
          <div className="flex gap-2 mb-2">
            <button
              onClick={() => setAccountFilter("asset")}
              className={`text-xs px-3 py-1 rounded-lg ${
                accountFilter === "asset"
                  ? "bg-gold-500/20 text-gold-500"
                  : "text-jfin-textSecondary hover:text-white"
              }`}
            >
              Assets
            </button>
            <button
              onClick={() => setAccountFilter("liability")}
              className={`text-xs px-3 py-1 rounded-lg ${
                accountFilter === "liability"
                  ? "bg-gold-500/20 text-gold-500"
                  : "text-jfin-textSecondary hover:text-white"
              }`}
            >
              Liabilities
            </button>
          </div>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            <button
              onClick={() => setAccountId(null)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                accountId === null ? "bg-gold-500/15 text-gold-500" : "hover:bg-white/5"
              }`}
            >
              No account
            </button>
            {filteredAccounts.map((a) => (
              <button
                key={a.id}
                onClick={() => setAccountId(a.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between ${
                  accountId === a.id ? "bg-gold-500/15 text-gold-500" : "hover:bg-white/5"
                }`}
              >
                <span>{a.name}</span>
                <span className="text-xs text-jfin-textSecondary">{a.type}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recurring Toggle */}
        <div className="flex items-center justify-between bg-jfin-bg border border-jfin-border rounded-xl px-4 py-3">
          <div className="flex items-center gap-2">
            <Repeat size={16} className="text-jfin-textSecondary" />
            <span className="text-sm">Recurring</span>
          </div>
          <button
            onClick={() => setIsRecurring(!isRecurring)}
            className={`w-11 h-6 rounded-full transition-colors relative ${
              isRecurring ? "bg-gold-500" : "bg-gray-600"
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform ${
                isRecurring ? "translate-x-5.5 left-[1px]" : "left-[2px]"
              }`}
              style={{ transform: isRecurring ? "translateX(21px)" : "translateX(0)" }}
            />
          </button>
        </div>

        {isRecurring && (
          <div>
            <label className="text-xs text-jfin-textSecondary mb-1 block">Frequency</label>
            <div className="flex gap-1 flex-wrap">
              {FREQUENCIES.map((f) => (
                <button
                  key={f}
                  onClick={() => setFrequency(f)}
                  className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                    frequency === f
                      ? "bg-gold-500/20 text-gold-500 border border-gold-500/30"
                      : "bg-jfin-bg border border-jfin-border text-jfin-textSecondary"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={!amount || parseFloat(amount) <= 0}
          className="w-full btn-primary py-3 text-center disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {editTransaction ? "Update Transaction" : "Add Transaction"}
        </button>
      </div>
    </Modal>
  );
}
