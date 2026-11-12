import { computeRange, type Range } from "@shared/pricing";
import type { Category, Filters, Snapshot, SnapshotReport } from "./types";

export type Recent = { amount: number; area: string; tags: Record<string, string>; haggled: boolean; createdAt: number };
export type Stats = { range: Range; recent: Recent[] };
export type Summary = { category: Category; variant: Record<string, string>; range: Range };

function filterRows(snap: Snapshot, slug: string, f: Filters): SnapshotReport[] {
  const areaIdx = f.area ? snap.areas.findIndex((a) => a.slug === f.area) : -1;
  return (snap.reports[slug] ?? []).filter(([, a, tags]) => {
    if (areaIdx >= 0 && a !== areaIdx) return false;
    for (const [k, v] of Object.entries(f.tags ?? {})) if (v && tags[k] !== v) return false;
    return true;
  });
}

/** Same rules as the server: IQR outlier filter, minimum 5 reports. Runs fully offline. */
export function statsFor(snap: Snapshot, slug: string, f: Filters): Stats {
  const rows = filterRows(snap, slug, f);
  return {
    range: computeRange(rows.map((r) => r[0])),
    recent: rows.slice(0, 8).map(([amount, a, tags, haggled, createdAt]) => ({
      amount,
      area: snap.areas[a]?.name ?? "",
      tags,
      haggled: haggled === 1,
      createdAt,
    })),
  };
}

export function defaultVariant(cat: Category) {
  return Object.fromEntries(Object.entries(cat.tagSchema).map(([k, v]) => [k, v[0]]));
}

/** Range for the most common variant when it has enough data, else for everything. */
export function summarize(snap: Snapshot, cat: Category): Summary {
  const variant = defaultVariant(cat);
  const narrow = statsFor(snap, cat.slug, { tags: variant }).range;
  if (narrow.enough) return { category: cat, variant, range: narrow };
  return { category: cat, variant: {}, range: statsFor(snap, cat.slug, {}).range };
}

/** Reads `tag.size=1.5HP` style route params. */
export function tagsFromParams(params: Record<string, string | string[] | undefined>) {
  const tags: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) if (k.startsWith("tag.") && typeof v === "string" && v) tags[k.slice(4)] = v;
  return tags;
}
