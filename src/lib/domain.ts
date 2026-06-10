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

/** Stage colors — match sheet conventions:
 *  Tentative=amber, Scheduled=blue, Confirmed=green, Done=indigo, Payout=emerald, Cancelled=red */
export const STAGE_META: Record<SaleStage, { label: string; hex: string; bg: string; abbr: string }> = {
  shortlisted: { label: "Shortlisted", hex: "#94a3b8", bg: "#94a3b814", abbr: "SL" },
  pitched:     { label: "Tentative",   hex: "#f59e0b", bg: "#f59e0b14", abbr: "TN" },
  date_locked: { label: "Scheduled",   hex: "#3b82f6", bg: "#3b82f614", abbr: "SC" },
  prep_done:   { label: "Confirmed",   hex: "#22c55e", bg: "#22c55e14", abbr: "CF" },
  sale_done:   { label: "Done",        hex: "#6366f1", bg: "#6366f114", abbr: "DN" },
  payout_done: { label: "Payout Done", hex: "#059669", bg: "#05966914", abbr: "PD" },
  cancelled:   { label: "Cancelled",   hex: "#ef4444", bg: "#ef444414", abbr: "X"  },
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
