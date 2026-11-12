import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";

/** Same tokens as the web app: cool neutrals plus one acid-lime accent. */
const light = {
  bg: "#F2F3F0",
  surface: "#FAFBF8",
  surface2: "#E7E9E3",
  ink: "#121413",
  ink2: "#4A4F4B",
  ink3: "#8B908B",
  line: "#D9DCD5",
  accent: "#C6F432",
  accentInk: "#121413",
  accentSoft: "rgba(198,244,50,0.42)",
  shadow: "#121413",
};

const dark: typeof light = {
  bg: "#0E100F",
  surface: "#151816",
  surface2: "#1E221F",
  ink: "#E9EBE6",
  ink2: "#A3A8A2",
  ink3: "#5E635E",
  line: "#262A27",
  accent: "#C6F432",
  accentInk: "#121413",
  accentSoft: "rgba(198,244,50,0.22)",
  shadow: "#000000",
};

export type Colors = typeof light;
export type Scheme = "light" | "dark";

export const font = {
  regular: "Geist_400Regular",
  medium: "Geist_500Medium",
  semibold: "Geist_600SemiBold",
  bold: "Geist_700Bold",
} as const;

export const radius = { panel: 20, inner: 14, pill: 999 } as const;

type ThemeCtx = { c: Colors; scheme: Scheme; toggle: () => void };
const Ctx = createContext<ThemeCtx | null>(null);
const KEY = "fp-theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme() === "dark" ? "dark" : "light";
  const [override, setOverride] = useState<Scheme | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => (v === "light" || v === "dark") && setOverride(v))
      .catch(() => {});
  }, []);

  const scheme = override ?? system;
  const toggle = useCallback(() => {
    const next = scheme === "dark" ? "light" : "dark";
    setOverride(next);
    AsyncStorage.setItem(KEY, next).catch(() => {});
  }, [scheme]);

  const value = useMemo(() => ({ c: scheme === "dark" ? dark : light, scheme, toggle }), [scheme, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useTheme outside ThemeProvider");
  return v;
}
