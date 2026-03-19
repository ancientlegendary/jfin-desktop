// ============================================================
// JFin Desktop — App State Hook
// Equivalent to AppState.swift + ProfileManager
// ============================================================

import { createContext, useContext } from "react";
import type { NavigationMode, AccentTheme, UserProfile, CurrencyCode } from "../lib/types";

export interface AppState {
  // Navigation
  currentMode: NavigationMode;
  setCurrentMode: (mode: NavigationMode) => void;

  // Theme
  isDarkMode: boolean;
  accentTheme: AccentTheme;

  // Profile
  activeProfile: UserProfile | null;
  setActiveProfile: (profile: UserProfile | null) => void;

  // Currency
  currencyCode: CurrencyCode;
  setCurrencyCode: (code: CurrencyCode) => void;

  // DB ready
  isReady: boolean;
}

export const AppStateContext = createContext<AppState>({
  currentMode: "dashboard",
  setCurrentMode: () => {},
  isDarkMode: true,
  accentTheme: "Gold",
  activeProfile: null,
  setActiveProfile: () => {},
  currencyCode: "USD",
  setCurrencyCode: () => {},
  isReady: false,
});

export function useAppState() {
  return useContext(AppStateContext);
}
