"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { useSales } from "@/hooks/queries";
import { useSalesUI } from "@/components/sales-ui-provider";
import { updateMetric } from "@/server/actions";
import { fsLabel, STAGE_META } from "@/lib/domain";
import { formatDateIST } from "@/lib/time";
import { inr, cn } from "@/lib/utils";
import { METRIC_FIELDS, type SaleDTO, type SaleMetrics } from "@/lib/types";

// Editable spreadsheet of the old Dashboard tab. Every cell is editable inline.
export function PerformanceView({ initialSales }: { initialSales: SaleDTO[] }) {
  const qc = useQueryClient();
  const { data: sales = [] } = useSales(initialSales);
  const { openCreate } = useSalesUI();

  // Only show sales that have happened (sale_done / payout_done) by default, newest first.
  const rows = useMemo(
    () =>
      [...sales]
        .filter((s) => ["sale_done", "payout_done"].includes(s.stage))
        .sort((a, b) => +new Date(b.startsAt) - +new Date(a.startsAt)),
    [sales],
  );

  // Totals row
  const totals = useMemo(() => {
    const t: Record<string, number> = { ordersCount: 0, netGmvInr: 0 };
    METRIC_FIELDS.forEach((f) => (t[f.key] = 0));
    rows.forEach((s) => {
      t.ordersCount += s.ordersCount ?? 0;
      t.netGmvInr += s.netGmvInr ?? 0;
      METRIC_FIELDS.forEach((f) => (t[f.key] += s.metrics[f.key] ?? 0));
    });
    return t;
  }, [rows]);

  async function save(id: string, column: string, raw: string) {
    const value = raw.trim() === "" ? null : Math.round(Number(raw.replace(/[₹,]/g, "")));
    if (value !== null && Number.isNaN(value)) return;
    await updateMetric(id, column, value);
    qc.invalidateQueries({ queryKey: ["sales"] });
  }

  return (
    <>
      <PageHeader
        title="Performance"
        actions={
          <>
            <span className="hidden text-xs text-[var(--text-tertiary)] sm:inline">
              {rows.length} lives · click any cell to edit
            </span>
            <Button variant="primary" onClick={() => openCreate()}>
              <Plus className="size-4" strokeWidth={1.75} /> New entry
            </Button>
          </>
        }
      />
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="border-separate border-spacing-0 text-xs">
          <thead className="sticky top-0 z-10">
            <tr>
              <Th sticky left={0} className="min-w-[64px]">FS#</Th>
              <Th sticky left={64} className="min-w-[96px]">Date</Th>
              <Th sticky left={160} className="min-w-[150px] border-r border-[var(--border-strong)]">Seller</Th>
              <Th num>Orders</Th>
              <Th num>Net GMV</Th>
              {METRIC_FIELDS.map((f) => (
                <Th key={f.key} num>{f.label}</Th>
              ))}
              <Th num>ROAS</Th>
              <Th num>Conv%</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const roas = s.metrics.totalCostsInr && s.metrics.totalCostsInr > 0 && s.netGmvInr != null
                ? (s.netGmvInr / s.metrics.totalCostsInr).toFixed(2) + "x"
                : "—";
              const conv = s.metrics.uniqueViewers && s.metrics.uniqueViewers > 0 && s.ordersCount != null
                ? ((s.ordersCount / s.metrics.uniqueViewers) * 100).toFixed(1) + "%"
                : "—";
              return (
                <tr key={s.id} className="hover:bg-[var(--surface-2)]/50">
                  <Td sticky left={0} className="tnum font-medium">{fsLabel(s.fsNumber)}</Td>
                  <Td sticky left={64} className="tnum whitespace-nowrap text-[var(--text-secondary)]">
                    {formatDateIST(s.startsAt, "d MMM")}
                  </Td>
                  <Td sticky left={160} className="border-r border-[var(--border-strong)] font-medium">
                    <span className="flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full" style={{ background: STAGE_META[s.stage].hex }} />
                      <span className="truncate">{s.sellerName}</span>
                    </span>
                  </Td>
                  <EditCell value={s.ordersCount} onSave={(v) => save(s.id, "ordersCount", v)} />
                  <EditCell value={s.netGmvInr} money onSave={(v) => save(s.id, "netGmvInr", v)} />
                  {METRIC_FIELDS.map((f) => (
                    <EditCell
                      key={f.key}
                      value={s.metrics[f.key]}
                      money={f.money}
                      onSave={(v) => save(s.id, f.key as keyof SaleMetrics as string, v)}
                    />
                  ))}
                  <Td num className="tnum text-[var(--text-secondary)]">{roas}</Td>
                  <Td num className="tnum text-[var(--text-secondary)]">{conv}</Td>
                </tr>
              );
            })}
            {/* Totals */}
            <tr className="bg-[var(--surface-2)] font-medium">
              <Td sticky left={0} className="font-semibold">TOTAL</Td>
              <Td sticky left={64} />
              <Td sticky left={160} className="border-r border-[var(--border-strong)]" />
              <Td num className="tnum">{totals.ordersCount.toLocaleString("en-IN")}</Td>
              <Td num className="tnum">{inr(totals.netGmvInr)}</Td>
              {METRIC_FIELDS.map((f) => (
                <Td key={f.key} num className="tnum">
                  {f.money ? inr(totals[f.key]) : totals[f.key].toLocaleString("en-IN")}
                </Td>
              ))}
              <Td num /><Td num />
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

function Th({ children, num, sticky, left, className }: {
  children?: React.ReactNode; num?: boolean; sticky?: boolean; left?: number; className?: string;
}) {
  return (
    <th
      style={sticky ? { left } : undefined}
      className={cn(
        "h-9 border-b border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]",
        num ? "text-right" : "text-left",
        sticky && "sticky z-20",
        className,
      )}
    >
      {children}
    </th>
  );
}

function Td({ children, num, sticky, left, className }: {
  children?: React.ReactNode; num?: boolean; sticky?: boolean; left?: number; className?: string;
}) {
  return (
    <td
      style={sticky ? { left } : undefined}
      className={cn(
        "h-9 border-b border-[var(--border)] px-3 text-[var(--text-primary)]",
        num ? "text-right" : "text-left",
        sticky && "sticky z-[1] bg-[var(--surface)]",
        className,
      )}
    >
      {children}
    </td>
  );
}

function EditCell({ value, money, onSave }: {
  value: number | null; money?: boolean; onSave: (v: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  if (editing) {
    return (
      <td className="h-9 border-b border-r border-[var(--border)] p-0">
        <input
          autoFocus
          type="text"
          inputMode="numeric"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={() => { onSave(draft); setEditing(false); }}
          onKeyDown={(e) => {
            if (e.key === "Enter") { onSave(draft); setEditing(false); }
            if (e.key === "Escape") setEditing(false);
          }}
          className="h-9 w-full bg-[#fffbeb] px-3 text-right text-xs tnum outline-none ring-2 ring-inset ring-[var(--zoop-yellow)]"
        />
      </td>
    );
  }
  return (
    <td
      tabIndex={0}
      onClick={() => { setDraft(value?.toString() ?? ""); setEditing(true); }}
      onFocus={() => { setDraft(value?.toString() ?? ""); setEditing(true); }}
      className="h-9 cursor-cell select-text border-b border-r border-[var(--border)] px-3 text-right text-xs tnum text-[var(--text-primary)] hover:bg-[#fffbeb] focus:outline-2 focus:outline-[var(--zoop-yellow)]"
    >
      {value == null ? <span className="text-[var(--text-tertiary)]">—</span> : money ? inr(value) : value.toLocaleString("en-IN")}
    </td>
  );
}
