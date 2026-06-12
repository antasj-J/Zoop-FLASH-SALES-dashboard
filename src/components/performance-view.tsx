"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Download, Search } from "lucide-react";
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
import { cn } from "@/lib/utils";
import { PERF_COLUMNS, GROUP_META, colValue, colDisplay, type MetricGroup, type PerfCol } from "@/lib/metrics";
import type { SaleDTO } from "@/lib/types";

export function PerformanceView({ initialSales }: { initialSales: SaleDTO[] }) {
  const qc = useQueryClient();
  const { data: sales = [] } = useSales(initialSales);
  const { openCreate } = useSalesUI();
  const [q, setQ] = useState("");
  const [onlyOrders, setOnlyOrders] = useState(false);
  const [sortKey, setSortKey] = useState<string>("date");
  const [sortDesc, setSortDesc] = useState(true);

  function valFor(s: SaleDTO, key: string): number {
    if (key === "date") return +new Date(s.startsAt);
    const col = PERF_COLUMNS.find((c) => c.key === key);
    return col ? colValue(s, col) ?? -1 : -1;
  }
  function toggleSort(key: string) {
    if (sortKey === key) setSortDesc((d) => !d);
    else { setSortKey(key); setSortDesc(true); }
  }

  const rows = useMemo(() => {
    let list = sales.filter((s) => ["sale_done", "payout_done"].includes(s.stage));
    if (onlyOrders) list = list.filter((s) => (s.ordersCount ?? 0) > 0);
    if (q.trim()) list = list.filter((s) => s.sellerName.toLowerCase().includes(q.toLowerCase()));
    const dir = sortDesc ? -1 : 1;
    return [...list].sort((a, b) => (valFor(a, sortKey) - valFor(b, sortKey)) * dir);
  }, [sales, onlyOrders, q, sortKey, sortDesc]);

  async function save(id: string, column: string, rawVal: string) {
    const value = rawVal.trim() === "" ? null : Math.round(Number(rawVal.replace(/[₹,]/g, "")));
    if (value !== null && Number.isNaN(value)) return;
    await updateMetric(id, column, value);
    popPikachu();
    qc.invalidateQueries({ queryKey: ["sales"] });
  }

  function exportCsv() {
    const headers = ["FS#", "Date", "Seller", ...PERF_COLUMNS.map((c) => c.label)];
    const lines = [headers.join(",")];
    rows.forEach((s) => {
      const cells = [
        s.displayNo != null ? fsLabel(s.displayNo) : "",
        formatDateIST(s.startsAt, "d MMM yyyy"),
        `"${s.sellerName.replace(/"/g, '""')}"`,
        ...PERF_COLUMNS.map((c) => { const v = colValue(s, c); return v == null ? "" : Math.round(v * 100) / 100; }),
      ];
      lines.push(cells.join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "zoop-flash-sales-performance.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  // group spans for the top band row
  const groupSpans = useMemo(() => {
    const out: { g: MetricGroup; n: number }[] = [];
    for (const c of PERF_COLUMNS) {
      const last = out[out.length - 1];
      if (last && last.g === c.group) last.n++;
      else out.push({ g: c.group, n: 1 });
    }
    return out;
  }, []);

  return (
    <>
      <PageHeader
        title="Performance"
        actions={
          <>
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Switch checked={onlyOrders} onCheckedChange={setOnlyOrders} /> Only with orders
            </label>
            <Button variant="secondary" onClick={exportCsv}><Download className="size-4" strokeWidth={1.75} /> Export CSV</Button>
            <Button variant="primary" onClick={() => openCreate()}><Plus className="size-4" strokeWidth={1.75} /> New entry</Button>
          </>
        }
      />
      <div className="flex items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-6 py-2.5">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-[var(--text-tertiary)]" strokeWidth={1.75} />
          <Input className="h-9 pl-8" placeholder="Search seller…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <span className="text-xs text-[var(--text-tertiary)]">{rows.length} lives · click a header to sort · click a cell to edit</span>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <table className="border-separate border-spacing-0 text-xs">
          <thead className="sticky top-0 z-20">
            {/* group band */}
            <tr>
              <th className="sticky left-0 z-30 bg-[var(--surface-2)]" style={{ left: 0 }} colSpan={3} />
              {groupSpans.map((gs, i) => (
                <th key={i} colSpan={gs.n} className="h-7 px-3 text-left text-[10px] font-semibold uppercase tracking-wide"
                  style={{ background: GROUP_META[gs.g].bg, color: GROUP_META[gs.g].hex, borderBottom: `2px solid ${GROUP_META[gs.g].hex}` }}>
                  {GROUP_META[gs.g].label}
                </th>
              ))}
            </tr>
            {/* column headers */}
            <tr>
              <Th sticky left={0} className="min-w-[60px]" onSort={() => toggleSort("date")} active={sortKey === "date"} desc={sortDesc}>FS#</Th>
              <Th sticky left={60} className="min-w-[92px]">Date</Th>
              <Th sticky left={152} className="min-w-[150px] border-r border-[var(--border-strong)]">Seller</Th>
              {PERF_COLUMNS.map((c) => (
                <Th key={c.key} num group={c.group} onSort={() => toggleSort(c.key)} active={sortKey === c.key} desc={sortDesc}>
                  {c.label}
                </Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id} className="hover:bg-[var(--surface-2)]/40">
                <Td sticky left={0} className="tnum font-medium">{s.displayNo != null ? fsLabel(s.displayNo) : "—"}</Td>
                <Td sticky left={60} className="tnum whitespace-nowrap text-[var(--text-secondary)]">{formatDateIST(s.startsAt, "d MMM")}</Td>
                <Td sticky left={152} className="border-r border-[var(--border-strong)] font-medium">
                  <span className="flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full" style={{ background: STAGE_META[s.stage].hex }} />
                    <span className="truncate">{s.sellerName}</span>
                  </span>
                </Td>
                {PERF_COLUMNS.map((c) =>
                  c.derived ? (
                    <Td key={c.key} num className="tnum text-[var(--text-secondary)]" group={c.group} tint>
                      {colDisplay(s, c)}
                    </Td>
                  ) : (
                    <EditCell key={c.key} value={colValue(s, c)} money={c.money} group={c.group}
                      onSave={(v) => save(s.id, c.key, v)} />
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="flex h-40 items-center justify-center text-sm text-[var(--text-tertiary)]">No completed lives yet.</div>
        )}
      </div>
    </>
  );
}

function Th({ children, num, sticky, left, className, onSort, active, desc, group }: {
  children?: React.ReactNode; num?: boolean; sticky?: boolean; left?: number; className?: string;
  onSort?: () => void; active?: boolean; desc?: boolean; group?: MetricGroup;
}) {
  return (
    <th
      style={{ ...(sticky ? { left } : {}), ...(group ? { background: GROUP_META[group].bg } : {}) }}
      className={cn(
        "h-9 whitespace-nowrap border-b border-[var(--border)] px-3 text-[11px] font-medium uppercase tracking-wide text-[var(--text-secondary)]",
        !group && "bg-[var(--surface-2)]",
        num ? "text-right" : "text-left",
        sticky && "sticky z-20 bg-[var(--surface-2)]",
        className,
      )}
    >
      {onSort ? (
        <button onClick={onSort} className={cn("inline-flex items-center gap-1 hover:text-[var(--text-primary)]", num && "ml-auto", active && "text-[var(--text-primary)]")}>
          {children}{active && <span className="text-[9px]">{desc ? "↓" : "↑"}</span>}
        </button>
      ) : children}
    </th>
  );
}

function Td({ children, num, sticky, left, className, group, tint }: {
  children?: React.ReactNode; num?: boolean; sticky?: boolean; left?: number; className?: string; group?: MetricGroup; tint?: boolean;
}) {
  return (
    <td
      style={{ ...(sticky ? { left } : {}), ...(tint && group ? { background: GROUP_META[group].bg + "80" } : {}) }}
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

function EditCell({ value, money, onSave, group }: { value: number | null; money?: boolean; onSave: (v: string) => void; group?: MetricGroup }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  if (editing) {
    return (
      <td className="h-9 border-b border-r border-[var(--border)] p-0">
        <input autoFocus type="text" inputMode="numeric" value={draft}
          onChange={(e) => setDraft(e.target.value)} onFocus={(e) => e.target.select()}
          onBlur={() => { onSave(draft); setEditing(false); }}
          onKeyDown={(e) => { if (e.key === "Enter") { onSave(draft); setEditing(false); } if (e.key === "Escape") setEditing(false); }}
          className="h-9 w-full bg-[#fffbeb] px-3 text-right text-xs tnum outline-none ring-2 ring-inset ring-[var(--zoop-yellow)]" />
      </td>
    );
  }
  return (
    <td
      tabIndex={0}
      onClick={() => { setDraft(value?.toString() ?? ""); setEditing(true); }}
      onFocus={() => { setDraft(value?.toString() ?? ""); setEditing(true); }}
      style={group ? { background: GROUP_META[group].bg + "60" } : undefined}
      className="h-9 cursor-cell select-text border-b border-r border-[var(--border)] px-3 text-right text-xs tnum text-[var(--text-primary)] hover:bg-[#fffbeb] focus:outline-2 focus:outline-[var(--zoop-yellow)]"
    >
      {value == null ? <span className="text-[var(--text-tertiary)]">—</span> : money ? "₹" + Math.round(value).toLocaleString("en-IN") : Math.round(value).toLocaleString("en-IN")}
    </td>
  );
}
