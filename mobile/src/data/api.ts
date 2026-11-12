import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import type { Snapshot } from "./types";

/**
 * Backend URL. Set EXPO_PUBLIC_API_URL for a deployed server; in development we
 * reach the Next.js server on the same machine that runs the Expo dev server.
 */
function resolveBaseUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return `http://${host ?? "localhost"}:3000`;
}

export const API_URL = resolveBaseUrl();

let deviceId: string | null = null;
export async function getDeviceId() {
  if (deviceId) return deviceId;
  const saved = await AsyncStorage.getItem("fp-device").catch(() => null);
  if (saved) return (deviceId = saved);
  const id = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  await AsyncStorage.setItem("fp-device", id).catch(() => {});
  return (deviceId = id);
}

async function withTimeout(input: string, init: RequestInit = {}, ms = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(input, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

export async function fetchSnapshot(): Promise<Snapshot> {
  // The app keeps its own offline copy, so skip the HTTP cache and learn whether we're really online.
  const res = await withTimeout(`${API_URL}/api/snapshot`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Snapshot failed (${res.status})`);
  return res.json();
}

export type ReportInput = {
  category: string;
  area: string;
  /** Pesos */
  amount: number;
  tags: Record<string, string>;
  haggled: boolean;
};

export type ReportResponse =
  | { kind: "saved"; status: "live" | "held"; count: number }
  | { kind: "rejected"; error: string }
  | { kind: "offline" };

export async function postReport(input: ReportInput): Promise<ReportResponse> {
  let res: Response;
  try {
    res = await withTimeout(`${API_URL}/api/reports`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-device-id": await getDeviceId() },
      body: JSON.stringify(input),
    });
  } catch {
    return { kind: "offline" };
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok) return { kind: "saved", status: data.status, count: data.count };
  if (res.status >= 500) return { kind: "offline" };
  return { kind: "rejected", error: data.error ?? "Couldn't save that price." };
}

/* ---------------- AI assistant and scanning ---------------- */

export type ChatMessage = { role: "user" | "assistant"; content: string };

export async function aiStatus(): Promise<boolean | null> {
  try {
    const res = await withTimeout(`${API_URL}/api/assistant`, { cache: "no-store" }, 5000);
    return res.ok ? ((await res.json()) as { enabled: boolean }).enabled : null;
  } catch {
    return null;
  }
}

export async function askAssistant(
  messages: ChatMessage[],
  ctx: { lang: string; area?: string; visitor?: boolean | null },
): Promise<{ ok: true; reply: string; demo: boolean } | { ok: false; error: string | null }> {
  try {
    const res = await withTimeout(
      `${API_URL}/api/assistant`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-device-id": await getDeviceId() },
        body: JSON.stringify({ messages: messages.slice(-20), lang: ctx.lang, area: ctx.area || undefined, visitor: ctx.visitor ?? undefined }),
      },
      90_000,
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, reply: data.reply, demo: Boolean(data.demo) };
    return { ok: false, error: data.error ?? null };
  } catch {
    return { ok: false, error: null };
  }
}

export type ScanItem = {
  original: string;
  translated: string;
  price_pesos: number | null;
  category_slug: string | null;
  check: { verdict: "low" | "normal" | "high"; median: number; p25: number; p75: number; counter: number } | null;
};
export type ScanResult = { demo: boolean; kind: string; sourceLanguage: string; summary: string; items: ScanItem[] };

export async function scanPhoto(base64: string, lang: string, area?: string): Promise<{ ok: true; result: ScanResult } | { ok: false; error: string | null }> {
  try {
    const res = await withTimeout(
      `${API_URL}/api/scan`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-device-id": await getDeviceId() },
        body: JSON.stringify({ image: base64, mediaType: "image/jpeg", lang, area: area || undefined }),
      },
      90_000,
    );
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, result: data as ScanResult };
    return { ok: false, error: data.error ?? null };
  } catch {
    return { ok: false, error: null };
  }
}
