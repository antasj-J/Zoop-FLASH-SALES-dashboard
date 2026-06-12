import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { activityLog, flashSales, sellers, users, settings } from "@/db/schema";
import { endsAt } from "@/lib/time";
import { findClashes, type ClashCandidate } from "@/lib/clash";
import type { ActivityDTO, SaleDTO, ScoreboardRow, SellerDTO, UserDTO } from "@/lib/types";
import type { SaleStage, SellerStage, PayoutStatus } from "@/lib/domain";

const pocUser = alias(users, "poc_user");
const ownerUser = alias(users, "owner_user");

function num(v: unknown): number | null {
  if (v == null) return null;
  const n = typeof v === "string" ? parseFloat(v) : (v as number);
  return Number.isNaN(n) ? null : n;
}

export async function getSales(): Promise<SaleDTO[]> {
  const rows = await db
    .select({ s: flashSales, sellerName: sellers.name, pocName: pocUser.name })
    .from(flashSales)
    .innerJoin(sellers, eq(flashSales.sellerId, sellers.id))
    .innerJoin(pocUser, eq(flashSales.pocUserId, pocUser.id))
    .orderBy(flashSales.startsAt);

  const candidates: ClashCandidate[] = rows.map((r) => ({
    id: r.s.id,
    fsNumber: r.s.fsNumber,
    sellerName: r.sellerName,
    startsAt: r.s.startsAt.toISOString(),
    durationMin: r.s.durationMin,
    stage: r.s.stage,
  }));

  // Display FS# is sequential among non-cancelled lives (chronological), so a
  // cancelled live never "uses up" a number and the max == total flash sales.
  let liveNo = 0;
  return rows.map((r) => {
    const clashes = findClashes(r.s.id, r.s.startsAt, r.s.durationMin, candidates);
    const cust = num(r.s.customerDiscountPct);
    const sellerB = num(r.s.sellerBornePct);
    const displayNo = r.s.stage === "cancelled" ? null : ++liveNo;
    return {
      id: r.s.id,
      fsNumber: r.s.fsNumber,
      displayNo,
      sellerId: r.s.sellerId,
      sellerName: r.sellerName,
      pocUserId: r.s.pocUserId,
      pocName: r.pocName,
      startsAt: r.s.startsAt.toISOString(),
      durationMin: r.s.durationMin,
      stage: r.s.stage,
      streamIds: r.s.streamIds ?? null,
      customerDiscountPct: cust,
      sellerBornePct: sellerB,
      zoopBornePct: cust != null && sellerB != null ? cust - sellerB : null,
      capInr: r.s.capInr,
      payoutStatus: r.s.payoutStatus,
      prepBannerDone: r.s.prepBannerDone,
      prepScheduledLiveDone: r.s.prepScheduledLiveDone,
      prepClevertapDone: r.s.prepClevertapDone,
      prepWaBroadcastDone: r.s.prepWaBroadcastDone,
      prepSkipped: r.s.prepSkipped ?? [],
      linkrunnerUrl: r.s.linkrunnerUrl,
      ordersCount: r.s.ordersCount,
      netGmvInr: r.s.netGmvInr,
      notes: r.s.notes,
      createdByUserId: null,
      createdByName: null,
      endsAt: endsAt(r.s.startsAt, r.s.durationMin).toISOString(),
      hasClash: clashes.length > 0 && r.s.stage !== "cancelled",
      clashWith: clashes.map((c) => ({ id: c.id, fsNumber: c.fsNumber, sellerName: c.sellerName })),
      metrics: {
        zoopFollowers: r.s.zoopFollowers,
        inLiveSignups: r.s.inLiveSignups,
        downloadsDriven: r.s.downloadsDriven,
        purchasesByDownloaders: r.s.purchasesByDownloaders,
        viewStarts: r.s.viewStarts,
        uniqueViewers: r.s.uniqueViewers,
        watched3min: r.s.watched3min,
        peakConcurrent: r.s.peakConcurrent,
        addToCarts: r.s.addToCarts,
        sellerAttributedOrders: r.s.sellerAttributedOrders,
        unattributedOrders: r.s.unattributedOrders,
        paidCampaignOrders: r.s.paidCampaignOrders,
        uniqueBuyers: r.s.uniqueBuyers,
        metaSpendInr: r.s.metaSpendInr,
        aisensyInr: r.s.aisensyInr,
        discountsInr: r.s.discountsInr,
        totalCostsInr: r.s.totalCostsInr,
        profitLossInr: r.s.profitLossInr,
      },
    } satisfies SaleDTO;
  });
}

export async function getUsers(): Promise<UserDTO[]> {
  const rows = await db.select().from(users).orderBy(users.name);
  return rows.map((u) => ({ id: u.id, name: u.name, email: "", role: "operator" as const, active: true }));
}

export async function getSellers(): Promise<SellerDTO[]> {
  const rows = await db
    .select({ seller: sellers, ownerName: ownerUser.name })
    .from(sellers)
    .leftJoin(ownerUser, eq(sellers.ownerUserId, ownerUser.id))
    .orderBy(sellers.name);

  const doneFilter = sql`${flashSales.stage} in ('sale_done','payout_done')`;
  const agg = await db
    .select({
      sellerId: flashSales.sellerId,
      lives: sql<number>`count(*) filter (where ${doneFilter})`,
      booked: sql<number>`count(*) filter (where ${flashSales.stage} <> 'cancelled')`,
      cancelled: sql<number>`count(*) filter (where ${flashSales.stage} = 'cancelled')`,
      lastLive: sql<Date | null>`max(${flashSales.startsAt}) filter (where ${doneFilter})`,
      totalGmv: sql<number | null>`sum(${flashSales.netGmvInr}) filter (where ${doneFilter})`,
      totalOrders: sql<number | null>`sum(${flashSales.ordersCount}) filter (where ${doneFilter})`,
      avgGmv: sql<number | null>`avg(${flashSales.netGmvInr}) filter (where ${flashSales.netGmvInr} is not null)`,
    })
    .from(flashSales)
    .groupBy(flashSales.sellerId);

  const aggMap = new Map(agg.map((a) => [a.sellerId, a]));
  return rows.map((r) => {
    const a = aggMap.get(r.seller.id);
    return {
      id: r.seller.id,
      name: r.seller.name,
      ownerUserId: r.seller.ownerUserId,
      ownerName: r.ownerName ?? null,
      stage: r.seller.stage as SellerStage,
      location: r.seller.location,
      visitBy: r.seller.visitBy,
      linkrunnerUrl: r.seller.linkrunnerUrl,
      avgPriceInr: r.seller.avgPriceInr,
      contactHandle: r.seller.contactHandle,
      lastContactAt: r.seller.lastContactAt,
      nextFollowupAt: r.seller.nextFollowupAt,
      notes: r.seller.notes,
      repeatCadence: r.seller.repeatCadence,
      hasPhoto: !!r.seller.photoB64,
      posterCategory: r.seller.posterCategory,
      posterSubcats: r.seller.posterSubcats ?? null,
      posterTheme: r.seller.posterTheme ?? "ZOOP Theme",
      livesDone: Number(a?.lives ?? 0),
      booked: Number(a?.booked ?? 0),
      cancelled: Number(a?.cancelled ?? 0),
      totalGmv: a?.totalGmv != null ? Math.round(Number(a.totalGmv)) : 0,
      totalOrders: a?.totalOrders != null ? Number(a.totalOrders) : 0,
      lastLiveAt: a?.lastLive ? new Date(a.lastLive).toISOString() : null,
      avgGmvPerLive: a?.avgGmv != null ? Math.round(Number(a.avgGmv)) : null,
    } satisfies SellerDTO;
  });
}

/** Heavy base64 fetched on demand (kept out of list payloads). */
export async function getSellerPoster(id: string) {
  const [s] = await db
    .select({
      photoB64: sellers.photoB64,
      category: sellers.posterCategory,
      subcats: sellers.posterSubcats,
      theme: sellers.posterTheme,
    })
    .from(sellers)
    .where(eq(sellers.id, id))
    .limit(1);
  return s ?? null;
}

export async function getSaleBanners(id: string) {
  const [s] = await db
    .select({ app: flashSales.appBannerB64, wa: flashSales.waBannerB64 })
    .from(flashSales)
    .where(eq(flashSales.id, id))
    .limit(1);
  return s ?? { app: null, wa: null };
}

export async function getSetting(key: string): Promise<string | null> {
  const [row] = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return row?.value ?? null;
}

export async function getActivityForSale(saleId: string, limit = 8): Promise<ActivityDTO[]> {
  const rows = await db
    .select({ a: activityLog })
    .from(activityLog)
    .where(eq(activityLog.saleId, saleId))
    .orderBy(desc(activityLog.createdAt))
    .limit(limit);
  return rows.map((r) => ({
    id: r.a.id,
    action: r.a.action,
    detail: r.a.detail,
    actorName: r.a.actorName ?? null,
    createdAt: r.a.createdAt.toISOString(),
  }));
}

export async function getScoreboard(): Promise<ScoreboardRow[]> {
  const us = await db.select().from(users);
  const sales = await getSales();
  const now = Date.now();
  const in7d = now + 7 * 24 * 3600 * 1000;

  return us
    .map((u) => {
      const mine = sales.filter((s) => s.pocUserId === u.id);
      const run = mine.filter((s) => ["sale_done", "payout_done"].includes(s.stage));
      const upcoming = mine.filter((s) => {
        const t = new Date(s.startsAt).getTime();
        return t >= now && t <= in7d && s.stage !== "cancelled";
      });
      const totalOrders = run.reduce((sum, s) => sum + (s.ordersCount ?? 0), 0);
      const totalGmv = run.reduce((sum, s) => sum + (s.netGmvInr ?? 0), 0);
      const payoutsPending = mine.filter((s) => s.payoutStatus === "pending").length;
      const gmvSales = run.filter((s) => s.netGmvInr != null);
      return {
        userId: u.id,
        name: u.name,
        role: "operator" as const,
        upcoming7d: upcoming.length,
        salesRun: run.length,
        cancelled: mine.filter((s) => s.stage === "cancelled").length,
        totalOrders,
        totalGmv,
        payoutsPending,
        avgGmvPerSale: gmvSales.length ? Math.round(totalGmv / gmvSales.length) : null,
      } satisfies ScoreboardRow;
    })
    .sort((a, b) => b.totalGmv - a.totalGmv);
}

export type { PayoutStatus, SaleStage };
