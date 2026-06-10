"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { flashSales, sellers, users } from "@/db/schema";
import { istToUtc } from "@/lib/time";
import type { SaleStage } from "@/lib/domain";

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    if (row.some((x) => x.trim() !== "")) rows.push(row);
  }
  return rows;
}

function parseDate(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  if (/^\d{4,6}(\.0)?$/.test(v)) {
    const d = new Date((Math.floor(parseFloat(v)) - 25569) * 86400 * 1000);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  const months = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
  const m1 = v.match(/(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})/);
  if (m1) {
    const mo = months.indexOf(m1[2].slice(0, 3).toLowerCase());
    if (mo >= 0) return `${m1[3]}-${String(mo+1).padStart(2,"0")}-${m1[1].padStart(2,"0")}`;
  }
  const m2 = v.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (m2) {
    const yr = m2[3].length === 2 ? "20" + m2[3] : m2[3];
    return `${yr}-${m2[2].padStart(2,"0")}-${m2[1].padStart(2,"0")}`;
  }
  return null;
}

function mapStatus(raw: string, dateISO: string): SaleStage {
  const s = raw.trim().toLowerCase();
  const past = new Date(dateISO + "T00:00:00").getTime() < Date.now();
  if (s.includes("cancel")) return "cancelled";
  if (s.includes("tentative")) return "pitched";
  if (s.includes("confirm") || s.includes("schedul")) return "date_locked";
  if (s.includes("done")) return past ? "sale_done" : "prep_done";
  return "date_locked";
}

function numOrNull(v: string | undefined): number | null {
  if (!v) return null;
  const n = parseFloat(v.replace(/[₹,]/g, ""));
  return Number.isNaN(n) ? null : Math.round(n);
}

export interface ImportResult {
  created: number;
  sellersCreated: number;
  skipped: number;
  errors: string[];
}

export async function importFlashSalesCsv(text: string): Promise<ImportResult> {
  const rows = parseCsv(text);
  const result: ImportResult = { created: 0, sellersCreated: 0, skipped: 0, errors: [] };
  if (rows.length < 2) return result;

  let headerIdx = rows.findIndex((r) => r.some((c) => /seller/i.test(c)));
  if (headerIdx < 0) headerIdx = 0;
  const header = rows[headerIdx].map((h) => h.trim().toLowerCase());
  const col = (kw: string) => header.findIndex((h) => h.includes(kw));
  const cSeller = col("seller");
  const cDate = col("date");
  const cStream = header.findIndex((h) => h.includes("stream"));
  const cStatus = col("status");
  const cOrders = header.findIndex((h) => h.includes("order"));
  const cGmv = header.findIndex((h) => h.includes("gmv"));
  const cPoc = col("poc");

  const allUsers = await db.select().from(users);
  const userByName = (name: string) =>
    allUsers.find((u) => u.name.toLowerCase().startsWith(name.trim().toLowerCase()));

  const fallbackUser = allUsers[0];
  if (!fallbackUser) { result.errors.push("No users in DB — seed first"); return result; }

  const existingSellers = await db.select().from(sellers);
  const sellerByName = new Map(existingSellers.map((s) => [s.name.toLowerCase(), s.id]));

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    const sellerName = (cSeller >= 0 ? r[cSeller] : "")?.trim();
    if (!sellerName || /^total$/i.test(sellerName)) { result.skipped++; continue; }
    const dateISO = cDate >= 0 ? parseDate(r[cDate] ?? "") : null;
    if (!dateISO) { result.errors.push(`Row ${i+1}: unparseable date for "${sellerName}"`); result.skipped++; continue; }

    let sellerId = sellerByName.get(sellerName.toLowerCase());
    if (!sellerId) {
      const pocId = cPoc >= 0 ? userByName(r[cPoc] ?? "")?.id ?? null : null;
      const [created] = await db.insert(sellers).values({ name: sellerName, ownerUserId: pocId, stage: "active" }).returning({ id: sellers.id });
      sellerId = created.id;
      sellerByName.set(sellerName.toLowerCase(), sellerId);
      result.sellersCreated++;
    }

    const pocId = (cPoc >= 0 ? userByName(r[cPoc] ?? "")?.id : null) ?? fallbackUser.id;
    const stage = mapStatus(cStatus >= 0 ? r[cStatus] ?? "" : "", dateISO);
    const streamRaw = cStream >= 0 ? (r[cStream] ?? "").trim() : "";
    const streamIds = streamRaw ? streamRaw.split(/[,&]/).map((x) => x.trim()).filter(Boolean) : null;

    await db.insert(flashSales).values({
      sellerId, pocUserId: pocId,
      startsAt: istToUtc(dateISO, "16:00"),
      durationMin: 90, stage, streamIds,
      ordersCount: cOrders >= 0 ? numOrNull(r[cOrders]) : null,
      netGmvInr: cGmv >= 0 ? numOrNull(r[cGmv]) : null,
      payoutStatus: "na",
    });
    result.created++;
  }
  return result;
}
