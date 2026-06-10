/**
 * Seed the Supabase DB from the real Google-Sheet export.
 *   npx tsx scripts/seed.ts
 * Truncates app tables first, then reinserts. Password for all users: zoop1234.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { db } from "../src/db";
import { seedDatabase } from "../src/db/seed-core";
const SEED_PASSWORD = "(no password needed — open access app)";

async function main() {
  console.log("→ seeding…");
  const counts = await seedDatabase(db);
  console.log(`✓ ${counts.users} users (password: ${SEED_PASSWORD})`);
  console.log(`✓ ${counts.sellers} sellers`);
  console.log(`✓ ${counts.sales} flash sales`);
  console.log("Done. Log in with amj@zoop.app / zoop1234");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
