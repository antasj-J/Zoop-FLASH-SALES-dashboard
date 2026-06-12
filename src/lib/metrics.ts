import type { SaleDTO } from "./types";

/** Column groups, mirroring the old Google-Sheet dashboard header bands. */
export type MetricGroup = "acq" | "eng" | "ord" | "fin";

export const GROUP_META: Record<MetricGroup, { label: string; hex: string; bg: string }> = {
  acq: { label: "Pre-sale acquisition", hex: "#2563eb", bg: "#eff5ff" },
  eng: { label: "Live-stream engagement", hex: "#7c3aed", bg: "#f5f1ff" },
  ord: { label: "Orders & attribution", hex: "#16a34a", bg: "#effaf1" },
  fin: { label: "Financials", hex: "#d97706", bg: "#fff7ea" },
};

export interface PerfCol {
  key: string;
  label: string;
  group: MetricGroup;
  money?: boolean;
  /** top-level SaleDTO field (orders / net GMV) rather than nested under metrics */
  sale?: boolean;
  /** computed, read-only */
  derived?: boolean;
}

/** Exact order from the Dashboard tab. */
export const PERF_COLUMNS: PerfCol[] = [
  // Pre-sale acquisition
  { key: "zoopFollowers", label: "Zoop followers", group: "acq" },
  { key: "inLiveSignups", label: "In-live sign-ups", group: "acq" },
  { key: "downloadsDriven", label: "Downloads (Linkrunner)", group: "acq" },
  { key: "purchasesByDownloaders", label: "Purchases by downloaders", group: "acq" },
  // Live-stream engagement
  { key: "viewStarts", label: "View starts", group: "eng" },
  { key: "uniqueViewers", label: "Unique viewers", group: "eng" },
  { key: "watched3min", label: "Watched >3 min", group: "eng" },
  { key: "pctWatched", label: "% watched >3 min", group: "eng", derived: true },
  { key: "peakConcurrent", label: "Peak concurrent", group: "eng" },
  { key: "addToCarts", label: "Add to carts", group: "eng" },
  { key: "viewerBuyerConv", label: "Viewer→buyer conv.", group: "eng", derived: true },
  // Orders & attribution
  { key: "ordersCount", label: "Orders (billing/admin)", group: "ord", sale: true },
  { key: "sellerAttributedOrders", label: "Seller-attr. orders", group: "ord" },
  { key: "unattributedOrders", label: "Unattributed orders", group: "ord" },
  { key: "paidCampaignOrders", label: "Paid-campaign orders", group: "ord" },
  { key: "uniqueBuyers", label: "Unique buyers", group: "ord" },
  // Financials
  { key: "metaSpendInr", label: "Meta spend", group: "fin", money: true },
  { key: "aisensyInr", label: "Aisensy", group: "fin", money: true },
  { key: "discountsInr", label: "Discounts", group: "fin", money: true },
  { key: "totalCostsInr", label: "Total costs", group: "fin", money: true },
  { key: "netGmvInr", label: "Net GMV", group: "fin", money: true, sale: true },
  { key: "profitLossInr", label: "Profit / (Loss)", group: "fin", money: true },
  { key: "roas", label: "ROAS", group: "fin", derived: true },
  { key: "cac", label: "CAC / buyer", group: "fin", money: true, derived: true },
];

/** Editable, stored columns (used by the in-calendar outcome editor). */
export const EDITABLE_COLUMNS = PERF_COLUMNS.filter((c) => !c.derived);

function raw(sale: SaleDTO, key: string): number | null {
  if (key === "ordersCount") return sale.ordersCount;
  if (key === "netGmvInr") return sale.netGmvInr;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (sale.metrics as any)[key] ?? null;
}

/** Value for any column, computing derived ones. Returns number|null. */
export function colValue(sale: SaleDTO, col: PerfCol): number | null {
  if (!col.derived) return raw(sale, col.key);
  const m = sale.metrics;
  if (col.key === "pctWatched")
    return m.uniqueViewers ? (m.watched3min ?? 0) / m.uniqueViewers * 100 : null;
  if (col.key === "viewerBuyerConv")
    return m.uniqueViewers ? (m.uniqueBuyers ?? 0) / m.uniqueViewers * 100 : null;
  if (col.key === "roas")
    return m.totalCostsInr ? (sale.netGmvInr ?? 0) / m.totalCostsInr : null;
  if (col.key === "cac")
    return m.uniqueBuyers ? (m.totalCostsInr ?? 0) / m.uniqueBuyers : null;
  return null;
}

/** Display string for a column value. */
export function colDisplay(sale: SaleDTO, col: PerfCol): string {
  const v = colValue(sale, col);
  if (v == null) return "—";
  if (col.key === "pctWatched" || col.key === "viewerBuyerConv") return v.toFixed(1) + "%";
  if (col.key === "roas") return v.toFixed(2) + "x";
  if (col.money) return "₹" + Math.round(v).toLocaleString("en-IN");
  return Math.round(v).toLocaleString("en-IN");
}

/** Indian states/UTs for the seller location dropdown. Delhi NCR is its own
 *  bucket; UP and HR are kept separate per ops request. */
export const SELLER_LOCATIONS = [
  "Delhi NCR",
  "Uttar Pradesh (UP)",
  "Haryana (HR)",
  "Rajasthan",
  "Punjab",
  "Maharashtra",
  "Gujarat",
  "Madhya Pradesh",
  "Bihar",
  "West Bengal",
  "Karnataka",
  "Tamil Nadu",
  "Telangana",
  "Andhra Pradesh",
  "Kerala",
  "Uttarakhand",
  "Himachal Pradesh",
  "Jharkhand",
  "Chhattisgarh",
  "Odisha",
  "Assam",
  "Jammu & Kashmir",
  "Chandigarh",
  "Goa",
  "Other",
];
