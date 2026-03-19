// ============================================================
// JFin Desktop — Add Account Modal
// Ported from AddAccountSheet.swift
// ============================================================

import { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { Building2, CreditCard, Home, Landmark } from "lucide-react";
import { Modal } from "./Modal";
import { useAppState } from "../hooks/useAppState";
import { insertAccount } from "../lib/database";
import type { Account, AccountCategory } from "../lib/types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function AddAccountModal({ isOpen, onClose, onSaved }: Props) {
  const { activeProfile } = useAppState();

  const [name, setName] = useState("");
  const [balance, setBalance] = useState("");
  const [isAsset, setIsAsset] = useState(true);
  const [isLiquid, setIsLiquid] = useState(true);
  const [tags, setTags] = useState("");
  const [interestRate, setInterestRate] = useState("");

  function resetForm() {
    setName("");
    setBalance("");
    setIsAsset(true);
    setIsLiquid(true);
    setTags("");
    setInterestRate("");
  }

  function getAccountType(): string {
    if (isAsset && isLiquid) return "Cash / Bank";
    if (isAsset && !isLiquid) return "Property / Invest";
    if (!isAsset && isLiquid) return "Credit / Revolving";
    return "Loan / Mortgage";
  }

  function getCategory(): AccountCategory {
    if (!isAsset) return "Liability";
    return isLiquid ? "Cash" : "Asset";
  }

  function getTypeDescription(): string {
    if (isAsset && isLiquid) return "Checking, savings, or cash accounts you can access anytime.";
    if (isAsset && !isLiquid) return "Property, investments, or assets that aren't easily converted to cash.";
    if (!isAsset && isLiquid) return "Credit cards or revolving lines of credit.";
    return "Mortgages, car loans, or fixed-term debts.";
  }

  const IconComponent = isAsset
    ? isLiquid ? Landmark : Home
    : isLiquid ? CreditCard : Building2;

  const colorHex = isAsset ? "#34c759" : "#ff3b30";

  async function handleSave() {
    const parsedBalance = parseFloat(balance);
    if (!name.trim() || isNaN(parsedBalance)) return;

    const account: Account = {
      id: uuidv4(),
      name: name.trim(),
      type: getAccountType(),
      colorHex,
      baseCapital: parsedBalance,
      category: getCategory(),
      userTags: tags,
      isDefault: false,
      interestRate: interestRate ? parseFloat(interestRate) : null,
      creditLimit: null,
      purchasePrice: null,
      isLiquid,
      monthlyPayment: null,
      dueDate: null,
      minPayment: !isAsset ? 0 : null,
      plannedPayment: null,
      autoPayEnabled: false,
      loanTermMonths: null,
      isFixedTerm: !isLiquid,
      orderIndex: 0,
      profileId: activeProfile?.id ?? null,
    };

    await insertAccount(account);
    onSaved();
    onClose();
    resetForm();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New Account">
      <div className="space-y-5">
        {/* Name */}
        <div>
          <label className="text-xs text-jfin-textSecondary mb-1 block">Account Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Chase Checking"
            className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500"
            autoFocus
          />
        </div>

        {/* Balance */}
        <div>
          <label className="text-xs text-jfin-textSecondary mb-1 block">
            {isAsset ? "Balance" : "Amount Owed"}
          </label>
          <input
            type="number"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            placeholder="0.00"
            className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-3 text-xl font-bold focus:outline-none focus:border-gold-500"
          />
        </div>

        {/* Classification Toggle */}
        <div>
          <label className="text-xs text-jfin-textSecondary mb-2 block">Classification</label>
          <div className="flex gap-2">
            <button
              onClick={() => setIsAsset(true)}
              className={`flex-1 py-3 rounded-xl font-semibold transition-colors ${
                isAsset
                  ? "bg-green-500/20 text-green-400 border border-green-500/30"
                  : "bg-jfin-card border border-jfin-border text-jfin-textSecondary"
              }`}
            >
              Asset
            </button>
            <button
              onClick={() => setIsAsset(false)}
              className={`flex-1 py-3 rounded-xl font-semibold transition-colors ${
                !isAsset
                  ? "bg-red-500/20 text-red-400 border border-red-500/30"
                  : "bg-jfin-card border border-jfin-border text-jfin-textSecondary"
              }`}
            >
              Liability
            </button>
          </div>
        </div>

        {/* Liquidity Toggle */}
        <div>
          <label className="text-xs text-jfin-textSecondary mb-2 block">Liquidity</label>
          <div className="flex gap-2">
            <button
              onClick={() => setIsLiquid(true)}
              className={`flex-1 py-3 rounded-xl font-semibold transition-colors ${
                isLiquid
                  ? "bg-gold-500/20 text-gold-500 border border-gold-500/30"
                  : "bg-jfin-card border border-jfin-border text-jfin-textSecondary"
              }`}
            >
              Liquid
            </button>
            <button
              onClick={() => setIsLiquid(false)}
              className={`flex-1 py-3 rounded-xl font-semibold transition-colors ${
                !isLiquid
                  ? "bg-gold-500/20 text-gold-500 border border-gold-500/30"
                  : "bg-jfin-card border border-jfin-border text-jfin-textSecondary"
              }`}
            >
              Fixed
            </button>
          </div>
        </div>

        {/* Interest Rate (for liabilities) */}
        {!isAsset && (
          <div>
            <label className="text-xs text-jfin-textSecondary mb-1 block">APR %</label>
            <input
              type="number"
              value={interestRate}
              onChange={(e) => setInterestRate(e.target.value)}
              placeholder="0.00"
              className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500"
            />
          </div>
        )}

        {/* Tags */}
        <div>
          <label className="text-xs text-jfin-textSecondary mb-1 block">Tags (optional)</label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="e.g. primary, joint"
            className="w-full bg-jfin-bg border border-jfin-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-gold-500"
          />
        </div>

        {/* Preview */}
        <div className="bg-jfin-bg border border-jfin-border rounded-xl p-4 flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: colorHex + "22", color: colorHex }}
          >
            <IconComponent size={20} />
          </div>
          <div>
            <p className="text-sm font-semibold">{getAccountType()}</p>
            <p className="text-xs text-jfin-textSecondary">{getTypeDescription()}</p>
          </div>
        </div>

        {/* Save */}
        <button
          onClick={handleSave}
          disabled={!name.trim() || !balance}
          className="w-full btn-primary py-3 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Add Account
        </button>
      </div>
    </Modal>
  );
}
