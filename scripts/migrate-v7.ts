import { config } from "dotenv"; config({ path: ".env.local" });
import postgres from "postgres";
async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { ssl: "require", max: 1 });
  await sql.unsafe(`alter table flash_sales add column if not exists prep_skipped text[] default '{}';`);
  console.log("✓ flash_sales.prep_skipped ready");
  await sql.end(); process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
