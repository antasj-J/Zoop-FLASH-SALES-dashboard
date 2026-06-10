"use client";

import { CheckCircle2, Circle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StageBadge } from "@/components/ui/badge";
import { istDateKey, formatTimeRange } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { SaleDTO } from "@/lib/types";

/** Right rail: quick-add + today's checklist (spec §6). */
export function RightRail({
  sales,
  todayKey,
  onCreate,
  onOpenSale,
}: {
  sales: SaleDTO[];
  todayKey: string;
  onCreate: () => void;
  onOpenSale: (id: string) => void;
}) {
  const today = sales
    .filter((s) => istDateKey(s.startsAt) === todayKey && s.stage !== "cancelled")
    .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-[var(--border)] bg-[var(--surface)]">
      <div className="border-b border-[var(--border)] p-4">
        <Button variant="primary" className="w-full" onClick={onCreate}>
          <Plus className="size-4" strokeWidth={1.75} /> Schedule a flash sale
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--text-tertiary)]">
          Today&apos;s checklist
        </h3>
        {today.length === 0 ? (
          <p className="text-sm text-[var(--text-tertiary)]">Nothing live today.</p>
        ) : (
          <div className="space-y-2">
            {today.map((s) => (
              <button
                key={s.id}
                onClick={() => onOpenSale(s.id)}
                className="block w-full rounded-md border border-[var(--border)] p-3 text-left hover:bg-[var(--surface-2)]"
              >
                <div className="flex items-center justify-between">
                  <span className="tnum text-xs text-[var(--text-tertiary)]">
                    {formatTimeRange(s.startsAt, s.durationMin)}
                  </span>
                  <StageBadge stage={s.stage} />
                </div>
                <div className="mt-0.5 truncate text-sm font-medium text-[var(--text-primary)]">
                  {s.sellerName}
                </div>
                <div className="mt-2 flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                  <Prep ok={s.prepBannerDone} label="Banner" />
                  <Prep ok={s.prepScheduledLiveDone} label="Live" />
                  <Prep ok={s.prepClevertapDone} label="CT" />
                  <Prep ok={s.prepWaBroadcastDone} label="WA" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}

function Prep({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={cn("flex items-center gap-1", ok ? "text-[var(--success)]" : "text-[var(--text-tertiary)]")}>
      {ok ? <CheckCircle2 className="size-3.5" strokeWidth={1.75} /> : <Circle className="size-3.5" strokeWidth={1.75} />}
      {label}
    </span>
  );
}
