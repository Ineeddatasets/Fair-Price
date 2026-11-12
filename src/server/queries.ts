import "server-only";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/db/client";
import type { Area, Category } from "@/db/schema";
import { checkQuote, computeRange, shouldHold, type QuoteCheck, type Range } from "@/lib/pricing";
import { searchList } from "@/lib/search";

export type Filters = { area?: string; tags?: Record<string, string> };

export type CategorySummary = {
  slug: string;
  name: string;
  group: string;
  unit: string;
  variant: Record<string, string>;
  range: Range;
};

export type RecentReport = {
  id: number;
  amount: number;
  area: string;
  tags: Record<string, string>;
  haggled: boolean;
  createdAt: number;
};

export type CategoryStats = {
  range: Range;
  recent: RecentReport[];
};

export const GROUPS = ["Transport", "Home services", "Repairs", "Personal care", "Market"] as const;

export async function listAreas(): Promise<Area[]> {
  return db.select().from(schema.areas).orderBy(schema.areas.id);
}

export type CategoryOption = Pick<Category, "slug" | "name" | "group" | "unit" | "aliases" | "tagSchema">;

export async function listCategoryOptions(): Promise<CategoryOption[]> {
  return db
    .select({
      slug: schema.categories.slug,
      name: schema.categories.name,
      group: schema.categories.group,
      unit: schema.categories.unit,
      aliases: schema.categories.aliases,
      tagSchema: schema.categories.tagSchema,
    })
    .from(schema.categories)
    .orderBy(schema.categories.id);
}

export async function getCategory(slug: string): Promise<Category | undefined> {
  const [row] = await db.select().from(schema.categories).where(eq(schema.categories.slug, slug));
  return row;
}

/** The most common variant of a category: the first value of every tag. */
export function defaultVariant(cat: Category): Record<string, string> {
  return Object.fromEntries(Object.entries(cat.tagSchema).map(([k, v]) => [k, v[0]]));
}

async function liveRows(categoryId: number) {
  return db
    .select({
      id: schema.reports.id,
      amount: schema.reports.amount,
      tags: schema.reports.tags,
      haggled: schema.reports.haggled,
      createdAt: schema.reports.createdAt,
      areaSlug: schema.areas.slug,
      areaName: schema.areas.name,
    })
    .from(schema.reports)
    .innerJoin(schema.areas, eq(schema.areas.id, schema.reports.areaId))
    .where(and(eq(schema.reports.categoryId, categoryId), eq(schema.reports.status, "live")))
    .orderBy(desc(schema.reports.createdAt));
}

type LiveRow = Awaited<ReturnType<typeof liveRows>>[number];

function applyFilters(rows: LiveRow[], f: Filters) {
  return rows.filter((r) => {
    if (f.area && r.areaSlug !== f.area) return false;
    for (const [k, v] of Object.entries(f.tags ?? {})) if (v && r.tags[k] !== v) return false;
    return true;
  });
}

export async function getStats(cat: Category, f: Filters): Promise<CategoryStats> {
  const rows = applyFilters(await liveRows(cat.id), f);
  return {
    range: computeRange(rows.map((r) => r.amount)),
    recent: rows.slice(0, 8).map((r) => ({
      id: r.id,
      amount: r.amount,
      area: r.areaName,
      tags: r.tags,
      haggled: r.haggled,
      createdAt: r.createdAt.getTime(),
    })),
  };
}

async function summarize(cat: Category): Promise<CategorySummary> {
  const rows = await liveRows(cat.id);
  const variant = defaultVariant(cat);
  const narrowed = applyFilters(rows, { tags: variant });
  const useVariant = computeRange(narrowed.map((r) => r.amount)).enough;
  return {
    slug: cat.slug,
    name: cat.name,
    group: cat.group,
    unit: cat.unit,
    variant: useVariant ? variant : {},
    range: computeRange((useVariant ? narrowed : rows).map((r) => r.amount)),
  };
}

export async function listSummaries(): Promise<CategorySummary[]> {
  const cats = await db.select().from(schema.categories).orderBy(schema.categories.id);
  return Promise.all(cats.map(summarize));
}

export async function searchCategories(query: string): Promise<CategorySummary[]> {
  const cats = await db.select().from(schema.categories);
  return Promise.all(searchList(query, cats).map(summarize));
}

export type AddReportInput = {
  category: string;
  area: string;
  amount: number;
  tags: Record<string, string>;
  haggled: boolean;
  deviceId: string;
};

export type AddReportResult =
  | { ok: true; status: "live" | "held"; count: number }
  | { ok: false; error: string; code: "not_found" | "rate_limited" | "invalid" };

export async function addReport(input: AddReportInput): Promise<AddReportResult> {
  const cat = await getCategory(input.category);
  const [area] = await db.select().from(schema.areas).where(eq(schema.areas.slug, input.area));
  if (!cat || !area) return { ok: false, code: "not_found", error: "Pick a category and area from the list." };

  // Only keep tags the category actually defines.
  const tags: Record<string, string> = {};
  for (const [k, v] of Object.entries(input.tags)) {
    if (cat.tagSchema[k]?.includes(v)) tags[k] = v;
  }

  const now = Date.now();
  const recent = await db
    .select({ categoryId: schema.reports.categoryId, createdAt: schema.reports.createdAt })
    .from(schema.reports)
    .where(and(eq(schema.reports.deviceId, input.deviceId), gte(schema.reports.createdAt, new Date(now - 3600_000))));
  if (recent.length >= 10) {
    return { ok: false, code: "rate_limited", error: "That's a lot of prices in one hour. Try again a bit later." };
  }
  if (recent.some((r) => r.categoryId === cat.id && r.createdAt.getTime() > now - 600_000)) {
    return { ok: false, code: "rate_limited", error: "You just added a price for this. Give it ten minutes." };
  }

  const peers = applyFilters(await liveRows(cat.id), { tags });
  const status = shouldHold(input.amount, peers.map((r) => r.amount)) ? "held" : "live";

  await db.insert(schema.reports).values({
    categoryId: cat.id,
    areaId: area.id,
    amount: input.amount,
    tags,
    haggled: input.haggled,
    deviceId: input.deviceId,
    status,
    isSeed: false,
    createdAt: new Date(now),
  });

  return { ok: true, status, count: peers.length + (status === "live" ? 1 : 0) };
}

/**
 * Everything the mobile app needs to work offline: catalog, areas and every live
 * report as a compact tuple [amount, areaIndex, tags, haggled, createdAt].
 */
export type SnapshotReport = [number, number, Record<string, string>, 0 | 1, number];
export type Snapshot = {
  generatedAt: number;
  areas: { slug: string; name: string }[];
  categories: CategoryOption[];
  reports: Record<string, SnapshotReport[]>;
};

export async function buildSnapshot(): Promise<Snapshot> {
  const [areaRows, categories, rows] = await Promise.all([
    listAreas(),
    listCategoryOptions(),
    db
      .select({
        slug: schema.categories.slug,
        amount: schema.reports.amount,
        areaId: schema.reports.areaId,
        tags: schema.reports.tags,
        haggled: schema.reports.haggled,
        createdAt: schema.reports.createdAt,
      })
      .from(schema.reports)
      .innerJoin(schema.categories, eq(schema.categories.id, schema.reports.categoryId))
      .where(eq(schema.reports.status, "live"))
      .orderBy(desc(schema.reports.createdAt)),
  ]);
  const areaIndex = new Map(areaRows.map((a, i) => [a.id, i]));
  const reports: Record<string, SnapshotReport[]> = {};
  for (const r of rows) {
    (reports[r.slug] ??= []).push([r.amount, areaIndex.get(r.areaId) ?? 0, r.tags, r.haggled ? 1 : 0, r.createdAt.getTime()]);
  }
  return {
    generatedAt: Date.now(),
    areas: areaRows.map(({ slug, name }) => ({ slug, name })),
    categories,
    reports,
  };
}

/** Real comparisons from the data, used on the landing page. */
export async function landingFacts() {
  const median = async (slug: string, f: Filters) => {
    const cat = await getCategory(slug);
    if (!cat) return null;
    const { range } = await getStats(cat, f);
    return range.enough ? range : null;
  };
  const [hero, triLocal, triTourist, taxiDay, taxiNight, ac1, ac2] = await Promise.all([
    median("aircon-cleaning", { area: "makati", tags: { type: "split" } }),
    median("tricycle-short-trip", { tags: { buyer: "local" } }),
    median("tricycle-short-trip", { tags: { buyer: "tourist" } }),
    median("taxi-naia-to-makati", { tags: { time: "day" } }),
    median("taxi-naia-to-makati", { tags: { time: "night" } }),
    median("aircon-cleaning", { tags: { type: "split", size: "1HP" } }),
    median("aircon-cleaning", { tags: { type: "split", size: "2HP+" } }),
  ]);
  const [counts] = await db
    .select({
      total: sql<number>`count(*)`,
      haggled: sql<number>`sum(case when ${schema.reports.haggled} then 1 else 0 end)`,
    })
    .from(schema.reports)
    .where(eq(schema.reports.status, "live"));
  return {
    hero,
    tricycle: triLocal && triTourist ? { local: triLocal.median, tourist: triTourist.median } : null,
    taxi: taxiDay && taxiNight ? { day: taxiDay.median, night: taxiNight.median } : null,
    aircon: ac1 && ac2 ? { small: ac1.median, large: ac2.median } : null,
    haggledShare: counts.total ? counts.haggled / counts.total : 0,
    totalReports: counts.total,
  };
}

export type QuoteResult ={ stats: CategoryStats; check: QuoteCheck | null };

export async function runQuoteCheck(cat: Category, f: Filters, quote: number): Promise<QuoteResult> {
  const stats = await getStats(cat, f);
  return { stats, check: stats.range.enough ? checkQuote(quote, stats.range) : null };
}
