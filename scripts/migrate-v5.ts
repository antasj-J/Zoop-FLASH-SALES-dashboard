/**
 * Seller-level Linkrunner link (set once, auto-applied to future lives).
 * Run: npx tsx scripts/migrate-v5.ts
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import postgres from "postgres";

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { ssl: "require", max: 1 });
  await sql.unsafe(`alter table sellers add column if not exists linkrunner_url text;`);
  console.log("✓ sellers.linkrunner_url ready");
  await sql.end();
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
