"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, ArrowUpDown, Download, Search } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/misc";
import { useSales } from "@/hooks/queries";
import { useSalesUI } from "@/components/sales-ui-provider";
import { popPikachu } from "@/components/pikachu";
import { updateMetric } from "@/server/actions";
import { fsLabel, STAGE_META } from "@/lib/domain";
import { formatDateIST } from "@/lib/time";
import { inr, cn } from "@/lib/utils";
import { METRIC_FIELDS, type SaleDTO, type SaleMetrics } from "@/lib/types";

type SortKey = "date" | "ordersCount" | "netGmvInr" | keyof SaleMetrics;

// Editable spreadsheet of the old Dashboard tab. Every cell is editable inline.
export function PerformanceView({ initialSales }: { initialSales: SaleDTO[] }) {
  const qc = useQueryClient();
  const { data: sales = [] } = useSales(initialSales);
  const { openCreate } = useSalesUI();
  const [q, setQ] = useState("");
  const [onlyOrders, setOnlyOrders] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDesc, setSortDesc] = useState(true);

  function getVal(s: SaleDTO, k: SortKey): number {
    if (k === "date") return +new Date(s.startsAt);
    if (k === "ordersCount") return s.ordersCount ?? -1;
    if (k === "netGmvInr") return s.netGmvInr ?? -1;
    return s.metrics[k] ?? -1;
  }
  function toggleSort(k: SortKey) {
    if (sortKey === k) setSortDesc((d) => !d);
    else { setSortKey(k); setSortDesc(true); }
  }

  const rows = useMemo(() => {
    let list = sales.filter((s) => ["sale_done", "payout_done"].includes(s.stage));
    if (onlyOrders) list = list.filter((s) => (s.ordersCount ?? 0) > 0);
    if (q.trim()) list = list.filter((s) => s.sellerName.toLowerCase().includes(q.toLowerCase()));
    const dir = sortDesc ? -1 : 1;
    return [...list].sort((a, b) => (getVal(a, sortKey) - getVal(b, sortKey)) * dir);
  }, [sales, onlyOrders, q, sortKey, sortDesc]);

  function exportCsv() {
    const headers = ["FS#", "Date", "Seller", "Stage", "Orders", "Net GMV", ...METRIC_FIELDS.map((f) => f.label), "ROAS"];
    const lines = [headers.join(",")];
    rows.forEach((s) => {
      const roas = s.metrics.totalCostsInr && s.metrics.totalCostsInr > 0 && s.netGmvInr != null
        ? (s.netGmvInr / s.metrics.totalCostsInr).toFixed(2) : "";
      const cells = [
        s.displayNo != null ? fsLabel(s.displayNo) : "",
        formatDateIST(s.startsAt, "d MMM yyyy"),
        `"${s.sellerName.replace(/"/g, '""')}"`,
        STAGE_META[s.stage].label,
        s.ordersCount ?? "",
        s.netGmvInr ?? "",
        ...METRIC_FIELDS.map((f) => s.metrics[f.key] ?? ""),
        roas,
      ];
      lines.push(cells.join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zoop-flash-sales-performance.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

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
    popPikachu();
    qc.invalidateQueries({ queryKey: ["sales"] });
  }

  return (
    <>
      <PageHeader
        title="Performance"
        actions={
          <>
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Switch checked={onlyOrders} onCheckedChange={setOnlyOrders} />
              Only with orders
            </label>
            <Button variant="secondary" onClick={exportCsv}>
              <Download className="size-4" strokeWidth={1.75} /> Export CSV
            </Button>
            <Button variant="primary" onClick={() => openCreate()}>
              <Plus className="size-4" strokeWidth={1.75} /> New entry
            </Button>
          </>
        }
      />
      <div className="flex items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-6 py-2.5">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-[var(--text-tertiary)]" strokeWidth={1.75} />
          <Input className="h-9 pl-8" placeholder="Search seller…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <span className="text-xs text-[var(--text-tertiary)]">
          {rows.length} lives · click a header to sort · click a cell to edit
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="border-separate border-spacing-0 text-xs">
          <thead className="sticky top-0 z-10">
            <tr>
              <Th sticky left={0} className="min-w-[64px]">FS#</Th>
              <Th sticky left={64} className="min-w-[96px]" onSort={() => toggleSort("date")} active={sortKey === "date"} desc={sortDesc}>Date</Th>
              <Th sticky left={160} className="min-w-[150px] border-r border-[var(--border-strong)]">Seller</Th>
              <Th num onSort={() => toggleSort("ordersCount")} active={sortKey === "ordersCount"} desc={sortDesc}>Orders</Th>
              <Th num onSort={() => toggleSort("netGmvInr")} active={sortKey === "netGmvInr"} desc={sortDesc}>Net GMV</Th>
              {METRIC_FIELDS.map((f) => (
                <Th key={f.key} num onSort={() => toggleSort(f.key)} active={sortKey === f.key} desc={sortDesc}>{f.label}</Th>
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
                  <Td sticky left={0} className="tnum font-medium">{s.displayNo != null ? fsLabel(s.displayNo) : "—"}</Td>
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

function Th({ children, num, sticky, left, className, onSort, active, desc }: {
  children?: React.ReactNode; num?: boolean; sticky?: boolean; left?: number; className?: string;
  onSort?: () => void; active?: boolean; desc?: boolean;
}) {
  return (
    <th
      style={sticky ? { left } : undefined}
      className={cn(
        "h-9 whitespace-nowrap border-b border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]",
        num ? "text-right" : "text-left",
        sticky && "sticky z-20",
        className,
      )}
    >
      {onSort ? (
        <button
          onClick={onSort}
          className={cn("inline-flex items-center gap-1 hover:text-[var(--text-primary)]", num && "ml-auto", active && "text-[var(--text-primary)]")}
        >
          {children}
          <ArrowUpDown className={cn("size-3", active ? "opacity-90" : "opacity-40")} />
          {active && <span className="text-[9px]">{desc ? "↓" : "↑"}</span>}
        </button>
      ) : (
        children
      )}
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
