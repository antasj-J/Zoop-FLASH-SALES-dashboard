import {
  boolean,
  date,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const sellerStageEnum = pgEnum("seller_stage", [
  "lead", "contacted", "interested", "date_locked",
  "active", "recurring", "done", "churned", "denied",
]);

export const saleStageEnum = pgEnum("sale_stage", [
  "shortlisted", "pitched", "date_locked",
  "prep_done", "sale_done", "payout_done", "cancelled",
]);

export const payoutStatusEnum = pgEnum("payout_status", [
  "na", "pending", "done", "disputed",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sellers = pgTable("sellers", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  ownerUserId: uuid("owner_user_id").references(() => users.id),
  stage: sellerStageEnum("stage").notNull().default("lead"),
  location: text("location"),
  avgPriceInr: integer("avg_price_inr"),
  contactHandle: text("contact_handle"),
  lastContactAt: date("last_contact_at"),
  nextFollowupAt: date("next_followup_at"),
  notes: text("notes"),
  repeatCadence: text("repeat_cadence"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const flashSales = pgTable("flash_sales", {
  id: uuid("id").primaryKey().defaultRandom(),
  fsNumber: serial("fs_number").notNull().unique(),
  sellerId: uuid("seller_id").notNull().references(() => sellers.id),
  pocUserId: uuid("poc_user_id").notNull().references(() => users.id),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  durationMin: integer("duration_min").notNull().default(90),
  stage: saleStageEnum("stage").notNull().default("date_locked"),
  streamIds: text("stream_ids").array(),
  customerDiscountPct: numeric("customer_discount_pct", { precision: 5, scale: 2 }),
  sellerBornePct: numeric("seller_borne_pct", { precision: 5, scale: 2 }),
  capInr: integer("cap_inr"),
  payoutStatus: payoutStatusEnum("payout_status").notNull().default("na"),
  prepBannerDone: boolean("prep_banner_done").notNull().default(false),
  prepScheduledLiveDone: boolean("prep_scheduled_live_done").notNull().default(false),
  prepClevertapDone: boolean("prep_clevertap_done").notNull().default(false),
  prepWaBroadcastDone: boolean("prep_wa_broadcast_done").notNull().default(false),
  linkrunnerUrl: text("linkrunner_url"),
  ordersCount: integer("orders_count"),
  netGmvInr: integer("net_gmv_inr"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const activityLog = pgTable("activity_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  saleId: uuid("sale_id").references(() => flashSales.id, { onDelete: "cascade" }),
  sellerId: uuid("seller_id").references(() => sellers.id, { onDelete: "cascade" }),
  actorName: text("actor_name"),
  action: text("action").notNull(),
  detail: text("detail"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type Seller = typeof sellers.$inferSelect;
export type FlashSale = typeof flashSales.$inferSelect;
export type ActivityLog = typeof activityLog.$inferSelect;
