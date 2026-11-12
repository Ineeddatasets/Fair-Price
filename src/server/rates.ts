import "server-only";

/** How much 1 Philippine peso is worth in each currency tourists commonly use. */
export type Rates = { base: "PHP"; updated: string; approximate: boolean; rates: Record<string, number> };

export const CURRENCIES = ["USD", "KRW", "JPY", "CNY", "EUR", "AUD", "GBP", "SGD", "TWD", "HKD", "CAD", "MYR"] as const;

// Used only when the live source is unreachable; shown in the app as approximate.
const FALLBACK: Rates = {
  base: "PHP",
  updated: "2026-10-01",
  approximate: true,
  rates: { USD: 0.0172, KRW: 23.6, JPY: 2.55, CNY: 0.122, EUR: 0.0157, AUD: 0.0262, GBP: 0.0134, SGD: 0.0222, TWD: 0.55, HKD: 0.134, CAD: 0.0237, MYR: 0.0745 },
};

let cache: { at: number; value: Rates } | null = null;

export async function getRates(): Promise<Rates> {
  if (cache && Date.now() - cache.at < 6 * 3600_000) return cache.value;
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/PHP", { signal: AbortSignal.timeout(5000) });
    const data = (await res.json()) as { result?: string; rates?: Record<string, number>; time_last_update_utc?: string };
    if (data.result !== "success" || !data.rates) throw new Error("bad rates");
    const rates = Object.fromEntries(CURRENCIES.filter((c) => data.rates![c]).map((c) => [c, data.rates![c]]));
    const value: Rates = { base: "PHP", updated: new Date(data.time_last_update_utc ?? Date.now()).toISOString().slice(0, 10), approximate: false, rates };
    cache = { at: Date.now(), value };
    return value;
  } catch {
    return FALLBACK;
  }
}
