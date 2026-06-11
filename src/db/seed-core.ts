/**
 * Seed from the real Calendar + Dashboard data the team provided.
 * Calendar list = authoritative for date/time/status (drives the calendar).
 * Dashboard metrics attached inline to completed sales.
 *
 * Stages: Tentative=pitched, Scheduled=date_locked, Confirmed=prep_done,
 *         Done=sale_done, Cancelled=cancelled
 */
import { sql } from "drizzle-orm";
import type { PgDatabase } from "drizzle-orm/pg-core";
import { users, sellers, flashSales, activityLog } from "./schema";
import { istToUtc } from "@/lib/time";
import type { SaleStage, SellerStage } from "@/lib/domain";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDb = PgDatabase<any, typeof import("./schema"), any>;

const OPERATORS = ["Antas", "Aneemesh", "Surbhi", "Pooja", "Sanchi", "Raghav"];

const SELLER_OWNER: Record<string, string> = {
  "Style & Fashion": "Antas",
  "Indian Culture": "Antas",
  "Ranjana Creations": "Sanchi",
  "The Ethnic Store": "Antas",
  "Aaina's Women Wear": "Antas",
  "Gurunanak": "Aneemesh",
  "SG Kurtiz": "Antas",
  "Khushi Pinku": "Aneemesh",
  "Keshvi": "Antas",
  "Taana Baana Chikankari": "Sanchi",
  "Gayatri Fashion": "Pooja",
  "Trendy Trends": "Aneemesh",
  "DreamzbyShelly": "Surbhi",
  "Aadhya": "Pooja",
  "Jaipur Karigari": "Antas",
  "Mor by Moomal": "Surbhi",
  "Safari Saree": "Raghav",
  "Fashion Craze": "Aneemesh",
  "Dress It Up": "Antas",
  "gs fabrics": "Raghav",
  "Bhavya Collection": "Pooja",
  "Unique Boutique": "Surbhi",
  "Eeja Apparels": "Pooja",
  "Ellite Collection": "Surbhi",
};

const SELLER_STAGE: Record<string, SellerStage> = {
  "Style & Fashion": "recurring",
  "The Ethnic Store": "recurring",
  "SG Kurtiz": "recurring",
  "Jaipur Karigari": "recurring",
  "Ranjana Creations": "recurring",
  "Khushi Pinku": "active",
  "Aaina's Women Wear": "active",
  "Taana Baana Chikankari": "active",
  "Indian Culture": "active",
  "Gurunanak": "done",
  "Keshvi": "done",
  "Gayatri Fashion": "active",
  "Trendy Trends": "done",
  "DreamzbyShelly": "active",
  "Aadhya": "active",
  "Fashion Craze": "active",
  "Dress It Up": "active",
  "gs fabrics": "active",
  "Bhavya Collection": "active",
  "Unique Boutique": "active",
  "Eeja Apparels": "interested",
  "Mor by Moomal": "interested",
  "Safari Saree": "interested",
  "Ellite Collection": "interested",
};

interface Metrics {
  followers?: number; signups?: number; downloads?: number; viewStarts?: number;
  uniqViewers?: number; watched3?: number; peak?: number; carts?: number;
  orders?: number; buyers?: number; meta?: number; aisensy?: number;
  discounts?: number; totalCosts?: number; gmv?: number; profit?: number;
  streamIds?: string[];
}

type SeedSale = {
  seller: string; date: string; time: string; stage: SaleStage;
  payout?: "na" | "pending" | "done"; m?: Metrics;
};

const SALES: SeedSale[] = [
  // ── MAY 2026 (all Done, with dashboard metrics) ──
  { seller: "Style & Fashion", date: "2026-05-13", time: "16:00", stage: "sale_done", payout: "done",
    m: { streamIds: ["37412"], followers: 1000, signups: 30, viewStarts: 3050, uniqViewers: 921, watched3: 323, peak: 75, carts: 196, orders: 62, buyers: 41, meta: 3994, aisensy: 5360, discounts: 5281, totalCosts: 14635, gmv: 31933, profit: 17298 } },
  { seller: "Indian Culture", date: "2026-05-19", time: "21:00", stage: "sale_done", payout: "done",
    m: { streamIds: ["38344"], followers: 50, signups: 26, viewStarts: 1383, uniqViewers: 668, watched3: 157, peak: 32, carts: 135, orders: 10, buyers: 8, meta: 4604, aisensy: 2898, discounts: 900, totalCosts: 8402, gmv: 6736, profit: -1666 } },
  { seller: "Ranjana Creations", date: "2026-05-20", time: "16:00", stage: "sale_done", payout: "done",
    m: { streamIds: ["38518"], followers: 100, signups: 47, viewStarts: 1528, uniqViewers: 627, watched3: 116, peak: 37, carts: 94, orders: 14, buyers: 10, meta: 5245, aisensy: 3885, discounts: 4801, totalCosts: 13931, gmv: 23440, profit: 9509 } },
  { seller: "The Ethnic Store", date: "2026-05-21", time: "13:00", stage: "sale_done", payout: "done",
    m: { streamIds: ["38739"], followers: 300, signups: 97, viewStarts: 2806, uniqViewers: 849, watched3: 244, peak: 55, carts: 710, orders: 39, buyers: 25, meta: 2300, aisensy: 1170, discounts: 10327, totalCosts: 13797, gmv: 50419, profit: 36622 } },
  { seller: "Style & Fashion", date: "2026-05-23", time: "16:00", stage: "sale_done", payout: "done",
    m: { streamIds: ["39490"], followers: 1200, signups: 40, viewStarts: 1064, uniqViewers: 380, watched3: 140, peak: 36, carts: 60, orders: 27, buyers: 20, meta: 6262, aisensy: 668, discounts: 3503, totalCosts: 10433, gmv: 15178, profit: 4745 } },
  { seller: "Aaina's Women Wear", date: "2026-05-26", time: "13:00", stage: "sale_done", payout: "done",
    m: { streamIds: ["40213"], followers: 140, signups: 77, downloads: 12, viewStarts: 628, uniqViewers: 257, watched3: 42, peak: 24, carts: 50, orders: 16, buyers: 16, aisensy: 2017, discounts: 2149, totalCosts: 2017, gmv: 11420, profit: 9403 } },
  { seller: "Aaina's Women Wear", date: "2026-05-26", time: "18:00", stage: "sale_done", payout: "done",
    m: { streamIds: ["40350"], followers: 160, signups: 73, viewStarts: 165, uniqViewers: 179, watched3: 14, peak: 11, carts: 18, orders: 5, buyers: 5, aisensy: 0, discounts: 882, totalCosts: 882, gmv: 4410, profit: 3528 } },
  { seller: "Gurunanak", date: "2026-05-28", time: "14:30", stage: "sale_done", payout: "done",
    m: { streamIds: ["40918"], followers: 150, signups: 54, downloads: 11, viewStarts: 365, uniqViewers: 104, watched3: 31, peak: 19, carts: 32, orders: 6, buyers: 6, aisensy: 429, discounts: 1510, totalCosts: 1939, gmv: 6040, profit: 4101 } },
  { seller: "SG Kurtiz", date: "2026-05-29", time: "15:30", stage: "sale_done", payout: "done",
    m: { streamIds: ["41230"], followers: 45, signups: 11, downloads: 3, viewStarts: 283, uniqViewers: 82, watched3: 25, peak: 17, carts: 20, orders: 6, buyers: 6, aisensy: 1766, discounts: 2087, totalCosts: 3853, gmv: 9505, profit: 5652 } },
  { seller: "Style & Fashion", date: "2026-05-30", time: "16:00", stage: "cancelled" },
  { seller: "Khushi Pinku", date: "2026-05-31", time: "12:30", stage: "sale_done", payout: "done",
    m: { streamIds: ["41757"], followers: 60, signups: 59, downloads: 71, viewStarts: 418, uniqViewers: 111, watched3: 60, peak: 36, carts: 127, orders: 34, buyers: 26, aisensy: 0, discounts: 8279, totalCosts: 8279, gmv: 36586, profit: 28307 } },
  { seller: "The Ethnic Store", date: "2026-05-31", time: "14:30", stage: "sale_done", payout: "done",
    m: { streamIds: ["41755"], followers: 375, signups: 83, downloads: 24, viewStarts: 1203, uniqViewers: 239, watched3: 132, peak: 68, carts: 566, orders: 88, buyers: 42, aisensy: 576, discounts: 30843, totalCosts: 31419, gmv: 123371, profit: 91952 } },

  // ── JUNE 2026 (corrected calendar + dashboard metrics) ──
  // Week 1
  { seller: "Keshvi", date: "2026-06-01", time: "21:00", stage: "sale_done", payout: "pending",
    m: { signups: 20, orders: 0, buyers: 0, aisensy: 1385, discounts: 0, totalCosts: 1385, gmv: 0, profit: -1385 } },
  { seller: "Aaina's Women Wear", date: "2026-06-02", time: "13:00", stage: "sale_done", payout: "pending",
    m: { streamIds: ["42260"], followers: 180, signups: 19, downloads: 3, viewStarts: 379, uniqViewers: 135, watched3: 53, peak: 31, carts: 38, orders: 16, buyers: 8, aisensy: 545, discounts: 1693, totalCosts: 2238, gmv: 7650, profit: 5411 } },
  { seller: "Aaina's Women Wear", date: "2026-06-02", time: "18:45", stage: "cancelled" },
  { seller: "Ranjana Creations", date: "2026-06-03", time: "16:00", stage: "sale_done", payout: "pending",
    m: { streamIds: ["42595"], followers: 200, signups: 29, downloads: 10, viewStarts: 339, uniqViewers: 101, watched3: 27, peak: 71, carts: 127, orders: 18, buyers: 18, aisensy: 0, discounts: 7266, totalCosts: 7266, gmv: 43184, profit: 35918 } },
  { seller: "Taana Baana Chikankari", date: "2026-06-03", time: "22:30", stage: "sale_done", payout: "pending",
    m: { streamIds: ["42732", "43044"], followers: 76, signups: 49, downloads: 2, viewStarts: 479, uniqViewers: 208, watched3: 19, peak: 55, carts: 43, orders: 6, buyers: 4, aisensy: 579, discounts: 1304, totalCosts: 1883, gmv: 5276, profit: 3393 } },
  { seller: "Indian Culture", date: "2026-06-04", time: "21:30", stage: "sale_done", payout: "pending",
    m: { signups: 171, orders: 1, buyers: 1, aisensy: 935, discounts: 40, totalCosts: 975, gmv: 230, profit: -745 } },
  { seller: "Taana Baana Chikankari", date: "2026-06-04", time: "22:30", stage: "sale_done", payout: "pending" },
  { seller: "Gayatri Fashion", date: "2026-06-05", time: "21:00", stage: "sale_done", payout: "pending",
    m: { streamIds: ["43245"], followers: 26, signups: 14, downloads: 5, viewStarts: 98, uniqViewers: 49, watched3: 4, peak: 27, carts: 2, orders: 0, buyers: 0, gmv: 0, profit: 0 } },
  { seller: "SG Kurtiz", date: "2026-06-05", time: "12:30", stage: "sale_done", payout: "pending",
    m: { streamIds: ["43116", "43159", "43195"], followers: 88, signups: 39, downloads: 2, viewStarts: 764, uniqViewers: 196, watched3: 27, peak: 24, carts: 28, orders: 11, buyers: 6, aisensy: 577, discounts: 2084, totalCosts: 2661, gmv: 8734, profit: 6074 } },
  { seller: "The Ethnic Store", date: "2026-06-05", time: "17:00", stage: "sale_done", payout: "pending",
    m: { streamIds: ["43213"], followers: 500, signups: 32, downloads: 18, viewStarts: 516, uniqViewers: 148, watched3: 27, peak: 20, carts: 161, orders: 55, buyers: 18, aisensy: 0, discounts: 7458, totalCosts: 7458, gmv: 33280, profit: 25822 } },
  { seller: "Style & Fashion", date: "2026-06-06", time: "16:00", stage: "sale_done", payout: "pending",
    m: { streamIds: ["43385"], followers: 1350, signups: 52, viewStarts: 415, uniqViewers: 122, watched3: 43, peak: 71, carts: 73, orders: 9, buyers: 9, aisensy: 0, discounts: 1549, totalCosts: 1549, gmv: 6197, profit: 4648 } },
  { seller: "Aadhya", date: "2026-06-06", time: "12:00", stage: "cancelled" },
  { seller: "Jaipur Karigari", date: "2026-06-06", time: "14:30", stage: "sale_done", payout: "pending" },
  { seller: "SG Kurtiz", date: "2026-06-06", time: "19:15", stage: "sale_done", payout: "pending",
    m: { streamIds: ["43497"], followers: 88, signups: 14, downloads: 2, viewStarts: 85, uniqViewers: 37, watched3: 6, peak: 18, carts: 3, orders: 1, buyers: 1, aisensy: 0, discounts: 250, totalCosts: 250, gmv: 1000, profit: 750 } },
  { seller: "Khushi Pinku", date: "2026-06-07", time: "12:30", stage: "sale_done", payout: "pending",
    m: { streamIds: ["43614"], followers: 204, signups: 89, downloads: 6, viewStarts: 960, uniqViewers: 195, watched3: 84, peak: 32, carts: 240, orders: 24, buyers: 22, aisensy: 345, discounts: 5234, totalCosts: 5579, gmv: 20937, profit: 15358 } },
  { seller: "The Ethnic Store", date: "2026-06-07", time: "14:30", stage: "sale_done", payout: "pending",
    m: { streamIds: ["43655"], followers: 523, signups: 86, downloads: 13, viewStarts: 1443, uniqViewers: 210, watched3: 75, peak: 24, carts: 624, orders: 115, buyers: 40, aisensy: 0, discounts: 26244, totalCosts: 26244, gmv: 108294, profit: 82050 } },
  { seller: "Trendy Trends", date: "2026-06-07", time: "19:00", stage: "sale_done", payout: "pending",
    m: { streamIds: ["43719", "43734"], followers: 70, signups: 15, viewStarts: 277, uniqViewers: 111, watched3: 8, peak: 10, carts: 7, orders: 0, buyers: 0, discounts: 513, totalCosts: 513, gmv: 0, profit: -513 } },
  { seller: "Jaipur Karigari", date: "2026-06-07", time: "21:00", stage: "sale_done", payout: "pending" },

  // Week 2
  { seller: "Mor by Moomal", date: "2026-06-08", time: "12:00", stage: "cancelled" },
  { seller: "Dress It Up", date: "2026-06-08", time: "15:00", stage: "cancelled" },
  { seller: "DreamzbyShelly", date: "2026-06-08", time: "18:00", stage: "sale_done", payout: "pending",
    m: { streamIds: ["43931"], followers: 65, signups: 4, viewStarts: 88, uniqViewers: 31, watched3: 5, peak: 8, carts: 27, orders: 3, buyers: 1, aisensy: 0, discounts: 822, totalCosts: 822, gmv: 4664, profit: 3842 } },
  { seller: "Aaina's Women Wear", date: "2026-06-09", time: "13:00", stage: "sale_done", payout: "pending",
    m: { streamIds: ["44105"], followers: 221, signups: 10, viewStarts: 260, uniqViewers: 89, watched3: 20, peak: 14, carts: 30, orders: 9, buyers: 5, aisensy: 0, discounts: 1306, totalCosts: 1306, gmv: 11092, profit: 9786 } },
  { seller: "Jaipur Karigari", date: "2026-06-09", time: "15:00", stage: "sale_done", payout: "pending" },
  { seller: "Safari Saree", date: "2026-06-09", time: "17:00", stage: "cancelled" },
  { seller: "Fashion Craze", date: "2026-06-09", time: "21:30", stage: "sale_done", payout: "pending",
    m: { streamIds: ["44297"], followers: 75, signups: 17, viewStarts: 153, uniqViewers: 54, watched3: 13, peak: 10, carts: 12, orders: 6, buyers: 3, aisensy: 0, discounts: 580, totalCosts: 580, gmv: 2369, profit: 1789 } },
  { seller: "Dress It Up", date: "2026-06-10", time: "14:30", stage: "sale_done", payout: "pending",
    m: { streamIds: ["44437"], followers: 103, signups: 56, viewStarts: 572, uniqViewers: 190, watched3: 34, peak: 22, carts: 49, orders: 4, buyers: 4, aisensy: 911, discounts: 800, totalCosts: 1711, gmv: 4498, profit: 2787 } },
  { seller: "Ranjana Creations", date: "2026-06-10", time: "16:00", stage: "sale_done", payout: "pending",
    m: { streamIds: ["44445"], followers: 220, signups: 12, viewStarts: 145, uniqViewers: 53, watched3: 19, peak: 15, carts: 4, orders: 0, buyers: 0, gmv: 0, profit: 0 } },
  { seller: "Jaipur Karigari", date: "2026-06-10", time: "17:00", stage: "sale_done", payout: "pending" },
  { seller: "gs fabrics", date: "2026-06-11", time: "15:00", stage: "date_locked" },
  { seller: "Jaipur Karigari", date: "2026-06-11", time: "17:00", stage: "date_locked" },
  { seller: "DreamzbyShelly", date: "2026-06-11", time: "18:00", stage: "date_locked" },
  { seller: "Taana Baana Chikankari", date: "2026-06-11", time: "22:30", stage: "date_locked" },
  { seller: "Aadhya", date: "2026-06-12", time: "18:00", stage: "pitched" },
  { seller: "SG Kurtiz", date: "2026-06-12", time: "15:30", stage: "prep_done" },
  { seller: "Jaipur Karigari", date: "2026-06-12", time: "17:00", stage: "date_locked" },
  { seller: "Trendy Trends", date: "2026-06-12", time: "20:00", stage: "pitched" },
  { seller: "Unique Boutique", date: "2026-06-13", time: "14:30", stage: "date_locked" },
  { seller: "Style & Fashion", date: "2026-06-13", time: "16:00", stage: "prep_done" },
  { seller: "Jaipur Karigari", date: "2026-06-13", time: "17:00", stage: "date_locked" },
  { seller: "Fashion Craze", date: "2026-06-13", time: "21:30", stage: "date_locked" },
  { seller: "Khushi Pinku", date: "2026-06-14", time: "12:30", stage: "prep_done" },
  { seller: "The Ethnic Store", date: "2026-06-14", time: "14:30", stage: "pitched" },
  { seller: "Jaipur Karigari", date: "2026-06-14", time: "17:00", stage: "date_locked" },

  // Week 3
  { seller: "Bhavya Collection", date: "2026-06-15", time: "14:00", stage: "prep_done" },
  { seller: "DreamzbyShelly", date: "2026-06-15", time: "18:00", stage: "pitched" },
  { seller: "Aaina's Women Wear", date: "2026-06-16", time: "13:00", stage: "pitched" },
  { seller: "Eeja Apparels", date: "2026-06-16", time: "14:30", stage: "prep_done" },
  { seller: "Dress It Up", date: "2026-06-17", time: "14:30", stage: "pitched" },
  { seller: "Ranjana Creations", date: "2026-06-17", time: "16:00", stage: "pitched" },
  { seller: "Fashion Craze", date: "2026-06-17", time: "21:30", stage: "pitched" },
  { seller: "gs fabrics", date: "2026-06-18", time: "15:00", stage: "prep_done" },
  { seller: "Ellite Collection", date: "2026-06-18", time: "16:00", stage: "prep_done" },
  { seller: "Taana Baana Chikankari", date: "2026-06-18", time: "22:30", stage: "prep_done" },
  { seller: "SG Kurtiz", date: "2026-06-19", time: "15:30", stage: "prep_done" },
  { seller: "Style & Fashion", date: "2026-06-20", time: "16:00", stage: "prep_done" },
  { seller: "Khushi Pinku", date: "2026-06-21", time: "12:30", stage: "prep_done" },
  { seller: "The Ethnic Store", date: "2026-06-21", time: "14:30", stage: "pitched" },

  // Week 4
  { seller: "Aaina's Women Wear", date: "2026-06-23", time: "13:00", stage: "pitched" },
  { seller: "Ranjana Creations", date: "2026-06-24", time: "16:00", stage: "prep_done" },
  { seller: "Taana Baana Chikankari", date: "2026-06-25", time: "22:30", stage: "prep_done" },
  { seller: "SG Kurtiz", date: "2026-06-26", time: "15:30", stage: "prep_done" },
  { seller: "Style & Fashion", date: "2026-06-27", time: "16:00", stage: "prep_done" },
  { seller: "Khushi Pinku", date: "2026-06-28", time: "12:30", stage: "prep_done" },
  { seller: "The Ethnic Store", date: "2026-06-28", time: "14:30", stage: "pitched" },

  // Week 5
  { seller: "Aaina's Women Wear", date: "2026-06-30", time: "13:00", stage: "pitched" },
];

export interface SeedCounts { users: number; sellers: number; sales: number }

export async function seedDatabase(db: AnyDb): Promise<SeedCounts> {
  await db.execute(
    sql`truncate table ${activityLog}, ${flashSales}, ${sellers}, ${users} restart identity cascade`,
  );

  const userRows = await db
    .insert(users)
    .values(OPERATORS.map((name) => ({ name })))
    .returning({ id: users.id, name: users.name });
  const opId = (name: string): string =>
    userRows.find((u) => u.name === name)?.id ?? userRows[0].id;

  // Build the unique seller set from the calendar
  const sellerNames = Array.from(new Set(SALES.map((s) => s.seller)));
  const sellerRows = await db
    .insert(sellers)
    .values(
      sellerNames.map((name) => ({
        name,
        ownerUserId: opId(SELLER_OWNER[name] ?? "Antas"),
        stage: SELLER_STAGE[name] ?? "active",
      })),
    )
    .returning({ id: sellers.id, name: sellers.name });
  const sellerByName = new Map(sellerRows.map((s) => [s.name, s.id]));

  let n = 0;
  for (const s of SALES) {
    const sellerId = sellerByName.get(s.seller);
    if (!sellerId) continue;
    const m = s.m ?? {};
    await db.insert(flashSales).values({
      sellerId,
      pocUserId: opId(SELLER_OWNER[s.seller] ?? "Antas"),
      startsAt: istToUtc(s.date, s.time),
      durationMin: 90,
      stage: s.stage,
      streamIds: m.streamIds ?? null,
      payoutStatus: s.payout ?? (s.stage === "sale_done" ? "pending" : "na"),
      ordersCount: m.orders ?? null,
      netGmvInr: m.gmv ?? null,
      zoopFollowers: m.followers ?? null,
      inLiveSignups: m.signups ?? null,
      downloadsDriven: m.downloads ?? null,
      viewStarts: m.viewStarts ?? null,
      uniqueViewers: m.uniqViewers ?? null,
      watched3min: m.watched3 ?? null,
      peakConcurrent: m.peak ?? null,
      addToCarts: m.carts ?? null,
      uniqueBuyers: m.buyers ?? null,
      metaSpendInr: m.meta ?? null,
      aisensyInr: m.aisensy ?? null,
      discountsInr: m.discounts ?? null,
      totalCostsInr: m.totalCosts ?? null,
      profitLossInr: m.profit ?? null,
    });
    n++;
  }

  return { users: userRows.length, sellers: sellerRows.length, sales: n };
}
