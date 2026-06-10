/**
 * Drops & recreates all tables with the updated sale_stage enum
 * (removes live_done + post_sale_done, adds sale_done).
 * Run: npx tsx scripts/migrate-v2.ts
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import postgres from "postgres";

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { ssl: "require", max: 1 });

  console.log("→ dropping old schema…");
  await sql.unsafe(`
    drop table if exists activity_log cascade;
    drop table if exists flash_sales cascade;
    drop table if exists sellers cascade;
    drop table if exists users cascade;
    drop type if exists sale_stage cascade;
    drop type if exists seller_stage cascade;
    drop type if exists payout_status cascade;
    drop type if exists role cascade;
  `);

  console.log("→ creating new schema…");
  await sql.unsafe(`
    create type seller_stage as enum(
      'lead','contacted','interested','date_locked','active','recurring','done','churned','denied'
    );
    create type sale_stage as enum(
      'shortlisted','pitched','date_locked','prep_done','sale_done','payout_done','cancelled'
    );
    create type payout_status as enum('na','pending','done','disputed');

    create table users (
      id uuid primary key default gen_random_uuid(),
      name text not null unique,
      created_at timestamptz not null default now()
    );

    create table sellers (
      id uuid primary key default gen_random_uuid(),
      name text not null unique,
      owner_user_id uuid references users(id),
      stage seller_stage not null default 'lead',
      location text,
      avg_price_inr int,
      contact_handle text,
      last_contact_at date,
      next_followup_at date,
      notes text,
      repeat_cadence text,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    );

    create table flash_sales (
      id uuid primary key default gen_random_uuid(),
      fs_number serial not null unique,
      seller_id uuid not null references sellers(id),
      poc_user_id uuid not null references users(id),
      starts_at timestamptz not null,
      duration_min int not null default 90,
      stage sale_stage not null default 'date_locked',
      stream_ids text[],
      customer_discount_pct numeric(5,2),
      seller_borne_pct numeric(5,2),
      cap_inr int,
      payout_status payout_status not null default 'na',
      prep_banner_done bool not null default false,
      prep_scheduled_live_done bool not null default false,
      prep_clevertap_done bool not null default false,
      prep_wa_broadcast_done bool not null default false,
      linkrunner_url text,
      orders_count int,
      net_gmv_inr int,
      notes text,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    );

    create table activity_log (
      id uuid primary key default gen_random_uuid(),
      sale_id uuid references flash_sales(id) on delete cascade,
      seller_id uuid references sellers(id) on delete cascade,
      actor_name text,
      action text not null,
      detail text,
      created_at timestamptz not null default now()
    );
  `);

  console.log("✓ Schema recreated with sale_done stage (no live_done / post_sale_done)");
  await sql.end();
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
