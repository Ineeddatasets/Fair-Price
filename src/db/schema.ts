import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export type TagSchema = Record<string, string[]>;

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  group: text("group").notNull(),
  unit: text("unit").notNull(),
  tagSchema: text("tag_schema", { mode: "json" }).$type<TagSchema>().notNull(),
  aliases: text("aliases", { mode: "json" }).$type<string[]>().notNull(),
});

export const areas = sqliteTable("areas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

export const reports = sqliteTable(
  "reports",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    categoryId: integer("category_id").notNull().references(() => categories.id),
    areaId: integer("area_id").notNull().references(() => areas.id),
    /** Amount in centavos. */
    amount: integer("amount").notNull(),
    tags: text("tags", { mode: "json" }).$type<Record<string, string>>().notNull(),
    haggled: integer("haggled", { mode: "boolean" }).notNull().default(false),
    deviceId: text("device_id").notNull(),
    status: text("status", { enum: ["live", "held"] }).notNull().default("live"),
    isSeed: integer("is_seed", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [
    index("reports_category_idx").on(t.categoryId, t.status),
    index("reports_device_idx").on(t.deviceId, t.createdAt),
  ],
);

export type Category = typeof categories.$inferSelect;
export type Area = typeof areas.$inferSelect;
export type Report = typeof reports.$inferSelect;
