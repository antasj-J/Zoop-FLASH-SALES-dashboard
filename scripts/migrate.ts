import { config } from "dotenv";
config({ path: ".env.local" });

import { readFileSync } from "fs";
import postgres from "postgres";

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { ssl: "require", max: 1 });
  const migration = readFileSync("drizzle/0000_init.sql", "utf8");
  const stmts = migration.split("--> statement-breakpoint").map(s => s.trim()).filter(Boolean);
  for (const s of stmts) {
    try {
      await sql.unsafe(s);
    } catch (e: unknown) {
      const msg = (e as Error).message;
      if (!msg.includes("already exists")) throw e;
    }
  }
  console.log("✓ All tables created in Supabase");
  await sql.end();
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
