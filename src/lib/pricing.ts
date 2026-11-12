/**
 * Pure pricing math. All amounts are integers in centavos.
 */

export const MIN_REPORTS = 5;

export type Range = {
  enough: boolean;
  count: number;
  excluded: number;
  min: number;
  p25: number;
  p40: number;
  median: number;
  p75: number;
  max: number;
  /** Amounts that survived outlier filtering, sorted ascending. */
  kept: number[];
};

export type Verdict = "low" | "normal" | "high";

export type QuoteCheck = {
  verdict: Verdict;
  counter: number;
  /** Quote relative to the median, e.g. 0.32 means 32% above. */
  vsMedian: number;
};

export function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function fences(sorted: number[], k: number) {
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  return { lo: q1 - k * iqr, hi: q3 + k * iqr };
}

export function computeRange(amounts: number[]): Range {
  const sorted = [...amounts].sort((a, b) => a - b);
  const { lo, hi } = fences(sorted, 1.5);
  const kept = sorted.length >= MIN_REPORTS ? sorted.filter((a) => a >= lo && a <= hi) : sorted;
  // Whole pesos read better than interpolated centavos.
  const at = (q: number) => Math.round(quantile(kept, q) / 100) * 100;
  return {
    enough: kept.length >= MIN_REPORTS,
    count: kept.length,
    excluded: sorted.length - kept.length,
    min: kept[0] ?? 0,
    p25: at(0.25),
    p40: at(0.4),
    median: at(0.5),
    p75: at(0.75),
    max: kept[kept.length - 1] ?? 0,
    kept,
  };
}

/** Friendly haggling step in centavos, based on the size of the amount. */
export function stepFor(amount: number): number {
  const pesos = amount / 100;
  if (pesos < 100) return 500;
  if (pesos < 1000) return 1000;
  if (pesos < 5000) return 5000;
  return 10000;
}

export function roundFriendly(amount: number, mode: "nearest" | "down" = "nearest"): number {
  const step = stepFor(amount);
  const r = mode === "down" ? Math.floor(amount / step) : Math.round(amount / step);
  return Math.max(step, r * step);
}

export function checkQuote(quote: number, range: Range): QuoteCheck {
  const vsMedian = range.median > 0 ? quote / range.median - 1 : 0;
  if (quote < range.p25) return { verdict: "low", counter: quote, vsMedian };
  if (quote <= range.p75) {
    // Inside the typical range. Above the median there is still room to ask.
    const counter = quote > range.median ? roundFriendly(range.median) : quote;
    return { verdict: "normal", counter: Math.min(counter, quote), vsMedian };
  }
  // High: open a little under the median so there is room to meet in the middle.
  return { verdict: "high", counter: roundFriendly(range.p40, "down"), vsMedian };
}

/**
 * A new report far outside what we already know is stored but held back
 * from the public range until reviewed.
 */
export function shouldHold(amount: number, liveAmounts: number[]): boolean {
  if (liveAmounts.length < 8) return false;
  const sorted = [...liveAmounts].sort((a, b) => a - b);
  const median = quantile(sorted, 0.5);
  const { lo, hi } = fences(sorted, 3);
  if (hi - lo < median * 0.1) return amount > median * 4 || amount < median / 4;
  return amount < lo || amount > hi;
}

export function formatPeso(centavos: number): string {
  const pesos = centavos / 100;
  const s = pesos.toLocaleString("en-PH", {
    minimumFractionDigits: Number.isInteger(pesos) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `₱${s}`;
}
