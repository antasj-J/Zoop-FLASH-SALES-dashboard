import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Lazily connect so `next build` (which imports route modules) doesn't crash
// when DATABASE_URL is absent. The error only surfaces on first real query.
const globalForDb = globalThis as unknown as {
  _pg?: ReturnType<typeof postgres>;
  _db?: PostgresJsDatabase<typeof schema>;
};

function init(): PostgresJsDatabase<typeof schema> {
  if (globalForDb._db) return globalForDb._db;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    // Dev fallback: the in-process local DB bootstrapped by instrumentation.ts.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const local = (globalThis as { _localDb?: PostgresJsDatabase<typeof schema> })._localDb;
    if (local) return local;
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and add your Supabase connection string (or run `npm run dev` to use the zero-config local DB).",
    );
  }
  const client = globalForDb._pg ?? postgres(connectionString, { prepare: false, max: 1 });
  if (process.env.NODE_ENV !== "production") globalForDb._pg = client;
  const instance = drizzle(client, { schema });
  globalForDb._db = instance;
  return instance;
}

// Proxy defers connection until a property (e.g. `.select`) is accessed.
export const db = new Proxy({} as PostgresJsDatabase<typeof schema>, {
  get(_target, prop) {
    const real = init();
    const value = real[prop as keyof typeof real];
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { schema };
