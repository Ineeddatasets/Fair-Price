import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { fetchSnapshot, postReport, type ReportInput, type ReportResponse } from "./api";
import type { Snapshot } from "./types";

const SNAPSHOT_KEY = "fp-snapshot-v1";
const QUEUE_KEY = "fp-queue-v1";

type Status = "loading" | "ready" | "offline-cached" | "offline-empty";

type AddResult = ReportResponse | { kind: "queued" };

type DataCtx = {
  snapshot: Snapshot | null;
  status: Status;
  queued: number;
  refresh: () => Promise<void>;
  addReport: (r: ReportInput) => Promise<AddResult>;
};

const Ctx = createContext<DataCtx | null>(null);

/**
 * Offline-first data: the last snapshot is cached on the phone, so search,
 * ranges and quote checks work with no signal. Prices added offline wait in a
 * queue and are sent the next time the app reaches the server.
 */
export function DataProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [queue, setQueue] = useState<ReportInput[]>([]);
  const queueRef = useRef<ReportInput[]>([]);
  const flushing = useRef(false);
  const snapshotRef = useRef<Snapshot | null>(null);
  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  const saveQueue = useCallback((q: ReportInput[]) => {
    queueRef.current = q;
    setQueue(q);
    AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(q)).catch(() => {});
  }, []);

  const flush = useCallback(async () => {
    if (flushing.current || queueRef.current.length === 0) return;
    flushing.current = true;
    const remaining: ReportInput[] = [];
    for (const item of queueRef.current) {
      const res = await postReport(item);
      // Rejected items (rate limit, unknown category) are dropped; offline ones wait.
      if (res.kind === "offline") remaining.push(item);
    }
    saveQueue(remaining);
    flushing.current = false;
  }, [saveQueue]);

  const refresh = useCallback(async () => {
    try {
      await flush();
      const snap = await fetchSnapshot();
      setSnapshot(snap);
      setStatus("ready");
      AsyncStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snap)).catch(() => {});
    } catch {
      setStatus((s) => (s === "ready" ? "ready" : snapshotRef.current ? "offline-cached" : "offline-empty"));
    }
  }, [flush]);

  useEffect(() => {
    (async () => {
      const [cached, q] = await Promise.all([
        AsyncStorage.getItem(SNAPSHOT_KEY).catch(() => null),
        AsyncStorage.getItem(QUEUE_KEY).catch(() => null),
      ]);
      if (q) saveQueue(JSON.parse(q));
      if (cached) {
        snapshotRef.current = JSON.parse(cached);
        setSnapshot(snapshotRef.current);
        setStatus("offline-cached");
      }
      await refresh();
    })();
    const sub = AppState.addEventListener("change", (s) => s === "active" && refresh());
    return () => sub.remove();
  }, [refresh, saveQueue]);

  const addReport = useCallback(
    async (input: ReportInput): Promise<AddResult> => {
      const res = await postReport(input);
      if (res.kind === "offline") {
        saveQueue([...queueRef.current, input]);
        return { kind: "queued" };
      }
      if (res.kind === "saved" && res.status === "live") {
        // Show the new price right away instead of waiting for the next snapshot.
        setSnapshot((snap) => {
          if (!snap) return snap;
          const areaIdx = snap.areas.findIndex((a) => a.slug === input.area);
          const row: Snapshot["reports"][string][number] = [
            Math.round(input.amount * 100),
            Math.max(areaIdx, 0),
            input.tags,
            input.haggled ? 1 : 0,
            Date.now(),
          ];
          return { ...snap, reports: { ...snap.reports, [input.category]: [row, ...(snap.reports[input.category] ?? [])] } };
        });
      }
      return res;
    },
    [saveQueue],
  );

  const value = useMemo(
    () => ({ snapshot, status, queued: queue.length, refresh, addReport }),
    [snapshot, status, queue.length, refresh, addReport],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useData outside DataProvider");
  return v;
}
