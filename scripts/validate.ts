/**
 * End-to-end logic validation against an in-memory Postgres (pglite).
 * Applies the real migration, seeds the clash demo, and checks the
 * join + clash detection + IST time helpers. Run: npx tsx scripts/validate.ts
 */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { findClashes } from "../src/lib/clash";
import { istToUtc, formatTimeRange, formatDateIST } from "../src/lib/time";

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error("✗ FAIL:", msg);
    process.exit(1);
  }
  console.log("✓", msg);
}

async function main() {
  const db = new PGlite();
  const sql = readFileSync("drizzle/0000_init.sql", "utf8");
  for (const stmt of sql.split("--> statement-breakpoint")) {
    const s = stmt.trim();
    if (s) await db.exec(s);
  }
  console.log("✓ migration applied (4 tables, 4 enums)");

  // users
  const u = await db.query<{ id: string; name: string }>(
    `insert into users (email,name,role) values
       ('antas@zoop.app','Antas','operator'),
       ('sanchi@zoop.app','Sanchi','operator')
     returning id, name`,
  );
  const antas = u.rows[0].id;
  const sanchi = u.rows[1].id;

  const sel = await db.query<{ id: string; name: string }>(
    `insert into sellers (name, owner_user_id, stage) values
       ('Ranjana Creations', $1, 'active'),
       ('Khushi Pinku', $2, 'active')
     returning id, name`,
    [sanchi, antas],
  );
  const ranjana = sel.rows[0].id;
  const khushi = sel.rows[1].id;

  // Two overlapping lives on 2026-06-12 (the seeded clash demo).
  const a = istToUtc("2026-06-12", "18:00").toISOString();
  const b = istToUtc("2026-06-12", "18:30").toISOString();
  await db.query(
    `insert into flash_sales (seller_id, poc_user_id, starts_at, duration_min, stage, customer_discount_pct, seller_borne_pct, payout_status)
     values ($1,$2,$3,90,'date_locked',20,10,'na'), ($4,$5,$6,90,'date_locked',20,10,'na')`,
    [ranjana, sanchi, a, khushi, antas, b],
  );

  // The join used by getSales()
  const join = await db.query<{
    fs_number: number;
    seller: string;
    poc: string;
    starts_at: string;
    duration_min: number;
    stage: string;
    customer_discount_pct: string;
    seller_borne_pct: string;
  }>(
    `select fs.fs_number, s.name as seller, u.name as poc, fs.starts_at,
            fs.duration_min, fs.stage, fs.customer_discount_pct, fs.seller_borne_pct
     from flash_sales fs
     join sellers s on s.id = fs.seller_id
     join users u on u.id = fs.poc_user_id
     order by fs.starts_at`,
  );
  assert(join.rows.length === 2, "join returns both sales with seller + poc names");
  assert(join.rows[0].seller === "Ranjana Creations" && join.rows[0].poc === "Sanchi", "join maps names correctly");
  assert(join.rows[0].fs_number === 1 && join.rows[1].fs_number === 2, "fs_number auto-increments (FS001, FS002)");

  // zoop_borne derived
  const zoop = +join.rows[0].customer_discount_pct - +join.rows[0].seller_borne_pct;
  assert(zoop === 10, "zoop-borne % derives as customer − seller (20 − 10 = 10)");

  // clash detection
  const candidates = join.rows.map((r, i) => ({
    id: String(i),
    fsNumber: r.fs_number,
    sellerName: r.seller,
    startsAt: new Date(r.starts_at).toISOString(),
    durationMin: r.duration_min,
    stage: r.stage,
  }));
  const clashes = findClashes("0", new Date(a), 90, candidates);
  assert(clashes.length === 1 && clashes[0].fsNumber === 2, "clash detector flags the overlapping 18:30 sale");

  // non-overlapping does NOT clash
  const c2 = istToUtc("2026-06-12", "20:30").toISOString();
  const none = findClashes("x", new Date(c2), 90, candidates);
  assert(none.length === 0, "20:30 sale does not clash with 18:00–19:30");

  // IST formatting
  const range = formatTimeRange(a, 90);
  assert(range === "6:00–7:30 PM", `time range formats in IST: got "${range}"`);
  assert(formatDateIST(a, "d MMM yyyy") === "12 Jun 2026", "date formats in IST");

  // cancelled never clashes
  const withCancel = [...candidates, { id: "c", fsNumber: 9, sellerName: "X", startsAt: a, durationMin: 90, stage: "cancelled" }];
  const cl = findClashes("0", new Date(a), 90, withCancel);
  assert(!cl.some((c) => c.stage === "cancelled"), "cancelled sales are excluded from clashes");

  console.log("\nAll validations passed ✅");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
