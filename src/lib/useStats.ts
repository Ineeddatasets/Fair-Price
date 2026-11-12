"use client";

import { useEffect, useRef, useState } from "react";
import type { CategoryStats } from "@/server/queries";

export function filterQuery(area: string, tags: Record<string, string>) {
  const q = new URLSearchParams();
  if (area) q.set("area", area);
  for (const [k, v] of Object.entries(tags)) if (v) q.set(`tag.${k}`, v);
  return q.toString();
}

/** Fetches stats for a category whenever the filters change. Skips the first run when initial data is given. */
export function useStats(slug: string | null, area: string, tags: Record<string, string>, initial?: CategoryStats) {
  const [stats, setStats] = useState<CategoryStats | null>(initial ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = slug ? `${slug}?${filterQuery(area, tags)}` : "";
  const first = useRef(Boolean(initial));

  useEffect(() => {
    if (!slug) {
      setStats(null);
      return;
    }
    if (first.current) {
      first.current = false;
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    fetch(`/api/categories/${key}`, { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json() as Promise<CategoryStats>;
      })
      .then(setStats)
      .catch((e) => {
        if (!ctrl.signal.aborted) setError("Couldn't load prices. Check your connection and try again.");
        void e;
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [key, slug]);

  return { stats, loading, error, setStats };
}
