// ============================================================
// JFin Desktop — Stock Service
// Ported from StockService.swift (Yahoo Finance API)
// ============================================================

import type { StockQuote, ChartPoint, ChartRange } from "./types";

const YAHOO_CHART = "https://query1.finance.yahoo.com/v8/finance/chart";
const YAHOO_SUMMARY = "https://query1.finance.yahoo.com/v6/finance/quoteSummary";
const YAHOO_SEARCH = "https://query1.finance.yahoo.com/v1/finance/search";

const headers = { "User-Agent": "Mozilla/5.0" };

function rawVal(obj: any, key: string): number {
  return obj?.[key]?.raw ?? 0;
}

// MARK: - Fetch Quote

export async function fetchQuote(symbol: string): Promise<StockQuote> {
  // Primary chart data
  const chartRes = await fetch(
    `${YAHOO_CHART}/${symbol}?interval=1d&range=2d&includePrePost=false`,
    { headers }
  );
  if (!chartRes.ok) throw new Error(`HTTP ${chartRes.status}`);
  const chartJson = await chartRes.json();

  const result = chartJson?.chart?.result?.[0];
  if (!result) throw new Error("No chart data");

  const meta = result.meta;
  const price = meta.regularMarketPrice ?? 0;
  const prevClose = meta.chartPreviousClose ?? meta.previousClose ?? price;
  const change = price - prevClose;
  const changePct = prevClose > 0 ? (change / prevClose) * 100 : 0;

  // Intraday detail
  let dayHigh = price,
    dayLow = price,
    openPrice = price,
    vol = 0;

  const detailRes = await fetch(
    `${YAHOO_CHART}/${symbol}?interval=1d&range=1d`,
    { headers }
  ).catch(() => null);

  if (detailRes?.ok) {
    const dJson = await detailRes.json();
    const dResult = dJson?.chart?.result?.[0];
    const quote = dResult?.indicators?.quote?.[0];
    if (quote) {
      const highs = (quote.high ?? []).filter((v: any) => v != null);
      const lows = (quote.low ?? []).filter((v: any) => v != null);
      const opens = (quote.open ?? []).filter((v: any) => v != null);
      const vols = (quote.volume ?? []).filter((v: any) => v != null);
      dayHigh = highs.length ? Math.max(...highs) : price;
      dayLow = lows.length ? Math.min(...lows) : price;
      openPrice = opens.length ? opens[0] : price;
      vol = vols.reduce((a: number, b: number) => a + b, 0);
    }
  }

  const name = meta.longName ?? meta.shortName ?? symbol;
  const exchange = meta.exchangeName ?? "";
  const marketState = meta.marketState ?? "CLOSED";

  // Summary data (dividends, PE, market cap, etc.)
  let divRate = 0, divYield = 0, exDiv = "", pe = 0, eps = 0;
  let mktCap = 0, w52High = 0, w52Low = 0, avgVol = 0;

  const summaryRes = await fetch(
    `${YAHOO_SUMMARY}/${symbol}?modules=summaryDetail,defaultKeyStatistics,price`,
    { headers }
  ).catch(() => null);

  if (summaryRes?.ok) {
    const sJson = await summaryRes.json();
    const sResult = sJson?.quoteSummary?.result?.[0];
    if (sResult) {
      const detail = sResult.summaryDetail;
      if (detail) {
        divRate = rawVal(detail, "dividendRate");
        divYield = rawVal(detail, "dividendYield");
        pe = rawVal(detail, "trailingPE");
        w52High = rawVal(detail, "fiftyTwoWeekHigh");
        w52Low = rawVal(detail, "fiftyTwoWeekLow");
        avgVol = rawVal(detail, "averageVolume");
        exDiv = detail.exDividendDate?.fmt ?? "";
      }
      const stats = sResult.defaultKeyStatistics;
      if (stats) {
        eps = rawVal(stats, "trailingEps");
      }
      const priceData = sResult.price;
      if (priceData) {
        mktCap = rawVal(priceData, "marketCap");
      }
    }
  }

  return {
    symbol,
    name,
    price,
    change,
    changePercent: changePct,
    previousClose: prevClose,
    open: openPrice,
    dayHigh,
    dayLow,
    volume: vol,
    marketCap: mktCap,
    fiftyTwoWeekHigh: w52High,
    fiftyTwoWeekLow: w52Low,
    avgVolume: avgVol,
    pe,
    eps,
    dividend: divRate,
    dividendYield: divYield,
    exDivDate: exDiv,
    exchange,
    marketState,
  };
}

// MARK: - Fetch Chart

const rangeMap: Record<ChartRange, { range: string; interval: string }> = {
  "1D": { range: "1d", interval: "5m" },
  "1W": { range: "5d", interval: "15m" },
  "1M": { range: "1mo", interval: "1d" },
  "3M": { range: "3mo", interval: "1d" },
  "6M": { range: "6mo", interval: "1d" },
  "1Y": { range: "1y", interval: "1wk" },
  "5Y": { range: "5y", interval: "1mo" },
  MAX: { range: "max", interval: "1mo" },
};

export async function fetchChart(
  symbol: string,
  range: ChartRange
): Promise<ChartPoint[]> {
  const { range: r, interval } = rangeMap[range];
  const res = await fetch(
    `${YAHOO_CHART}/${symbol}?interval=${interval}&range=${r}`,
    { headers }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();

  const result = json?.chart?.result?.[0];
  if (!result) throw new Error("No chart data");

  const timestamps: number[] = result.timestamp ?? [];
  const quote = result.indicators?.quote?.[0];
  if (!quote) return [];

  const closes = quote.close ?? [];
  const opens = quote.open ?? [];
  const highs = quote.high ?? [];
  const lows = quote.low ?? [];
  const volumes = quote.volume ?? [];

  const points: ChartPoint[] = [];
  for (let i = 0; i < Math.min(timestamps.length, closes.length); i++) {
    if (closes[i] == null) continue;
    points.push({
      date: new Date(timestamps[i] * 1000).toISOString(),
      open: opens[i] ?? closes[i],
      high: highs[i] ?? closes[i],
      low: lows[i] ?? closes[i],
      close: closes[i],
      volume: volumes[i] ?? 0,
    });
  }
  return points;
}

// MARK: - Search

export interface SearchResult {
  symbol: string;
  name: string;
  type: string;
  exchange: string;
}

export async function searchSymbol(query: string): Promise<SearchResult[]> {
  const encoded = encodeURIComponent(query);
  const res = await fetch(
    `${YAHOO_SEARCH}?q=${encoded}&quotesCount=15&newsCount=0`,
    { headers }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const quotes = json?.quotes ?? [];

  return quotes
    .map((q: any) => ({
      symbol: q.symbol ?? "",
      name: q.longname ?? q.shortname ?? "",
      type: q.quoteType ?? "",
      exchange: q.exchDisp ?? "",
    }))
    .filter((q: SearchResult) => q.symbol && q.name);
}

// MARK: - Batch Quotes

export async function fetchBatchQuotes(
  symbols: string[]
): Promise<Map<string, StockQuote>> {
  const results = new Map<string, StockQuote>();
  const promises = symbols.map(async (sym) => {
    try {
      const quote = await fetchQuote(sym);
      results.set(sym, quote);
    } catch {
      // Skip failed symbols
    }
  });
  await Promise.all(promises);
  return results;
}
