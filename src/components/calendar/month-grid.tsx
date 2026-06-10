"use client";

import { useState } from "react";
import {
  addDays,
  endOfMonth,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { istDateKey, formatTimeIST } from "@/lib/time";
import { STAGE_META } from "@/lib/domain";
import { cn } from "@/lib/utils";
import type { SaleDTO } from "@/lib/types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function MonthGrid({
  anchor,
  sales,
  todayKey,
  onOpenSale,
  onCreateAt,
}: {
  anchor: Date;
  sales: SaleDTO[];
  todayKey: string;
  onOpenSale: (id: string) => void;
  onCreateAt: (dateISO: string, timeHHmm: string) => void;
}) {
  const monthStart = startOfMonth(anchor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const monthEnd = endOfMonth(anchor);
  const cells: Date[] = [];
  let cur = gridStart;
  while (cur <= monthEnd || cells.length % 7 !== 0 || cells.length < 35) {
    cells.push(cur);
    cur = addDays(cur, 1);
    if (cells.length >= 42) break;
  }

  const byDay = new Map<string, SaleDTO[]>();
  for (const s of sales) {
    const k = istDateKey(s.startsAt);
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k)!.push(s);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="grid shrink-0 grid-cols-7 border-b border-[var(--border)]">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="bg-[var(--surface-2)] px-2 py-2 text-xs uppercase text-[var(--text-tertiary)]"
          >
            {w}
          </div>
        ))}
      </div>
      <div className="grid flex-1 grid-cols-7 grid-rows-6">
        {cells.map((d) => {
          const key = format(d, "yyyy-MM-dd");
          const inMonth = isSameMonth(d, monthStart);
          const isToday = key === todayKey;
          const list = (byDay.get(key) ?? []).sort(
            (a, b) => +new Date(a.startsAt) - +new Date(b.startsAt),
          );
          return (
            <div
              key={key}
              onDoubleClick={() => onCreateAt(key, "16:00")}
              className={cn(
                "min-h-0 border-b border-l border-[var(--border)] p-1.5",
                !inMonth && "bg-[var(--surface-2)]/40",
              )}
            >
              <div className="mb-1 flex items-center justify-between">
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-xs tnum",
                    isToday
                      ? "bg-[var(--zoop-yellow)] font-medium text-[var(--zoop-black)]"
                      : inMonth
                        ? "text-[var(--text-primary)]"
                        : "text-[var(--text-tertiary)]",
                  )}
                >
                  {format(d, "d")}
                </span>
              </div>
              <div className="space-y-1">
                {list.slice(0, 3).map((s) => (
                  <Pill key={s.id} sale={s} onClick={() => onOpenSale(s.id)} />
                ))}
                {list.length > 3 && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <button className="w-full rounded-[4px] px-1 text-left text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
                        +{list.length - 3} more
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-56 p-2">
                      <div className="mb-1 px-1 text-xs font-medium text-[var(--text-secondary)]">
                        {format(d, "EEE d MMM")}
                      </div>
                      <div className="space-y-1">
                        {list.map((s) => (
                          <Pill key={s.id} sale={s} onClick={() => onOpenSale(s.id)} />
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Pill({ sale, onClick }: { sale: SaleDTO; onClick: () => void }) {
  const meta = STAGE_META[sale.stage];
  const cancelled = sale.stage === "cancelled";
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-1.5 truncate rounded-[4px] px-1.5 py-0.5 text-left text-xs hover:bg-[var(--surface-2)]",
        sale.hasClash && "ring-1 ring-[var(--danger)]",
      )}
      style={cancelled ? { opacity: 0.5 } : undefined}
    >
      <span
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: cancelled ? "var(--text-tertiary)" : meta.hex }}
      />
      <span className="tnum text-[var(--text-tertiary)]">
        {formatTimeIST(sale.startsAt, "h:mma").toLowerCase().replace(":00", "")}
      </span>
      <span
        className="truncate text-[var(--text-primary)]"
        style={cancelled ? { textDecoration: "line-through" } : undefined}
      >
        {sale.sellerName}
      </span>
    </button>
  );
}
