import { sql } from "drizzle-orm";
import { db, schema } from "./client";
import { AREAS, CATALOG } from "./catalog";

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261004);
function pick<T>(xs: readonly T[]): T {
  return xs[Math.floor(rand() * xs.length)];
}
function gaussian() {
  const u = 1 - rand();
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function friendly(pesos: number) {
  const step = pesos < 50 ? 1 : pesos < 200 ? 5 : pesos < 1000 ? 10 : 50;
  return Math.max(step, Math.round(pesos / step) * step);
}

async function main() {
  const reset = process.argv.includes("--reset");
  if (reset) {
    await db.run(sql`DELETE FROM reports`);
    await db.run(sql`DELETE FROM categories`);
    await db.run(sql`DELETE FROM areas`);
  }

  const existing = await db.select().from(schema.categories).limit(1);
  if (existing.length && !reset) {
    console.log("Database already seeded. Use `npm run db:reset` to reseed.");
    return;
  }

  const areaRows = await db
    .insert(schema.areas)
    .values(AREAS.map(({ slug, name }) => ({ slug, name })))
    .returning();
  const areaBySlug = new Map(areaRows.map((a) => [a.slug, a]));

  const now = Date.now();
  let total = 0;

  for (const entry of CATALOG) {
    const [cat] = await db
      .insert(schema.categories)
      .values({
        slug: entry.slug,
        name: entry.name,
        group: entry.group,
        unit: entry.unit,
        tagSchema: entry.tags,
        aliases: entry.aliases,
      })
      .returning();

    const count = Math.round((26 + rand() * 34) * (entry.weight ?? 1));
    const areaPool = AREAS.filter((a) => !entry.areas || entry.areas.includes(a.slug));
    const rows = [];

    for (let i = 0; i < count; i++) {
      const area = pick(areaPool);
      const tags: Record<string, string> = {};
      let price = entry.base * (entry.areas ? 1 : area.mult);
      for (const [key, values] of Object.entries(entry.tags)) {
        // Lean towards the first value so the common variant has the most data.
        const value = rand() < 0.55 ? values[0] : pick(values);
        tags[key] = value;
        price *= entry.mods?.[key]?.[value] ?? 1;
      }
      const haggled = rand() < 0.25;
      if (haggled) price *= 0.9;
      price *= Math.exp(gaussian() * entry.spread);
      // A few deliberately bad reports, so the outlier filter has work to do.
      if (rand() < 0.035) price *= rand() < 0.5 ? 3.2 : 0.3;

      rows.push({
        categoryId: cat.id,
        areaId: areaBySlug.get(area.slug)!.id,
        amount: friendly(price) * 100,
        tags,
        haggled,
        deviceId: `seed-${Math.floor(rand() * 400)}`,
        status: "live" as const,
        isSeed: true,
        createdAt: new Date(now - Math.floor(rand() * 120 * 24 * 3600 * 1000)),
      });
    }
    await db.insert(schema.reports).values(rows);
    total += rows.length;
  }

  console.log(`Seeded ${CATALOG.length} categories, ${AREAS.length} areas, ${total} sample reports.`);
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
