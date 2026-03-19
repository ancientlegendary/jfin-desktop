// ============================================================
// JFin Desktop — Stat Card Component
// Reusable card for displaying financial metrics
// ============================================================

import { TrendingUp, TrendingDown } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string;
  subtitle?: string;
  trend?: "up" | "down" | "neutral";
  icon?: React.ReactNode;
}

export function StatCard({ label, value, subtitle, trend, icon }: StatCardProps) {
  return (
    <div className="card">
      <div className="flex items-start justify-between mb-3">
        <span className="stat-label">{label}</span>
        {icon && <span className="text-jfin-textSecondary">{icon}</span>}
      </div>
      <div className="flex items-end gap-2">
        <span className="stat-value">{value}</span>
        {trend && trend !== "neutral" && (
          <span
            className={`flex items-center gap-0.5 text-sm font-medium mb-0.5 ${
              trend === "up" ? "text-jfin-success" : "text-jfin-danger"
            }`}
          >
            {trend === "up" ? (
              <TrendingUp size={14} />
            ) : (
              <TrendingDown size={14} />
            )}
          </span>
        )}
      </div>
      {subtitle && (
        <p className="text-xs text-jfin-textSecondary mt-1">{subtitle}</p>
      )}
    </div>
  );
}
