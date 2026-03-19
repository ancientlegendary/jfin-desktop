// ============================================================
// JFin Desktop — App Root
// Equivalent to JFinApp.swift + ContentView.swift
// ============================================================

import { useState, useEffect } from "react";

import { AppStateContext } from "./hooks/useAppState";
import { Sidebar } from "./components/Sidebar";
import { UpdateChecker } from "./components/UpdateChecker";
import { Dashboard } from "./pages/Dashboard";
import { CashFlow } from "./pages/CashFlow";
import { NetWorth } from "./pages/NetWorth";
import { Budget } from "./pages/Budget";
import { Investments } from "./pages/Investments";
import { Forecast } from "./pages/Forecast";
import { Analysis } from "./pages/Analysis";
import { TaxSaving } from "./pages/TaxSaving";
import { Settings } from "./pages/Settings";
import { getDb, getActiveProfile, getProfiles } from "./lib/database";
import { seedSampleData } from "./lib/sampleData";
import type { NavigationMode, AccentTheme, UserProfile, CurrencyCode } from "./lib/types";

export default function App() {
  const [currentMode, setCurrentMode] = useState<NavigationMode>("dashboard");
  const [activeProfile, setActiveProfile] = useState<UserProfile | null>(null);
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>("USD");
  const [isReady, setIsReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    initApp();
  }, []);

  async function initApp() {
    try {
      console.log("[JFin] Initializing database...");
      await getDb(); // runs migrations
      console.log("[JFin] Database ready, seeding sample data...");

      // Seed sample data (Marcus Chen profiles) if empty
      await seedSampleData();

      // Load active profile
      const profiles = await getProfiles();
      const active = await getActiveProfile();
      setActiveProfile(active ?? profiles[0] ?? null);

      console.log("[JFin] App ready!");
      setIsReady(true);
    } catch (err: any) {
      const msg = err?.message || String(err);
      console.error("Failed to initialize app:", msg);
      setInitError(msg);
    }
  }

  const renderPage = () => {
    switch (currentMode) {
      case "dashboard":
        return <Dashboard />;
      case "cashflow":
        return <CashFlow />;
      case "networth":
        return <NetWorth />;
      case "budget":
        return <Budget />;
      case "investments":
        return <Investments />;
      case "forecast":
        return <Forecast />;
      case "analysis":
        return <Analysis />;
      case "taxsaving":
        return <TaxSaving />;
      case "settings":
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  if (!isReady) {
    return (
      <div className="h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-gold-500 flex items-center justify-center text-black font-bold text-2xl mx-auto mb-4">
            J
          </div>
          <p className="text-jfin-textSecondary text-sm">Loading JFin...</p>
          {initError && (
            <div className="mt-4 max-w-md mx-auto p-4 bg-red-900/30 border border-red-700 rounded-xl text-left">
              <p className="text-red-400 text-xs font-semibold mb-1">Init Error:</p>
              <p className="text-red-300 text-xs font-mono break-all">{initError}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <AppStateContext.Provider
      value={{
        currentMode,
        setCurrentMode,
        isDarkMode: true,
        accentTheme: "Gold" as AccentTheme,
        activeProfile,
        setActiveProfile,
        currencyCode,
        setCurrencyCode,
        isReady,
      }}
    >
      <div className="flex h-screen bg-black overflow-hidden">
        <UpdateChecker />
        <Sidebar />
        {renderPage()}
      </div>
    </AppStateContext.Provider>
  );
}
