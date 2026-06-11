/**
 * Poster-generator integration columns.
 * Run: npx tsx scripts/migrate-v4.ts
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import postgres from "postgres";

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { ssl: "require", max: 1 });
  console.log("→ adding poster columns…");
  await sql.unsafe(`
    alter table sellers
      add column if not exists photo_b64 text,
      add column if not exists poster_category text,
      add column if not exists poster_subcats text[],
      add column if not exists poster_theme text default 'ZOOP Theme';

    alter table flash_sales
      add column if not exists app_banner_b64 text,
      add column if not exists wa_banner_b64 text;

    create table if not exists settings (
      key text primary key,
      value text
    );
  `);
  console.log("✓ poster columns + settings table ready");
  await sql.end();
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
