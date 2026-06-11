/**
 * Adds performance-metric columns to flash_sales (the old Dashboard tab).
 * Run: npx tsx scripts/migrate-v3.ts
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import postgres from "postgres";

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { ssl: "require", max: 1 });
  console.log("→ adding metric columns…");
  await sql.unsafe(`
    alter table flash_sales
      add column if not exists zoop_followers int,
      add column if not exists in_live_signups int,
      add column if not exists downloads_driven int,
      add column if not exists purchases_by_downloaders int,
      add column if not exists view_starts int,
      add column if not exists unique_viewers int,
      add column if not exists watched_3min int,
      add column if not exists peak_concurrent int,
      add column if not exists add_to_carts int,
      add column if not exists seller_attributed_orders int,
      add column if not exists unattributed_orders int,
      add column if not exists paid_campaign_orders int,
      add column if not exists unique_buyers int,
      add column if not exists meta_spend_inr int,
      add column if not exists aisensy_inr int,
      add column if not exists discounts_inr int,
      add column if not exists total_costs_inr int,
      add column if not exists profit_loss_inr int;
  `);
  console.log("✓ metric columns added");
  await sql.end();
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
