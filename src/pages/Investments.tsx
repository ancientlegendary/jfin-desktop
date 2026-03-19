// ============================================================
// JFin Desktop — Investments Page
// Ported from InvestmentView.swift + LiveStockDetailView.swift
// ============================================================

import { useEffect, useState } from "react";
import {
  Search, RefreshCw, Plus, X, TrendingUp, TrendingDown, BarChart3,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";

import { Modal } from "../components/Modal";
import { useAppState } from "../hooks/useAppState";
import { formatCurrency, formatCompact } from "../lib/currency";
import {
  fetchQuote, fetchChart, searchSymbol, fetchBatchQuotes,
  type SearchResult,
} from "../lib/stockService";
import type { StockQuote, ChartPoint, ChartRange } from "../lib/types";

const RANGES: ChartRange[] = ["1D", "1W", "1M", "3M", "6M", "1Y", "5Y", "MAX"];

interface Holding {
  symbol: string;
  shares: number;
  avgCost: number;
}

export function Investments() {
  const { currencyCode } = useAppState();

  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("jfin_watchlist") || '["AAPL","GOOGL","MSFT"]'); }
    catch { return ["AAPL", "GOOGL", "MSFT"]; }
  });
  const [holdings, setHoldings] = useState<Holding[]>(() => {
    try { return JSON.parse(localStorage.getItem("jfin_holdings") || "[]"); }
    catch { return []; }
  });
  const [quotes, setQuotes] = useState<Map<string, StockQuote>>(new Map());
  const [loading, setLoading] = useState(false);
  const [selectedStock, setSelectedStock] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  // Detail view state
  const [detailQuote, setDetailQuote] = useState<StockQuote | null>(null);
  const [chartData, setChartData] = useState<ChartPoint[]>([]);
  const [chartRange, setChartRange] = useState<ChartRange>("1M");
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => { refreshQuotes(); }, [watchlist]);

  useEffect(() => {
    localStorage.setItem("jfin_watchlist", JSON.stringify(watchlist));
  }, [watchlist]);

  useEffect(() => {
    localStorage.setItem("jfin_holdings", JSON.stringify(holdings));
  }, [holdings]);

  async function refreshQuotes() {
    setLoading(true);
    const allSymbols = [...new Set([...watchlist, ...holdings.map((h) => h.symbol)])];
    const q = await fetchBatchQuotes(allSymbols);
    setQuotes(q);
    setLoading(false);
  }

  async function openDetail(symbol: string) {
    setSelectedStock(symbol);
    setDetailLoading(true);
    try {
      const [q, c] = await Promise.all([
        fetchQuote(symbol),
        fetchChart(symbol, chartRange),
      ]);
      setDetailQuote(q);
      setChartData(c);
    } catch (e) { console.error(e); }
    setDetailLoading(false);
  }

  async function changeRange(range: ChartRange) {
    if (!selectedStock) return;
    setChartRange(range);
    try {
      const c = await fetchChart(selectedStock, range);
      setChartData(c);
    } catch (e) { console.error(e); }
  }

  async function handleSearch(q: string) {
    setSearchQuery(q);
    if (q.length < 2) { setSearchResults([]); return; }
    setSearching(true);
    try {
      const results = await searchSymbol(q);
      setSearchResults(results);
    } catch { setSearchResults([]); }
    setSearching(false);
  }

  function addToWatchlist(symbol: string) {
    if (!watchlist.includes(symbol)) {
      setWatchlist([...watchlist, symbol]);
    }
    setShowSearch(false);
    setSearchQuery("");
    setSearchResults([]);
  }

  function removeFromWatchlist(symbol: string) {
    setWatchlist(watchlist.filter((s) => s !== symbol));
  }

  // Portfolio calculations
  const portfolioValue = holdings.reduce((sum, h) => {
    const q = quotes.get(h.symbol);
    return sum + (q ? q.price * h.shares : h.avgCost * h.shares);
  }, 0);
  const portfolioCost = holdings.reduce((sum, h) => sum + h.avgCost * h.shares, 0);
  const portfolioPL = portfolioValue - portfolioCost;
  const portfolioPLPct = portfolioCost > 0 ? (portfolioPL / portfolioCost) * 100 : 0;

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Investments</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setShowSearch(true)}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <Plus size={16} /> Add Stock
          </button>
          <button
            onClick={refreshQuotes}
            className={`btn-secondary flex items-center gap-2 text-sm ${loading ? "animate-spin" : ""}`}
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Portfolio Summary */}
      {holdings.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="stat-label">Portfolio Value</p>
              <p className="stat-value">{formatCurrency(portfolioValue, currencyCode)}</p>
            </div>
            <div className="text-right">
              <p className="stat-label">Total P&L</p>
              <p className={`text-lg font-bold flex items-center gap-1 ${portfolioPL >= 0 ? "text-jfin-success" : "text-jfin-danger"}`}>
                {portfolioPL >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                {formatCurrency(Math.abs(portfolioPL), currencyCode)} ({portfolioPLPct.toFixed(2)}%)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Watchlist */}
      <div>
        <h3 className="text-sm font-semibold text-jfin-textSecondary mb-3">Watchlist</h3>
        <div className="grid grid-cols-2 gap-3">
          {watchlist.map((symbol) => {
            const q = quotes.get(symbol);
            const holding = holdings.find((h) => h.symbol === symbol);
            return (
              <button
                key={symbol}
                onClick={() => openDetail(symbol)}
                className="card text-left hover:border-gold-500/30 transition-colors group"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-bold">{symbol}</p>
                    <p className="text-xs text-jfin-textSecondary truncate max-w-[150px]">
                      {q?.name || "Loading..."}
                    </p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeFromWatchlist(symbol); }}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-500/20 text-jfin-textSecondary hover:text-red-400"
                  >
                    <X size={12} />
                  </button>
                </div>
                {q && (
                  <div className="mt-2 flex items-end justify-between">
                    <span className="text-lg font-bold">{formatCurrency(q.price, currencyCode)}</span>
                    <span className={`text-xs font-semibold ${q.change >= 0 ? "text-jfin-success" : "text-jfin-danger"}`}>
                      {q.change >= 0 ? "+" : ""}{q.changePercent.toFixed(2)}%
                    </span>
                  </div>
                )}
                {holding && (
                  <div className="mt-1 text-xs text-jfin-textSecondary">
                    {holding.shares} shares @ {formatCurrency(holding.avgCost, currencyCode)}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Holdings Table */}
      {holdings.length > 0 && (
        <div className="card">
          <h3 className="text-sm font-semibold text-jfin-textSecondary mb-4">Holdings</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-jfin-textSecondary border-b border-jfin-border">
                  <th className="text-left py-2">Symbol</th>
                  <th className="text-right py-2">Shares</th>
                  <th className="text-right py-2">Avg Cost</th>
                  <th className="text-right py-2">Price</th>
                  <th className="text-right py-2">Value</th>
                  <th className="text-right py-2">P&L</th>
                </tr>
              </thead>
              <tbody>
                {holdings.map((h) => {
                  const q = quotes.get(h.symbol);
                  const value = q ? q.price * h.shares : h.avgCost * h.shares;
                  const pl = q ? (q.price - h.avgCost) * h.shares : 0;
                  const plPct = h.avgCost > 0 ? ((q?.price ?? h.avgCost) / h.avgCost - 1) * 100 : 0;
                  return (
                    <tr key={h.symbol} className="border-b border-jfin-border/50 hover:bg-white/5 cursor-pointer" onClick={() => openDetail(h.symbol)}>
                      <td className="py-2.5 font-semibold">{h.symbol}</td>
                      <td className="py-2.5 text-right">{h.shares}</td>
                      <td className="py-2.5 text-right">{formatCurrency(h.avgCost, currencyCode)}</td>
                      <td className="py-2.5 text-right">{q ? formatCurrency(q.price, currencyCode) : "—"}</td>
                      <td className="py-2.5 text-right font-semibold">{formatCurrency(value, currencyCode)}</td>
                      <td className={`py-2.5 text-right font-semibold ${pl >= 0 ? "text-jfin-success" : "text-jfin-danger"}`}>
                        {pl >= 0 ? "+" : ""}{formatCurrency(pl, currencyCode)} ({plPct.toFixed(1)}%)
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Search Modal */}
      <Modal isOpen={showSearch} onClose={() => { setShowSearch(false); setSearchQuery(""); setSearchResults([]); }} title="Add to Watchlist">
        <div className="space-y-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-3 text-jfin-textSecondary" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search stocks..."
              className="w-full bg-jfin-bg border border-jfin-border rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-gold-500"
              autoFocus
            />
          </div>
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {searchResults.map((r) => (
              <button
                key={r.symbol}
                onClick={() => addToWatchlist(r.symbol)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white/5 transition-colors"
              >
                <div>
                  <p className="text-sm font-semibold">{r.symbol}</p>
                  <p className="text-xs text-jfin-textSecondary truncate max-w-[250px]">{r.name}</p>
                </div>
                <span className="text-xs text-jfin-textSecondary">{r.exchange}</span>
              </button>
            ))}
            {searching && <p className="text-sm text-jfin-textSecondary text-center py-4">Searching...</p>}
          </div>
        </div>
      </Modal>

      {/* Stock Detail Modal */}
      <Modal
        isOpen={!!selectedStock}
        onClose={() => { setSelectedStock(null); setDetailQuote(null); setChartData([]); }}
        title={detailQuote?.name || selectedStock || ""}
        width="max-w-2xl"
      >
        {detailLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-gold-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : detailQuote ? (
          <div className="space-y-5">
            {/* Price Header */}
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-bold">{formatCurrency(detailQuote.price, currencyCode)}</p>
                <p className={`text-sm font-semibold flex items-center gap-1 ${
                  detailQuote.change >= 0 ? "text-jfin-success" : "text-jfin-danger"
                }`}>
                  {detailQuote.change >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  {detailQuote.change >= 0 ? "+" : ""}{detailQuote.change.toFixed(2)} ({detailQuote.changePercent.toFixed(2)}%)
                </p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-lg ${
                detailQuote.marketState === "REGULAR"
                  ? "bg-green-500/20 text-green-400"
                  : "bg-jfin-border text-jfin-textSecondary"
              }`}>
                {detailQuote.marketState === "REGULAR" ? "Market Open" : "Market Closed"}
              </span>
            </div>

            {/* Chart */}
            {chartData.length > 1 && (
              <div>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="stockGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={detailQuote.change >= 0 ? "#34c759" : "#ff3b30"} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={detailQuote.change >= 0 ? "#34c759" : "#ff3b30"} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" tick={false} axisLine={false} />
                    <YAxis domain={["auto", "auto"]} tick={{ fill: "#a0a0a0", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 12, color: "#fff" }}
                      formatter={(v: number) => [formatCurrency(v, currencyCode), "Price"]}
                      labelFormatter={(l) => new Date(l).toLocaleDateString()}
                    />
                    <Area
                      type="monotone"
                      dataKey="close"
                      stroke={detailQuote.change >= 0 ? "#34c759" : "#ff3b30"}
                      fill="url(#stockGrad)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
                <div className="flex gap-1 mt-2 justify-center">
                  {RANGES.map((r) => (
                    <button
                      key={r}
                      onClick={() => changeRange(r)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                        chartRange === r ? "bg-gold-500/20 text-gold-500" : "text-jfin-textSecondary hover:text-white"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Key Stats */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Open", value: formatCurrency(detailQuote.open, currencyCode) },
                { label: "Day High", value: formatCurrency(detailQuote.dayHigh, currencyCode) },
                { label: "Day Low", value: formatCurrency(detailQuote.dayLow, currencyCode) },
                { label: "52W High", value: formatCurrency(detailQuote.fiftyTwoWeekHigh, currencyCode) },
                { label: "52W Low", value: formatCurrency(detailQuote.fiftyTwoWeekLow, currencyCode) },
                { label: "Volume", value: detailQuote.volume.toLocaleString() },
                { label: "Market Cap", value: formatCompact(detailQuote.marketCap, currencyCode) },
                { label: "P/E Ratio", value: detailQuote.pe > 0 ? detailQuote.pe.toFixed(2) : "N/A" },
                { label: "EPS", value: detailQuote.eps > 0 ? formatCurrency(detailQuote.eps, currencyCode) : "N/A" },
              ].map((stat) => (
                <div key={stat.label} className="bg-jfin-bg border border-jfin-border rounded-xl p-3">
                  <p className="text-xs text-jfin-textSecondary">{stat.label}</p>
                  <p className="text-sm font-semibold">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Dividend Info */}
            {detailQuote.dividend > 0 && (
              <div className="bg-jfin-bg border border-jfin-border rounded-xl p-4">
                <p className="text-xs text-jfin-textSecondary mb-1">Dividend</p>
                <p className="text-sm font-semibold">
                  {formatCurrency(detailQuote.dividend, currencyCode)}/share ({(detailQuote.dividendYield * 100).toFixed(2)}%)
                </p>
                {detailQuote.exDivDate && (
                  <p className="text-xs text-jfin-textSecondary mt-1">Ex-div: {detailQuote.exDivDate}</p>
                )}
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
