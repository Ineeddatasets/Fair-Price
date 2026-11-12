import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import path from "node:path";
import * as schema from "./schema";

/**
 * Local development uses the SQLite file in data/. Hosted deployments set
 * DATABASE_URL (a Turso libsql:// URL) and DATABASE_AUTH_TOKEN.
 */
const url = process.env.DATABASE_URL ?? `file:${path.join(process.cwd(), "data", "fairprice.db")}`;
const authToken = process.env.DATABASE_AUTH_TOKEN || undefined;

const globalForDb = globalThis as unknown as { __fpClient?: ReturnType<typeof createClient> };
const client = globalForDb.__fpClient ?? createClient({ url, authToken });
if (process.env.NODE_ENV !== "production") globalForDb.__fpClient = client;

export const db = drizzle(client, { schema });
export { schema };
