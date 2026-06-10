/**
 * Seed from the actual Google Sheet Calendar + Dashboard data.
 * Stages: Tentative=pitched, Scheduled=date_locked, Confirmed=prep_done, Done=sale_done, Cancelled=cancelled
 * POCs: Antas, Aneemesh, Surbhi, Pooja, Sanchi, Raghav
 */
import { sql } from "drizzle-orm";
import type { PgDatabase } from "drizzle-orm/pg-core";
import { users, sellers, flashSales, activityLog } from "./schema";
import { istToUtc } from "@/lib/time";
import type { SaleStage, SellerStage } from "@/lib/domain";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDb = PgDatabase<any, typeof import("./schema"), any>;

const OPERATORS = ["Antas", "Aneemesh", "Surbhi", "Pooja", "Sanchi", "Raghav"];

const SELLERS: {
  name: string;
  owner: string | null;
  stage: SellerStage;
  location?: string;
  avgPrice?: number;
  notes?: string;
  cadence?: string;
}[] = [
  { name: "Style & Fashion",        owner: "Antas",    stage: "recurring", location: "Delhi",   avgPrice: 700,  cadence: "Sat 4:00 PM" },
  { name: "The Ethnic Store",        owner: "Antas",    stage: "recurring", location: "Delhi",   avgPrice: 2500, cadence: "Recurring" },
  { name: "Aaina's Women Wear",      owner: "Antas",    stage: "active",    location: "Delhi",   avgPrice: 1000 },
  { name: "Ranjana Creations",       owner: "Sanchi",   stage: "active",    location: "Delhi",   avgPrice: 1850 },
  { name: "Indian Culture",          owner: "Antas",    stage: "active",                         avgPrice: 800  },
  { name: "SG Kurtiz",               owner: "Antas",    stage: "recurring",                      avgPrice: 750,  cadence: "Thu 3:30 PM" },
  { name: "Gurunanak",               owner: "Aneemesh", stage: "done",      location: "Kota",    avgPrice: 800  },
  { name: "Khushi Pinku",            owner: "Aneemesh", stage: "active",                         avgPrice: 1350 },
  { name: "Keshvi",                  owner: "Antas",    stage: "done",                           avgPrice: 900  },
  { name: "Taana Baana Chikankari",  owner: "Sanchi",   stage: "active",                         avgPrice: 1100, cadence: "Wed/Thu nights" },
  { name: "Gayatri Fashion",         owner: "Pooja",    stage: "active",                         avgPrice: 1000 },
  { name: "Trendy Trades",           owner: "Aneemesh", stage: "done",                           avgPrice: 900  },
  { name: "Aadhya",                  owner: "Pooja",    stage: "active",                         avgPrice: 1000 },
  { name: "Jaipur Karigari",         owner: "Antas",    stage: "recurring",                      avgPrice: 1200, cadence: "Recurring" },
  { name: "DreamzbyShelly",          owner: "Surbhi",   stage: "active",                         avgPrice: 1500 },
  { name: "Bhavya Collection",       owner: "Pooja",    stage: "active",                         avgPrice: 1200 },
  { name: "Eeja Apparels",           owner: "Pooja",    stage: "interested",                     avgPrice: 800  },
  { name: "gs fabrics",              owner: "Raghav",   stage: "active",                         avgPrice: 1000 },
  { name: "Unique Boutique",         owner: "Surbhi",   stage: "active",                         avgPrice: 1300 },
  { name: "mor by moomal",           owner: "Surbhi",   stage: "active",                         avgPrice: 1800 },
  { name: "safari saree",            owner: "Raghav",   stage: "active",                         avgPrice: 900  },
  { name: "Dress It Up",             owner: "Antas",    stage: "active",    location: "Delhi",   avgPrice: 1250 },
  { name: "Fashion Craze",           owner: "Aneemesh", stage: "active",                         avgPrice: 1000, notes: "Can show watches too" },
  { name: "Fashion Bliss by Rashmi", owner: "Raghav",   stage: "contacted",                      avgPrice: 1200, notes: "Going for vacay, will revisit" },
  { name: "Sheesh Mahal Saree Palace",owner: "Antas",   stage: "interested",                     avgPrice: 1200, notes: "Will think and let us know" },
  { name: "Shop24/7",                owner: "Surbhi",   stage: "contacted", location: "Mumbai",  avgPrice: 600  },
  { name: "Swara Butiq by Riddhi",   owner: "Surbhi",   stage: "interested",                     avgPrice: 1100 },
  { name: "S Square Fashion",        owner: "Raghav",   stage: "interested",                     avgPrice: 1000 },
  { name: "Fashion Villa",           owner: "Raghav",   stage: "contacted", location: "Delhi",   avgPrice: 1350 },
  { name: "Lucknowi Thread Co",      owner: "Aneemesh", stage: "lead",                           avgPrice: 600  },
  { name: "Rajwadi Fashion Creation",owner: "Raghav",   stage: "lead",                           avgPrice: 2000 },
  { name: "Swarnim The Style Spirit",owner: "Aneemesh", stage: "contacted", location: "Rishikesh",avgPrice: 2000 },
  { name: "Divya Collection",        owner: "Antas",    stage: "churned",                                      notes: "On summer vacation" },
];

type SeedSale = {
  seller: string;
  poc: string;
  date: string; // yyyy-MM-dd IST
  time: string; // HH:mm
  dur?: number;
  stage: SaleStage;
  custPct?: number;
  sellerPct?: number;
  orders?: number;
  gmv?: number;
};

const SALES: SeedSale[] = [
  // ── MAY 2026 (all historical) ──────────────────────────────────────
  { seller: "Style & Fashion",       poc: "Antas",    date: "2026-05-16", time: "16:00", stage: "sale_done",  custPct: 20, sellerPct: 10, orders: 62, gmv: 31933 },
  { seller: "Indian Culture",        poc: "Antas",    date: "2026-05-19", time: "21:00", stage: "sale_done",  custPct: 15, sellerPct: 10, orders: 10, gmv: 6736  },
  { seller: "Ranjana Creations",     poc: "Sanchi",   date: "2026-05-20", time: "16:00", stage: "payout_done",custPct: 20, sellerPct: 10, orders: 14, gmv: 23440 },
  { seller: "The Ethnic Store",      poc: "Antas",    date: "2026-05-21", time: "13:00", stage: "payout_done",custPct: 20, sellerPct: 10, orders: 39, gmv: 50419 },
  { seller: "Style & Fashion",       poc: "Antas",    date: "2026-05-23", time: "16:00", stage: "sale_done",  custPct: 20, sellerPct: 10, orders: 27, gmv: 15178 },
  { seller: "Aaina's Women Wear",    poc: "Antas",    date: "2026-05-26", time: "13:00", stage: "payout_done",custPct: 15, sellerPct: 10, orders: 16, gmv: 11420 },
  { seller: "Aaina's Women Wear",    poc: "Antas",    date: "2026-05-26", time: "18:00", stage: "sale_done",  custPct: 15, sellerPct: 10, orders: 5,  gmv: 4410  },
  { seller: "Gurunanak",             poc: "Aneemesh", date: "2026-05-28", time: "14:30", stage: "sale_done",  custPct: 15, sellerPct: 10, orders: 6,  gmv: 6040  },
  { seller: "SG Kurtiz",             poc: "Antas",    date: "2026-05-29", time: "15:30", stage: "sale_done",  custPct: 15, sellerPct: 5,  orders: 6,  gmv: 9505  },
  { seller: "Style & Fashion",       poc: "Antas",    date: "2026-05-30", time: "16:00", stage: "cancelled"   },
  { seller: "The Ethnic Store",      poc: "Antas",    date: "2026-05-31", time: "14:30", stage: "payout_done",custPct: 20, sellerPct: 10, orders: 42, gmv: 123371},
  { seller: "Khushi Pinku",          poc: "Aneemesh", date: "2026-05-31", time: "12:30", stage: "payout_done",custPct: 20, sellerPct: 10, orders: 26, gmv: 36586 },

  // ── JUNE 2026 ─────────────────────────────────────────────────────
  { seller: "Keshvi",                poc: "Antas",    date: "2026-06-01", time: "21:00", stage: "sale_done",  custPct: 10, sellerPct: 5,  orders: 0,  gmv: 0     },
  { seller: "Aaina's Women Wear",    poc: "Antas",    date: "2026-06-02", time: "13:00", stage: "sale_done",  custPct: 15, sellerPct: 10, orders: 8,  gmv: 7650  },
  { seller: "Aaina's Women Wear",    poc: "Antas",    date: "2026-06-02", time: "18:45", stage: "cancelled"   },
  { seller: "Ranjana Creations",     poc: "Sanchi",   date: "2026-06-03", time: "16:00", stage: "sale_done",  custPct: 20, sellerPct: 10, orders: 18, gmv: 43184 },
  { seller: "Taana Baana Chikankari",poc: "Sanchi",   date: "2026-06-03", time: "22:30", stage: "sale_done",  custPct: 15, sellerPct: 10, orders: 4,  gmv: 5276  },
  { seller: "Indian Culture",        poc: "Antas",    date: "2026-06-04", time: "21:30", stage: "sale_done",  custPct: 15, sellerPct: 10, orders: 6,  gmv: 8734  },
  { seller: "Taana Baana Chikankari",poc: "Sanchi",   date: "2026-06-04", time: "22:30", stage: "sale_done",  custPct: 15, sellerPct: 10, orders: 4,  gmv: 4200  },
  { seller: "Gayatri Fashion",       poc: "Pooja",    date: "2026-06-05", time: "21:00", stage: "sale_done",  custPct: 10, sellerPct: 5,  orders: 0,  gmv: 0     },
  { seller: "SG Kurtiz",             poc: "Antas",    date: "2026-06-05", time: "12:30", stage: "sale_done",  custPct: 15, sellerPct: 5,  orders: 11, gmv: 8734  },
  { seller: "The Ethnic Store",      poc: "Antas",    date: "2026-06-05", time: "14:30", stage: "sale_done",  custPct: 20, sellerPct: 10, orders: 18, gmv: 33280 },
  { seller: "SG Kurtiz",             poc: "Antas",    date: "2026-06-05", time: "19:15", stage: "sale_done",  custPct: 15, sellerPct: 5,  orders: 1,  gmv: 1000  },
  { seller: "Style & Fashion",       poc: "Antas",    date: "2026-06-06", time: "16:00", stage: "prep_done"   },
  { seller: "Aadhya",                poc: "Pooja",    date: "2026-06-06", time: "12:00", stage: "date_locked" },
  { seller: "Jaipur Karigari",       poc: "Antas",    date: "2026-06-06", time: "21:00", stage: "sale_done",  custPct: 10, sellerPct: 5,  orders: 8,  gmv: 9600  },
  { seller: "Khushi Pinku",          poc: "Aneemesh", date: "2026-06-07", time: "12:30", stage: "sale_done",  custPct: 20, sellerPct: 10, orders: 22, gmv: 20937 },
  { seller: "The Ethnic Store",      poc: "Antas",    date: "2026-06-07", time: "14:30", stage: "pitched"     },
  { seller: "Trendy Trades",         poc: "Aneemesh", date: "2026-06-07", time: "20:00", stage: "sale_done",  custPct: 10, sellerPct: 5,  orders: 0,  gmv: 0     },
  { seller: "Bhavya Collection",     poc: "Pooja",    date: "2026-06-08", time: "14:00", stage: "prep_done"   },
  { seller: "Dress It Up",           poc: "Antas",    date: "2026-06-08", time: "15:00", stage: "cancelled"   },
  { seller: "DreamzbyShelly",        poc: "Surbhi",   date: "2026-06-08", time: "18:00", stage: "date_locked" },
  { seller: "Fashion Craze",         poc: "Aneemesh", date: "2026-06-08", time: "21:30", stage: "sale_done",  custPct: 10, sellerPct: 5,  orders: 5,  gmv: 5000  },
  { seller: "mor by moomal",         poc: "Surbhi",   date: "2026-06-09", time: "12:00", stage: "cancelled"   },
  { seller: "Aaina's Women Wear",    poc: "Antas",    date: "2026-06-09", time: "13:00", stage: "sale_done",  custPct: 15, sellerPct: 10, orders: 8,  gmv: 7200  },
  { seller: "Eeja Apparels",         poc: "Pooja",    date: "2026-06-09", time: "14:00", stage: "pitched"     },
  { seller: "safari saree",          poc: "Raghav",   date: "2026-06-09", time: "17:00", stage: "sale_done",  custPct: 10, sellerPct: 5,  orders: 6,  gmv: 5400  },
  // TODAY Jun 10
  { seller: "Dress It Up",           poc: "Antas",    date: "2026-06-10", time: "14:30", stage: "date_locked" },
  { seller: "Ranjana Creations",     poc: "Sanchi",   date: "2026-06-10", time: "16:00", stage: "date_locked" },
  { seller: "Jaipur Karigari",       poc: "Antas",    date: "2026-06-10", time: "17:00", stage: "date_locked" },
  { seller: "Indian Culture",        poc: "Antas",    date: "2026-06-10", time: "21:30", stage: "cancelled"   },
  { seller: "Taana Baana Chikankari",poc: "Sanchi",   date: "2026-06-10", time: "22:30", stage: "prep_done"   },
  // Jun 11
  { seller: "Indian Culture",        poc: "Antas",    date: "2026-06-11", time: "21:30", stage: "cancelled"   },
  { seller: "SG Kurtiz",             poc: "Antas",    date: "2026-06-11", time: "15:00", stage: "prep_done"   },
  { seller: "Taana Baana Chikankari",poc: "Sanchi",   date: "2026-06-11", time: "22:30", stage: "prep_done"   },
  { seller: "gs fabrics",            poc: "Raghav",   date: "2026-06-11", time: "15:00", stage: "prep_done"   },
  // Jun 12
  { seller: "SG Kurtiz",             poc: "Antas",    date: "2026-06-12", time: "15:30", stage: "prep_done"   },
  { seller: "Unique Boutique",       poc: "Surbhi",   date: "2026-06-12", time: "14:30", stage: "prep_done"   },
  { seller: "Jaipur Karigari",       poc: "Antas",    date: "2026-06-12", time: "17:00", stage: "date_locked" },
  // Jun 13
  { seller: "Style & Fashion",       poc: "Antas",    date: "2026-06-13", time: "16:00", stage: "prep_done"   },
  { seller: "Aadhya",                poc: "Pooja",    date: "2026-06-13", time: "12:00", stage: "date_locked" },
  { seller: "Jaipur Karigari",       poc: "Antas",    date: "2026-06-13", time: "15:00", stage: "sale_done",  orders: 8, gmv: 9600 },
  // Jun 14
  { seller: "Khushi Pinku",          poc: "Aneemesh", date: "2026-06-14", time: "12:30", stage: "prep_done"   },
  { seller: "The Ethnic Store",      poc: "Antas",    date: "2026-06-14", time: "14:30", stage: "pitched"     },
  { seller: "Jaipur Karigari",       poc: "Antas",    date: "2026-06-14", time: "15:00", stage: "date_locked" },
  // Jun 15
  { seller: "Bhavya Collection",     poc: "Pooja",    date: "2026-06-15", time: "14:00", stage: "prep_done"   },
  // Jun 16
  { seller: "Ranjana Creations",     poc: "Sanchi",   date: "2026-06-16", time: "13:00", stage: "pitched"     },
  { seller: "Eeja Apparels",         poc: "Pooja",    date: "2026-06-16", time: "14:00", stage: "pitched"     },
  // Jun 17
  { seller: "Ranjana Creations",     poc: "Sanchi",   date: "2026-06-17", time: "16:00", stage: "prep_done"   },
  { seller: "Taana Baana Chikankari",poc: "Sanchi",   date: "2026-06-17", time: "22:30", stage: "prep_done"   },
  // Jun 18
  { seller: "Indian Culture",        poc: "Antas",    date: "2026-06-18", time: "21:30", stage: "pitched"     },
  // Jun 19
  { seller: "SG Kurtiz",             poc: "Antas",    date: "2026-06-19", time: "15:30", stage: "prep_done"   },
  // Jun 20
  { seller: "Style & Fashion",       poc: "Antas",    date: "2026-06-20", time: "16:00", stage: "prep_done"   },
  { seller: "Khushi Pinku",          poc: "Aneemesh", date: "2026-06-20", time: "12:30", stage: "prep_done"   },
  { seller: "The Ethnic Store",      poc: "Antas",    date: "2026-06-20", time: "14:30", stage: "pitched"     },
  // Jun 21
  { seller: "Khushi Pinku",          poc: "Aneemesh", date: "2026-06-21", time: "12:30", stage: "prep_done"   },
  { seller: "The Ethnic Store",      poc: "Antas",    date: "2026-06-21", time: "14:30", stage: "pitched"     },
  // Jun 23
  { seller: "Aaina's Women Wear",    poc: "Antas",    date: "2026-06-23", time: "13:00", stage: "pitched"     },
  // Jun 24
  { seller: "Ranjana Creations",     poc: "Sanchi",   date: "2026-06-24", time: "16:00", stage: "prep_done"   },
  // Jun 25
  { seller: "Indian Culture",        poc: "Antas",    date: "2026-06-25", time: "21:30", stage: "pitched"     },
  { seller: "Taana Baana Chikankari",poc: "Sanchi",   date: "2026-06-25", time: "22:30", stage: "prep_done"   },
  // Jun 26
  { seller: "SG Kurtiz",             poc: "Antas",    date: "2026-06-26", time: "15:30", stage: "prep_done"   },
  // Jun 27
  { seller: "Style & Fashion",       poc: "Antas",    date: "2026-06-27", time: "16:00", stage: "prep_done"   },
  // Jun 28
  { seller: "Khushi Pinku",          poc: "Aneemesh", date: "2026-06-28", time: "12:30", stage: "prep_done"   },
  { seller: "The Ethnic Store",      poc: "Antas",    date: "2026-06-28", time: "14:30", stage: "pitched"     },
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

  const opId = (name: string): string => {
    const m = userRows.find((u) => u.name === name || u.name.startsWith(name));
    return m?.id ?? userRows[0].id;
  };

  const sellerRows = await db
    .insert(sellers)
    .values(
      SELLERS.map((s) => ({
        name: s.name,
        ownerUserId: s.owner ? opId(s.owner) : null,
        stage: s.stage,
        location: s.location ?? null,
        avgPriceInr: s.avgPrice ?? null,
        notes: s.notes ?? null,
        repeatCadence: s.cadence ?? null,
      })),
    )
    .returning({ id: sellers.id, name: sellers.name });

  const sellerByName = new Map(sellerRows.map((s) => [s.name, s.id]));

  let n = 0;
  for (const s of SALES) {
    const sellerId = sellerByName.get(s.seller);
    if (!sellerId) { console.warn(`  ! unknown seller: ${s.seller}`); continue; }
    await db.insert(flashSales).values({
      sellerId,
      pocUserId: opId(s.poc),
      startsAt: istToUtc(s.date, s.time),
      durationMin: s.dur ?? 90,
      stage: s.stage,
      customerDiscountPct: s.custPct != null ? String(s.custPct) : null,
      sellerBornePct: s.sellerPct != null ? String(s.sellerPct) : null,
      payoutStatus: s.stage === "payout_done" ? "done" : s.stage === "sale_done" ? "pending" : "na",
      ordersCount: s.orders ?? null,
      netGmvInr: s.gmv ?? null,
    });
    n++;
  }

  return { users: userRows.length, sellers: sellerRows.length, sales: n };
}
