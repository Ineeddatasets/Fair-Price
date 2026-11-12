import { getLocales } from "expo-localization";
import { en, type Dict } from "./en";
import { es } from "./es";
import { ja } from "./ja";
import { ko } from "./ko";
import { zh } from "./zh";

export type Lang = "en" | "ko" | "ja" | "zh" | "es";

export const DICTS: Record<Lang, Dict> = { en, ko, ja, zh, es };

/** Shown in each language's own name, so a visitor can always find theirs. */
export const LANG_NAMES: Record<Lang, string> = { en: "English", ko: "한국어", ja: "日本語", zh: "中文", es: "Español" };

export const CJK = new Set<Lang>(["ko", "ja", "zh"]);

export function detectLang(): Lang {
  try {
    const code = getLocales()[0]?.languageCode ?? "en";
    return (code in DICTS ? code : "en") as Lang;
  } catch {
    return "en";
  }
}
