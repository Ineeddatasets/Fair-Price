/** Mirrors the backend's /api/snapshot response (src/server/queries.ts). */
export type TagSchema = Record<string, string[]>;

export type Category = {
  slug: string;
  name: string;
  group: string;
  unit: string;
  aliases: string[];
  tagSchema: TagSchema;
};

export type Area = { slug: string; name: string };

/** [amount in centavos, area index, tags, haggled, createdAt ms] */
export type SnapshotReport = [number, number, Record<string, string>, 0 | 1, number];

export type Snapshot = {
  generatedAt: number;
  areas: Area[];
  categories: Category[];
  reports: Record<string, SnapshotReport[]>;
};

export type Filters = { area?: string; tags?: Record<string, string> };
