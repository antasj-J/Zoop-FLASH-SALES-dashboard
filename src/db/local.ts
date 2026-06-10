/**
 * Zero-config local dev database. When DATABASE_URL is unset (and not in
 * production), the app runs against an in-process Postgres (pglite) that is
 * migrated + seeded once at server startup via `src/instrumentation.ts`.
 * Production is unaffected — it uses the real Supabase connection.
 *
 * pglite + the seed import are loaded dynamically so they never enter the
 * production bundle (pglite is a devDependency).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PgDatabase } from "drizzle-orm/pg-core";
import * as schema from "./schema";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LocalDb = PgDatabase<any, typeof schema, any>;

const g = globalThis as unknown as { _localDb?: LocalDb; _localReady?: Promise<void> };

export function getLocalDb(): LocalDb | undefined {
  return g._localDb;
}

/** Idempotent: create the in-memory DB, apply the migration, seed it. */
export async function bootstrapLocalDb(): Promise<void> {
  if (g._localReady) return g._localReady;
  g._localReady = (async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { seedDatabase } = await import("./seed-core");

    const client = new PGlite(); // in-memory; resets on restart — fine for dev
    const db = drizzle(client, { schema }) as unknown as LocalDb;

    const sqlText = readFileSync(join(process.cwd(), "drizzle", "0000_init.sql"), "utf8");
    for (const stmt of sqlText.split("--> statement-breakpoint")) {
      const s = stmt.trim();
      if (s) await client.exec(s);
    }

    await seedDatabase(db);
    g._localDb = db;
    console.log("✓ local dev DB ready (in-process Postgres, seeded). Login: amj@zoop.app / zoop1234");
  })();
  return g._localReady;
}
