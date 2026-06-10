"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { STAGE_META, PAYOUT_META, type SaleStage, type PayoutStatus } from "@/lib/domain";

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center rounded-full px-2.5 text-xs font-medium",
        "bg-[var(--surface-2)] text-[var(--text-secondary)]",
        className,
      )}
      {...props}
    />
  );
}

export function StageBadge({ stage }: { stage: SaleStage }) {
  const meta = STAGE_META[stage];
  const cancelled = stage === "cancelled";
  return (
    <span
      className="inline-flex h-[22px] items-center rounded-full px-2.5 text-xs font-medium"
      style={{
        backgroundColor: meta.bg,
        color: cancelled ? "var(--text-tertiary)" : meta.hex,
        textDecoration: cancelled ? "line-through" : undefined,
      }}
    >
      {meta.label}
    </span>
  );
}

const TONE_STYLE: Record<string, React.CSSProperties> = {
  neutral: { background: "var(--surface-2)", color: "var(--text-secondary)" },
  warning: { background: "#f59e0b1a", color: "#f59e0b" },
  success: { background: "#22c55e1a", color: "#16a34a" },
  danger:  { background: "#ef44441a", color: "#ef4444" },
};

export function PayoutBadge({ status }: { status: PayoutStatus }) {
  const meta = PAYOUT_META[status];
  return (
    <span
      className="inline-flex h-[22px] items-center rounded-full px-2.5 text-xs font-medium"
      style={TONE_STYLE[meta.tone]}
    >
      {meta.label}
    </span>
  );
}
