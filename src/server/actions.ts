"use server";

import { revalidatePath } from "next/cache";
import { eq, and, ne, gte } from "drizzle-orm";
import { db } from "@/db";
import { activityLog, flashSales, sellers, users, settings } from "@/db/schema";
import { istToUtc } from "@/lib/time";
import { saleInputSchema, sellerInputSchema, type SaleInput } from "@/lib/validators";
import type { SaleStage, SellerStage } from "@/lib/domain";

function revalidateAll() {
  revalidatePath("/", "layout");
}

async function log(opts: { saleId?: string; sellerId?: string; actorName?: string; action: string; detail?: string }) {
  await db.insert(activityLog).values({
    saleId: opts.saleId ?? null,
    sellerId: opts.sellerId ?? null,
    actorName: opts.actorName ?? null,
    action: opts.action,
    detail: opts.detail ?? null,
  });
}

function toColumns(p: ReturnType<typeof saleInputSchema.parse>) {
  return {
    sellerId: p.sellerId,
    pocUserId: p.pocUserId,
    startsAt: istToUtc(p.dateISO, p.timeHHmm),
    durationMin: p.durationMin,
    stage: p.stage,
    streamIds: p.streamIds ?? null,
    customerDiscountPct: p.customerDiscountPct == null ? null : String(p.customerDiscountPct),
    sellerBornePct: p.sellerBornePct == null ? null : String(p.sellerBornePct),
    capInr: p.capInr,
    payoutStatus: p.payoutStatus,
    prepBannerDone: p.prepBannerDone,
    prepScheduledLiveDone: p.prepScheduledLiveDone,
    prepClevertapDone: p.prepClevertapDone,
    prepWaBroadcastDone: p.prepWaBroadcastDone,
    linkrunnerUrl: p.linkrunnerUrl ?? null,
    ordersCount: p.ordersCount,
    netGmvInr: p.netGmvInr,
    notes: p.notes ?? null,
    updatedAt: new Date(),
  };
}

export async function createSale(input: SaleInput, actorName?: string): Promise<{ id: string }> {
  const parsed = saleInputSchema.parse(input);
  const cols = toColumns(parsed);
  // Auto-apply the seller's saved Linkrunner link if this sale doesn't have one.
  if (!cols.linkrunnerUrl) {
    const [seller] = await db
      .select({ url: sellers.linkrunnerUrl })
      .from(sellers)
      .where(eq(sellers.id, parsed.sellerId))
      .limit(1);
    if (seller?.url) cols.linkrunnerUrl = seller.url;
  }
  const [row] = await db
    .insert(flashSales)
    .values(cols)
    .returning({ id: flashSales.id, fsNumber: flashSales.fsNumber });
  await log({ saleId: row.id, actorName, action: "created", detail: `FS${row.fsNumber}` });
  revalidateAll();
  return { id: row.id };
}

export async function updateSale(id: string, input: SaleInput, actorName?: string): Promise<void> {
  const parsed = saleInputSchema.parse(input);
  await db.update(flashSales).set(toColumns(parsed)).where(eq(flashSales.id, id));
  await log({ saleId: id, actorName, action: "edited" });
  revalidateAll();
}

export async function patchSale(
  id: string,
  patch: Partial<{
    stage: SaleStage;
    prepBannerDone: boolean;
    prepScheduledLiveDone: boolean;
    prepClevertapDone: boolean;
    prepWaBroadcastDone: boolean;
    ordersCount: number | null;
    netGmvInr: number | null;
    notes: string | null;
    linkrunnerUrl: string | null;
    streamIds: string[] | null;
    pocUserId: string;
    payoutStatus: string;
    customerDiscountPct: string | null;
    sellerBornePct: string | null;
    capInr: number | null;
  }>,
  actorName?: string,
): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await db.update(flashSales).set({ ...(patch as any), updatedAt: new Date() }).where(eq(flashSales.id, id));
  if (patch.stage) await log({ saleId: id, actorName, action: "stage_changed", detail: patch.stage });
  revalidateAll();
}

export async function moveSale(id: string, startsAtISO: string, durationMin: number, actorName?: string): Promise<void> {
  await db.update(flashSales).set({ startsAt: new Date(startsAtISO), durationMin, updatedAt: new Date() }).where(eq(flashSales.id, id));
  await log({ saleId: id, actorName, action: "rescheduled" });
  revalidateAll();
}

export async function cancelSale(id: string, actorName?: string): Promise<void> {
  await db.update(flashSales).set({ stage: "cancelled", updatedAt: new Date() }).where(eq(flashSales.id, id));
  await log({ saleId: id, actorName, action: "cancelled" });
  revalidateAll();
}

export async function deleteSale(id: string): Promise<void> {
  await db.delete(activityLog).where(eq(activityLog.saleId, id));
  await db.delete(flashSales).where(eq(flashSales.id, id));
  revalidateAll();
}

export async function createSeller(input: import("zod").input<typeof sellerInputSchema>): Promise<{ id: string }> {
  const p = sellerInputSchema.parse(input);
  const [row] = await db.insert(sellers).values({
    name: p.name, ownerUserId: p.ownerUserId ?? null, stage: p.stage,
    location: p.location ?? null, visitBy: p.visitBy ?? null, avgPriceInr: p.avgPriceInr,
    contactHandle: p.contactHandle ?? null, lastContactAt: p.lastContactAt ?? null,
    nextFollowupAt: p.nextFollowupAt ?? null, notes: p.notes ?? null, repeatCadence: p.repeatCadence ?? null,
  }).returning({ id: sellers.id });
  revalidateAll();
  return { id: row.id };
}

export async function updateSeller(id: string, input: Partial<import("zod").input<typeof sellerInputSchema>>): Promise<void> {
  await db.update(sellers).set({ ...input, avgPriceInr: input.avgPriceInr ?? undefined, updatedAt: new Date() }).where(eq(sellers.id, id));
  revalidateAll();
}

/** Save the seller-level poster config (photo set once + category/subcats/theme). */
export async function updateSellerPoster(
  id: string,
  patch: { photoB64?: string | null; posterCategory?: string | null; posterSubcats?: string[] | null; posterTheme?: string | null },
): Promise<void> {
  await db.update(sellers).set({ ...patch, updatedAt: new Date() }).where(eq(sellers.id, id));
  revalidateAll();
}

/** Cache the generated posters on the sale (so we only spend the API once). */
export async function saveSaleBanners(id: string, appBannerB64: string | null, waBannerB64: string | null): Promise<void> {
  await db.update(flashSales).set({ appBannerB64, waBannerB64, updatedAt: new Date() }).where(eq(flashSales.id, id));
  revalidateAll();
}

/** Set a seller's Linkrunner link and back-fill it onto ALL their upcoming
 *  (non-cancelled, future) lives, so each future live is auto-ticked with it. */
export async function setSellerLinkrunner(sellerId: string, url: string | null): Promise<void> {
  const clean = url?.trim() || null;
  await db.update(sellers).set({ linkrunnerUrl: clean, updatedAt: new Date() }).where(eq(sellers.id, sellerId));
  await db
    .update(flashSales)
    .set({ linkrunnerUrl: clean, updatedAt: new Date() })
    .where(and(ne(flashSales.stage, "cancelled"), gte(flashSales.startsAt, new Date()), eq(flashSales.sellerId, sellerId)));
  revalidateAll();
}

/** Save a Linkrunner link from a specific sale: applies to that sale, the seller,
 *  and all the seller's future lives. */
export async function saveLinkrunnerForSale(saleId: string, sellerId: string, url: string): Promise<void> {
  const clean = url.trim() || null;
  await db.update(flashSales).set({ linkrunnerUrl: clean, updatedAt: new Date() }).where(eq(flashSales.id, saleId));
  await setSellerLinkrunner(sellerId, clean);
}

/** Toggle skipped state for a prep item (intentionally not doing it). */
export async function setSalePrepSkipped(saleId: string, skipped: string[]): Promise<void> {
  await db.update(flashSales).set({ prepSkipped: skipped, updatedAt: new Date() }).where(eq(flashSales.id, saleId));
  revalidateAll();
}

/** Global key/value (used for the Zoop logo PNG needed by the WhatsApp poster). */
export async function setSetting(key: string, value: string | null): Promise<void> {
  await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
  revalidateAll();
}

export async function deleteSeller(id: string): Promise<void> {
  // Remove the seller and everything tied to them (their lives + activity).
  await db.delete(activityLog).where(eq(activityLog.sellerId, id));
  const saleIds = await db.select({ id: flashSales.id }).from(flashSales).where(eq(flashSales.sellerId, id));
  for (const s of saleIds) await db.delete(activityLog).where(eq(activityLog.saleId, s.id));
  await db.delete(flashSales).where(eq(flashSales.sellerId, id));
  await db.delete(sellers).where(eq(sellers.id, id));
  revalidateAll();
}

/** Save a single performance-metric cell (the editable Dashboard sheet). */
export async function updateMetric(id: string, column: string, value: number | null): Promise<void> {
  const allowed = new Set([
    "zoopFollowers","inLiveSignups","downloadsDriven","purchasesByDownloaders","viewStarts",
    "uniqueViewers","watched3min","peakConcurrent","addToCarts","sellerAttributedOrders",
    "unattributedOrders","paidCampaignOrders","uniqueBuyers","metaSpendInr","aisensyInr",
    "discountsInr","totalCostsInr","profitLossInr","ordersCount","netGmvInr",
  ]);
  if (!allowed.has(column)) throw new Error("Invalid column");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await db.update(flashSales).set({ [column]: value, updatedAt: new Date() } as any).where(eq(flashSales.id, id));
  revalidateAll();
}

/** Is a team password configured? (env TEAM_PASSWORD). Lets the gate skip the
 *  password step when none is set. The password itself never leaves the server. */
export async function isPasswordSet(): Promise<boolean> {
  return !!process.env.TEAM_PASSWORD;
}

/** Verify the team password server-side. Returns true if no password configured. */
export async function verifyTeamPassword(pw: string): Promise<boolean> {
  const real = process.env.TEAM_PASSWORD;
  if (!real) return true;
  return pw === real;
}

/** Look up a user ID by name — used client-side to map selected operator to DB id. */
export async function getUserIdByName(name: string): Promise<string | null> {
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.name, name)).limit(1);
  return u?.id ?? null;
}
