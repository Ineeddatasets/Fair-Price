import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { formatPeso } from "@shared/pricing";
import { CATEGORY_NAMES, UNITS } from "@/i18n/catalog";
import { DICTS, detectLang, type Lang } from "@/i18n";
import { API_URL } from "./api";

export type Prefs = {
  lang: Lang;
  /** Second currency to show next to pesos, or null for pesos only. */
  currency: string | null;
  visitor: boolean | null;
  /** Last area the person picked, used as a sensible default and for the assistant. */
  area: string;
  onboarded: boolean;
};

export type Rates = { updated: string; approximate: boolean; rates: Record<string, number> };

export const CURRENCIES: { code: string; name: string }[] = [
  { code: "USD", name: "US dollar" },
  { code: "KRW", name: "Korean won" },
  { code: "JPY", name: "Japanese yen" },
  { code: "CNY", name: "Chinese yuan" },
  { code: "EUR", name: "Euro" },
  { code: "AUD", name: "Australian dollar" },
  { code: "GBP", name: "British pound" },
  { code: "SGD", name: "Singapore dollar" },
  { code: "TWD", name: "Taiwan dollar" },
  { code: "HKD", name: "Hong Kong dollar" },
  { code: "CAD", name: "Canadian dollar" },
  { code: "MYR", name: "Malaysian ringgit" },
];

/** A sensible currency for each app language, offered first during setup. */
export const LANG_CURRENCY: Record<Lang, string> = { en: "USD", ko: "KRW", ja: "JPY", zh: "CNY", es: "EUR" };

const PREFS_KEY = "fp-prefs-v1";
const RATES_KEY = "fp-rates-v1";

type Ctx = {
  prefs: Prefs;
  ready: boolean;
  rates: Rates | null;
  update: (patch: Partial<Prefs>) => void;
};

const PrefsCtx = createContext<Ctx | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(() => ({ lang: detectLang(), currency: null, visitor: null, area: "", onboarded: false }));
  const [ready, setReady] = useState(false);
  const [rates, setRates] = useState<Rates | null>(null);

  useEffect(() => {
    (async () => {
      const [p, r] = await Promise.all([
        AsyncStorage.getItem(PREFS_KEY).catch(() => null),
        AsyncStorage.getItem(RATES_KEY).catch(() => null),
      ]);
      if (p) setPrefs((cur) => ({ ...cur, ...JSON.parse(p) }));
      if (r) setRates(JSON.parse(r));
      setReady(true);
      try {
        const res = await fetch(`${API_URL}/api/rates`);
        if (res.ok) {
          const fresh = (await res.json()) as Rates;
          setRates(fresh);
          AsyncStorage.setItem(RATES_KEY, JSON.stringify(fresh)).catch(() => {});
        }
      } catch {
        // Offline: keep the cached rates.
      }
    })();
  }, []);

  const update = useCallback((patch: Partial<Prefs>) => {
    setPrefs((cur) => {
      const next = { ...cur, ...patch };
      AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(() => ({ prefs, ready, rates, update }), [prefs, ready, rates, update]);
  return <PrefsCtx.Provider value={value}>{children}</PrefsCtx.Provider>;
}

export function usePrefs() {
  const v = useContext(PrefsCtx);
  if (!v) throw new Error("usePrefs outside PrefsProvider");
  return v;
}

/** Translations plus helpers for server data (category names, units, tags) in the chosen language. */
export function useT() {
  const { prefs } = usePrefs();
  const lang = prefs.lang;
  return useMemo(() => {
    const t = DICTS[lang];
    return {
      t,
      lang,
      catName: (c: { slug: string; name: string }) => (lang === "en" ? undefined : CATEGORY_NAMES[c.slug]?.[lang]) ?? c.name,
      unit: (u: string) => (lang === "en" ? undefined : UNITS[u]?.[lang]) ?? u,
      tagLabel: (k: string) => t.tagLabels[k] ?? k,
      tagValue: (v: string) => t.tagValues[v] ?? v,
      group: (g: string) => t.groups[g] ?? g,
    };
  }, [lang]);
}

/** Pesos first, plus an approximate amount in the person's own currency when they chose one. */
export function useMoney() {
  const { prefs, rates } = usePrefs();
  return useMemo(() => {
    const rate = prefs.currency && rates ? rates.rates[prefs.currency] : undefined;
    const fmt = (() => {
      if (!prefs.currency || !rate) return null;
      try {
        return new Intl.NumberFormat(undefined, {
          style: "currency",
          currency: prefs.currency,
          maximumFractionDigits: ["KRW", "JPY", "TWD"].includes(prefs.currency) ? 0 : 2,
        });
      } catch {
        return null;
      }
    })();
    return {
      peso: formatPeso,
      /** e.g. "≈ US$16.34", or null when no second currency is set. */
      alt: (centavos: number) => (fmt && rate ? `≈ ${fmt.format((centavos / 100) * rate)}` : null),
    };
  }, [prefs.currency, rates]);
}
