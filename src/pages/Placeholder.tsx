// Placeholder pages for routes not yet implemented

import type { NavigationMode } from "../lib/types";

const titles: Record<NavigationMode, string> = {
  dashboard: "Dashboard",
  cashflow: "Cash Flow",
  networth: "Net Worth",
  budget: "Budget",
  investments: "Investments",
  forecast: "Forecast",
  analysis: "Analysis",
  taxsaving: "Tax & Saving",
  settings: "Settings",
};

export function PlaceholderPage({ mode }: { mode: NavigationMode }) {
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">{titles[mode]}</h2>
        <p className="text-jfin-textSecondary">
          This view is coming soon.
        </p>
      </div>
    </div>
  );
}
