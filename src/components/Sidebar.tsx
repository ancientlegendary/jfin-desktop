// ============================================================
// JFin Desktop — Sidebar Navigation
// Desktop-first sidebar with all views + profile switcher
// ============================================================

import { useState, useEffect } from "react";
import {
  LayoutDashboard, ArrowRightLeft, TrendingUp, Target, PieChart,
  Map, BarChart3, Calculator, Settings, ChevronDown, Check,
} from "lucide-react";
import type { NavigationMode, UserProfile } from "../lib/types";
import { useAppState } from "../hooks/useAppState";
import { getProfiles } from "../lib/database";

const mainNav: { mode: NavigationMode; label: string; icon: typeof LayoutDashboard }[] = [
  { mode: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { mode: "cashflow", label: "Cash Flow", icon: ArrowRightLeft },
  { mode: "networth", label: "Net Worth", icon: TrendingUp },
  { mode: "budget", label: "Budget", icon: Target },
];

const strategyNav: { mode: NavigationMode; label: string; icon: typeof LayoutDashboard }[] = [
  { mode: "investments", label: "Investments", icon: PieChart },
  { mode: "analysis", label: "Analysis", icon: BarChart3 },
  { mode: "taxsaving", label: "Tax & Saving", icon: Calculator },
  { mode: "forecast", label: "Forecast", icon: Map },
];

export function Sidebar() {
  const { currentMode, setCurrentMode, activeProfile, setActiveProfile } = useAppState();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);

  useEffect(() => {
    getProfiles().then(setProfiles);
  }, [activeProfile]);

  function switchProfile(profile: UserProfile) {
    setActiveProfile(profile);
    setShowProfileMenu(false);
  }

  function NavButton({ mode, label, icon: Icon }: { mode: NavigationMode; label: string; icon: typeof LayoutDashboard }) {
    const active = currentMode === mode;
    return (
      <button
        onClick={() => setCurrentMode(mode)}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
          active
            ? "bg-gold-500/15 text-gold-500"
            : "text-jfin-textSecondary hover:text-white hover:bg-white/5"
        }`}
      >
        <Icon size={17} />
        {label}
      </button>
    );
  }

  return (
    <aside className="w-56 h-screen flex flex-col bg-jfin-card border-r border-jfin-border shrink-0">
      {/* Logo */}
      <div className="px-4 pt-5 pb-3 flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-gold-500 flex items-center justify-center text-black font-bold text-base">
          J
        </div>
        <h1 className="text-lg font-bold text-white tracking-tight">JFin</h1>
      </div>

      {/* Profile Switcher */}
      <div className="px-3 mb-3 relative">
        <button
          onClick={() => setShowProfileMenu(!showProfileMenu)}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-jfin-bg border border-jfin-border hover:border-gold-500/30 transition-colors"
        >
          <span className="text-sm">{activeProfile?.emoji}</span>
          <span className="text-sm font-medium flex-1 text-left truncate">{activeProfile?.name}</span>
          <ChevronDown size={14} className="text-jfin-textSecondary" />
        </button>

        {showProfileMenu && (
          <div className="absolute top-full left-3 right-3 mt-1 bg-jfin-card border border-jfin-border rounded-xl shadow-2xl z-50 overflow-hidden">
            {profiles.map((p) => (
              <button
                key={p.id}
                onClick={() => switchProfile(p)}
                className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-white/5 transition-colors"
              >
                <span className="text-sm">{p.emoji}</span>
                <span className="text-sm flex-1 text-left">{p.name}</span>
                {p.id === activeProfile?.id && <Check size={14} className="text-gold-500" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Core Nav */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        <p className="text-[10px] uppercase tracking-wider text-jfin-textSecondary font-semibold px-3 pt-2 pb-1">Core</p>
        {mainNav.map((item) => <NavButton key={item.mode} {...item} />)}

        <p className="text-[10px] uppercase tracking-wider text-jfin-textSecondary font-semibold px-3 pt-4 pb-1">Strategy</p>
        {strategyNav.map((item) => <NavButton key={item.mode} {...item} />)}
      </nav>

      {/* Settings */}
      <div className="px-3 pb-2">
        <NavButton mode="settings" label="Settings" icon={Settings} />
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-jfin-border">
        <p className="text-[10px] text-jfin-textSecondary">JFin Desktop v1.0</p>
      </div>
    </aside>
  );
}
