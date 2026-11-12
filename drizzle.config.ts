import { defineConfig } from "drizzle-kit";

// With DATABASE_URL set (see .env.turso.example) this targets the hosted Turso database;
// otherwise the local SQLite file used in development.
const remote = process.env.DATABASE_URL;

export default remote
  ? defineConfig({
      schema: "./src/db/schema.ts",
      dialect: "turso",
      dbCredentials: { url: remote, authToken: process.env.DATABASE_AUTH_TOKEN },
    })
  : defineConfig({
      schema: "./src/db/schema.ts",
      dialect: "sqlite",
      dbCredentials: { url: "file:./data/fairprice.db" },
    });
