/**
 * Seed the Supabase DB from the real Calendar + Dashboard data.
 *   npx tsx scripts/seed.ts
 * Truncates app tables first, then reinserts.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { seedDatabase } from "../src/db/seed-core";

async function main() {
  const client = postgres(process.env.DATABASE_URL!, { ssl: "require", max: 1 });
  const db = drizzle(client, { schema });
  console.log("→ seeding…");
  const counts = await seedDatabase(db);
  console.log(`✓ ${counts.users} operators`);
  console.log(`✓ ${counts.sellers} sellers`);
  console.log(`✓ ${counts.sales} flash sales`);
  await client.end();
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
