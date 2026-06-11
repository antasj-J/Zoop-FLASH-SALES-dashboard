/* ===================================================================
   Domain constants — single source of truth for enums, labels, colors.
   Stages match what the team actually calls things in the sheet.
   =================================================================== */

export const OPERATORS = [
  "Antas",
  "Aneemesh",
  "Surbhi",
  "Pooja",
  "Sanchi",
  "Raghav",
] as const;
export type Operator = (typeof OPERATORS)[number];

export const SALE_STAGES = [
  "shortlisted",
  "pitched",     // Tentative
  "date_locked", // Scheduled
  "prep_done",   // Confirmed
  "sale_done",   // Done (live happened)
  "payout_done",
  "cancelled",
] as const;
export type SaleStage = (typeof SALE_STAGES)[number];

export const SELLER_STAGES = [
  "lead",
  "contacted",
  "interested",
  "date_locked",
  "active",
  "recurring",
  "done",
  "churned",
  "denied",
] as const;
export type SellerStage = (typeof SELLER_STAGES)[number];

export const PAYOUT_STATUSES = ["na", "pending", "done", "disputed"] as const;
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

/** Stage colors (per ops request):
 *  Shortlisted = transparent + yellow outline · Tentative = orange · Scheduled = blue
 *  Confirmed = yellow · Done & Payout Done = green · Cancelled = red
 *  `hex` = bar/dot/outline color · `text` = legible badge text · `bg` = tinted fill */
export const STAGE_META: Record<
  SaleStage,
  { label: string; hex: string; text: string; bg: string; outline?: boolean; abbr: string }
> = {
  shortlisted: { label: "Shortlisted", hex: "#FFD60A", text: "#a16207", bg: "transparent", outline: true, abbr: "SL" },
  pitched:     { label: "Tentative",   hex: "#f97316", text: "#ea580c", bg: "#f973161a", abbr: "TN" },
  date_locked: { label: "Scheduled",   hex: "#3b82f6", text: "#2563eb", bg: "#3b82f61a", abbr: "SC" },
  prep_done:   { label: "Confirmed",   hex: "#eab308", text: "#a16207", bg: "#eab30824", abbr: "CF" },
  sale_done:   { label: "Done",        hex: "#22c55e", text: "#16a34a", bg: "#22c55e1a", abbr: "DN" },
  payout_done: { label: "Payout Done", hex: "#16a34a", text: "#15803d", bg: "#16a34a1a", abbr: "PD" },
  cancelled:   { label: "Cancelled",   hex: "#ef4444", text: "#ef4444", bg: "#ef44441a", abbr: "X"  },
};

export const SELLER_STAGE_META: Record<SellerStage, { label: string; hex: string }> = {
  lead:        { label: "Lead",        hex: "#94a3b8" },
  contacted:   { label: "Contacted",   hex: "#f59e0b" },
  interested:  { label: "Interested",  hex: "#eab308" },
  date_locked: { label: "Date locked", hex: "#22c55e" },
  active:      { label: "Active",      hex: "#3b82f6" },
  recurring:   { label: "Recurring",   hex: "#059669" },
  done:        { label: "Done",        hex: "#6366f1" },
  churned:     { label: "Churned",     hex: "#a1a1aa" },
  denied:      { label: "Denied",      hex: "#ef4444" },
};

export const PAYOUT_META: Record<PayoutStatus, { label: string; tone: "neutral" | "warning" | "success" | "danger" }> = {
  na:       { label: "N/A",      tone: "neutral"  },
  pending:  { label: "Pending",  tone: "warning"  },
  done:     { label: "Done",     tone: "success"  },
  disputed: { label: "Disputed", tone: "danger"   },
};

export const DEFAULT_DURATION_MIN = 90;

export const PIPELINE_ACTIVE_STAGES: SellerStage[] = [
  "lead", "contacted", "interested", "date_locked", "active", "recurring",
];
export const PIPELINE_TERMINAL_STAGES: SellerStage[] = ["done", "churned", "denied"];

export function fsLabel(n: number): string {
  return "FS" + String(n).padStart(3, "0");
}
