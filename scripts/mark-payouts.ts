import { config } from "dotenv";
config({ path: ".env.local" });
import postgres from "postgres";

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { ssl: "require", max: 1 });
  const res = await sql`
    update flash_sales
    set stage = 'payout_done', payout_status = 'done', updated_at = now()
    where stage = 'sale_done'
    returning fs_number
  `;
  console.log(`✓ Marked ${res.length} sales as Payout Done`);
  await sql.end();
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
