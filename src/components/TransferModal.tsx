// ============================================================
// JFin Desktop — Transfer Funds Modal
// Ported from TransferView.swift
// ============================================================

import { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { ArrowRight } from "lucide-react";
import { Modal } from "./Modal";
import { useAppState } from "../hooks/useAppState";
import { getAccounts, insertTransaction } from "../lib/database";
import { formatCurrency } from "../lib/currency";
import type { Account } from "../lib/types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function TransferModal({ isOpen, onClose, onSaved }: Props) {
  const { activeProfile, currencyCode } = useAppState();
  const profileId = activeProfile?.id ?? null;

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [fromId, setFromId] = useState<string | null>(null);
  const [toId, setToId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (isOpen) getAccounts(profileId).then(setAccounts);
  }, [isOpen]);

  async function handleTransfer() {
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0 || !fromId || !toId || fromId === toId) return;

    const fromAcct = accounts.find((a) => a.id === fromId);
    const toAcct = accounts.find((a) => a.id === toId);
    const date = new Date().toISOString();
    const txNote = note || `Transfer: ${fromAcct?.name} → ${toAcct?.name}`;

    // Outgoing from source
    await insertTransaction({
      id: uuidv4(), amount: parsedAmount, date, note: txNote,
      isExpense: true, category: "Transfer", emoji: "🔄",
      tags: "", recurringId: null, accountId: fromId, profileId,
    });

    // Incoming to destination
    await insertTransaction({
      id: uuidv4(), amount: parsedAmount, date, note: txNote,
      isExpense: false, category: "Transfer", emoji: "🔄",
      tags: "", recurringId: null, accountId: toId, profileId,
    });

    onSaved();
    onClose();
    setAmount("");
    setNote("");
    setFromId(null);
    setToId(null);
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Transfer Funds">
      <div className="space-y-4">
        <div>
          <label className="text-xs text-jfin-textSecondary mb-1 block">Amount</label>
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-3 text-xl font-bold focus:outline-none focus:border-gold-500" autoFocus />
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1">
            <label className="text-xs text-jfin-textSecondary mb-1 block">From</label>
            <select value={fromId ?? ""} onChange={(e) => setFromId(e.target.value || null)}
              className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500">
              <option value="">Select account</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.baseCapital, currencyCode)})</option>
              ))}
            </select>
          </div>
          <ArrowRight size={20} className="text-gold-500 mt-5" />
          <div className="flex-1">
            <label className="text-xs text-jfin-textSecondary mb-1 block">To</label>
            <select value={toId ?? ""} onChange={(e) => setToId(e.target.value || null)}
              className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500">
              <option value="">Select account</option>
              {accounts.filter((a) => a.id !== fromId).map((a) => (
                <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.baseCapital, currencyCode)})</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs text-jfin-textSecondary mb-1 block">Note (optional)</label>
          <input type="text" value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="Transfer note..."
            className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500" />
        </div>

        <button onClick={handleTransfer}
          disabled={!amount || !fromId || !toId || fromId === toId}
          className="w-full btn-primary py-3 disabled:opacity-40 disabled:cursor-not-allowed">
          Transfer {amount ? formatCurrency(parseFloat(amount) || 0, currencyCode) : ""}
        </button>
      </div>
    </Modal>
  );
}
