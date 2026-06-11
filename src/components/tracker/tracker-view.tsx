"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowUpDown, Search, Ban, UserCog } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StageBadge, PayoutBadge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSales, useUsers } from "@/hooks/queries";
import { useSalesUI } from "@/components/sales-ui-provider";
import { cancelSale, patchSale } from "@/server/actions";
import { fsLabel } from "@/lib/domain";
import { formatDateIST, formatTimeIST, istDateKey } from "@/lib/time";
import { inr, num, cn } from "@/lib/utils";
import type { SaleDTO, UserDTO } from "@/lib/types";

type View = "all" | "mine" | "payouts" | "week";

export function TrackerView({
  initialSales,
  initialUsers,
}: {
  initialSales: SaleDTO[];
  initialUsers: UserDTO[];
}) {
  const qc = useQueryClient();
  const { data: sales = [] } = useSales(initialSales);
  const { data: users = [] } = useUsers(initialUsers);
  const { openSale, openCreate } = useSalesUI();
  const [view, setView] = useState<View>("all");
  const [q, setQ] = useState("");
  const [sorting, setSorting] = useState<SortingState>([{ id: "startsAt", desc: true }]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const operators = users.filter((u) => u.active);
  const todayKey = istDateKey(new Date());

  const stats = useMemo(() => {
    const now = Date.now();
    const done = sales.filter((s) => s.stage === "sale_done" || s.stage === "payout_done");
    return {
      done: done.length,
      cancelled: sales.filter((s) => s.stage === "cancelled").length,
      upcoming: sales.filter((s) => s.stage !== "cancelled" && +new Date(s.startsAt) >= now).length,
      gmv: done.reduce((a, s) => a + (s.netGmvInr ?? 0), 0),
      orders: done.reduce((a, s) => a + (s.ordersCount ?? 0), 0),
      payoutsPending: sales.filter((s) => s.payoutStatus === "pending").length,
    };
  }, [sales]);

  const rows = useMemo(() => {
    const now = Date.now();
    const weekEnd = now + 7 * 864e5;
    let list = sales;
    if (view === "payouts") list = list.filter((s) => s.payoutStatus === "pending");
    if (view === "week")
      list = list.filter((s) => {
        const t = +new Date(s.startsAt);
        return t >= now && t <= weekEnd;
      });
    // "mine" handled client-side approximate: most-recent owner; we filter via selected POC chips instead
    if (q.trim()) {
      const ql = q.toLowerCase();
      list = list.filter(
        (s) =>
          s.sellerName.toLowerCase().includes(ql) ||
          s.pocName.toLowerCase().includes(ql) ||
          fsLabel(s.fsNumber).toLowerCase().includes(ql),
      );
    }
    return list;
  }, [sales, view, q]);

  const selectedIds = Object.keys(selected).filter((k) => selected[k]);

  const columns = useMemo<ColumnDef<SaleDTO>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllRowsSelected()}
            onCheckedChange={(v) => table.toggleAllRowsSelected(!!v)}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onClick={(e) => e.stopPropagation()}
            onCheckedChange={(v) => row.toggleSelected(!!v)}
          />
        ),
        enableSorting: false,
      },
      {
        accessorKey: "displayNo",
        header: "FS#",
        cell: ({ row }) =>
          row.original.displayNo != null
            ? <span className="tnum">{fsLabel(row.original.displayNo)}</span>
            : <span className="text-[var(--text-tertiary)]">—</span>,
      },
      {
        accessorKey: "startsAt",
        header: "Date",
        cell: ({ row }) => (
          <span className="tnum whitespace-nowrap">
            {formatDateIST(row.original.startsAt, "d MMM")}{" "}
            <span className="text-[var(--text-tertiary)]">
              {formatTimeIST(row.original.startsAt)}
            </span>
          </span>
        ),
      },
      { accessorKey: "sellerName", header: "Seller" },
      { accessorKey: "pocName", header: "POC" },
      {
        accessorKey: "stage",
        header: "Stage",
        cell: ({ row }) => <StageBadge stage={row.original.stage} />,
      },
      {
        id: "discount",
        header: "Discount",
        cell: ({ row }) =>
          row.original.customerDiscountPct != null ? (
            <span className="tnum">
              {row.original.customerDiscountPct}%
              <span className="text-[var(--text-tertiary)]">
                {" "}
                / {row.original.sellerBornePct ?? 0}%
              </span>
            </span>
          ) : (
            "—"
          ),
      },
      {
        accessorKey: "payoutStatus",
        header: "Payout",
        cell: ({ row }) => <PayoutBadge status={row.original.payoutStatus} />,
      },
      {
        accessorKey: "ordersCount",
        header: "Orders",
        cell: ({ row }) => <span className="tnum">{num(row.original.ordersCount)}</span>,
      },
      {
        accessorKey: "netGmvInr",
        header: "Net GMV",
        cell: ({ row }) => <span className="tnum">{inr(row.original.netGmvInr)}</span>,
      },
    ],
    [],
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, rowSelection: selected },
    onSortingChange: setSorting,
    onRowSelectionChange: setSelected,
    getRowId: (r) => r.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  async function bulkReassign(pocId: string) {
    await Promise.all(selectedIds.map((id) => patchSale(id, { pocUserId: pocId })));
    setSelected({});
    qc.invalidateQueries();
  }
  async function bulkCancel() {
    await Promise.all(selectedIds.map((id) => cancelSale(id)));
    setSelected({});
    qc.invalidateQueries();
  }

  return (
    <>
      <PageHeader
        title="Tracker"
        center={
          <Tabs value={view} onValueChange={(v) => setView(v as View)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="week">This week</TabsTrigger>
              <TabsTrigger value="payouts">Pending payouts</TabsTrigger>
            </TabsList>
          </Tabs>
        }
        actions={
          <Button variant="primary" onClick={() => openCreate()}>
            New sale
          </Button>
        }
      />

      {/* Top stats */}
      <div className="flex flex-wrap items-stretch gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-6 py-3">
        <Stat label="Flash sales done" value={num(stats.done)} accent="var(--success)" />
        <Stat label="Upcoming" value={num(stats.upcoming)} accent="var(--blue)" />
        <Stat label="Cancelled" value={num(stats.cancelled)} accent="var(--danger)" />
        <Stat label="Total GMV" value={inr(stats.gmv)} accent="var(--zoop-black)" />
        <Stat label="Total orders" value={num(stats.orders)} />
        <Stat label="Payouts pending" value={num(stats.payoutsPending)} accent="var(--warning)" />
      </div>

      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-6 py-2.5">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-[var(--text-tertiary)]" strokeWidth={1.75} />
          <Input
            className="pl-8"
            placeholder="Search seller, POC, FS#…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-[var(--text-secondary)]">
              {selectedIds.length} selected
            </span>
            <Select onValueChange={bulkReassign}>
              <SelectTrigger className="h-8 w-40">
                <span className="flex items-center gap-1.5 text-sm">
                  <UserCog className="size-4" strokeWidth={1.75} /> Reassign POC
                </span>
              </SelectTrigger>
              <SelectContent>
                {operators.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="destructive" size="sm" onClick={bulkCancel}>
              <Ban className="size-4" strokeWidth={1.75} /> Cancel
            </Button>
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead className="sticky top-0 z-10">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h, i) => (
                  <th
                    key={h.id}
                    className={cn(
                      "border-b border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]",
                      i === 1 && "sticky left-0 z-20 bg-[var(--surface-2)]",
                      ["ordersCount", "netGmvInr"].includes(h.column.id) && "text-right",
                    )}
                  >
                    {h.isPlaceholder ? null : h.column.getCanSort() ? (
                      <button
                        className={cn(
                          "inline-flex items-center gap-1 cursor-pointer hover:text-[var(--text-primary)]",
                          ["ordersCount", "netGmvInr"].includes(h.column.id) && "ml-auto",
                        )}
                        onClick={h.column.getToggleSortingHandler()}
                      >
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        <ArrowUpDown className="size-3 opacity-50" />
                      </button>
                    ) : (
                      <span className="inline-flex items-center">
                        {flexRender(h.column.columnDef.header, h.getContext())}
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => {
              const tone = rowTone(row.original, todayKey);
              return (
                <tr
                  key={row.id}
                  onClick={() => openSale(row.original.id)}
                  className="group cursor-pointer"
                  style={{ backgroundColor: tone.trBg }}
                >
                  {row.getVisibleCells().map((cell, i) => (
                    <td
                      key={cell.id}
                      className={cn(
                        "h-10 border-b border-[var(--border)] px-3 text-[var(--text-primary)] group-hover:brightness-95",
                        i === 0 && "border-l-[3px]",
                        i === 1 && "sticky left-0 z-[1]",
                        ["ordersCount", "netGmvInr"].includes(cell.column.id) && "text-right",
                      )}
                      style={{
                        ...(i === 0 ? { borderLeftColor: tone.accent } : {}),
                        ...(i === 1 ? { background: tone.stickyBg } : {}),
                      }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="flex h-40 items-center justify-center text-sm text-[var(--text-tertiary)]">
            No sales match.
          </div>
        )}
      </div>
    </>
  );
}

/**
 * Row tint by timeline + outcome:
 *  past + done    → green
 *  past + not-done/cancelled → red (it didn't happen)
 *  today          → yellow highlight
 *  future         → neutral
 */
function rowTone(sale: SaleDTO, todayKey: string) {
  const dayKey = istDateKey(sale.startsAt);
  const done = sale.stage === "sale_done" || sale.stage === "payout_done";
  if (dayKey < todayKey) {
    return done
      ? { trBg: "rgba(34,197,94,0.08)", stickyBg: "#f0fdf4", accent: "#22c55e" }
      : { trBg: "rgba(239,68,68,0.07)", stickyBg: "#fef2f2", accent: "#ef4444" };
  }
  if (dayKey === todayKey) {
    return { trBg: "rgba(255,214,10,0.13)", stickyBg: "#fffbeb", accent: "var(--zoop-yellow)" };
  }
  return { trBg: "transparent", stickyBg: "var(--surface)", accent: "transparent" };
}

function Stat({ label, value, accent }: { label: string; value: React.ReactNode; accent?: string }) {
  return (
    <div className="flex min-w-[110px] flex-col rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
      style={accent ? { borderLeft: `3px solid ${accent}` } : undefined}>
      <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-tertiary)]">{label}</span>
      <span className="tnum text-lg font-semibold text-[var(--text-primary)]">{value}</span>
    </div>
  );
}
