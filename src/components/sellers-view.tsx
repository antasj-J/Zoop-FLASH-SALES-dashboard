"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, ArrowUpDown } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/misc";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSellers, useUsers } from "@/hooks/queries";
import { updateSeller } from "@/server/actions";
import { SELLER_STAGE_META } from "@/lib/domain";
import { formatDateIST } from "@/lib/time";
import { inr, num, cn } from "@/lib/utils";
import type { SellerDTO } from "@/lib/types";

type SortKey = "name" | "livesDone" | "totalGmv" | "avgGmvPerLive" | "totalOrders" | "lastLiveAt";

// Store-level view: every seller that exists in the calendar, with their totals.
export function SellersView({ initialSellers }: { initialSellers: SellerDTO[] }) {
  const qc = useQueryClient();
  const { data: sellers = [] } = useSellers(initialSellers);
  const { data: users = [] } = useUsers();
  const [q, setQ] = useState("");

  async function setOwner(sellerId: string, ownerUserId: string) {
    // Owner = POC for all of this seller's lives; future bookings auto-use it.
    qc.setQueryData<SellerDTO[]>(["sellers"], (old) =>
      (old ?? []).map((s) =>
        s.id === sellerId
          ? { ...s, ownerUserId, ownerName: users.find((u) => u.id === ownerUserId)?.name ?? s.ownerName }
          : s,
      ),
    );
    await updateSeller(sellerId, { ownerUserId });
    qc.invalidateQueries();
  }
  const [sort, setSort] = useState<SortKey>("totalGmv");
  const [desc, setDesc] = useState(true);

  const rows = useMemo(() => {
    let list = sellers;
    if (q.trim()) list = list.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()));
    const dir = desc ? -1 : 1;
    return [...list].sort((a, b) => {
      const av = a[sort], bv = b[sort];
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === "string" && typeof bv === "string") return av.localeCompare(bv) * dir;
      return ((av as number) - (bv as number)) * dir;
    });
  }, [sellers, q, sort, desc]);

  const totals = useMemo(() => ({
    sellers: rows.length,
    lives: rows.reduce((a, s) => a + s.livesDone, 0),
    gmv: rows.reduce((a, s) => a + s.totalGmv, 0),
    orders: rows.reduce((a, s) => a + s.totalOrders, 0),
  }), [rows]);

  function toggleSort(k: SortKey) {
    if (sort === k) setDesc((d) => !d);
    else { setSort(k); setDesc(true); }
  }

  return (
    <>
      <PageHeader
        title="Sellers"
        actions={
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-[var(--text-tertiary)] sm:inline tnum">
              {totals.sellers} sellers · {totals.lives} lives · {inr(totals.gmv)} GMV
            </span>
            <div className="relative w-56">
              <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-[var(--text-tertiary)]" strokeWidth={1.75} />
              <Input className="h-9 pl-8" placeholder="Search sellers…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          </div>
        }
      />
      <div className="min-h-0 flex-1 overflow-auto p-6">
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-2)] text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]">
                <Th onClick={() => toggleSort("name")}>Seller</Th>
                <th className="px-4 py-2.5 text-left">Stage</th>
                <th className="px-4 py-2.5 text-left">Owner</th>
                <Th num onClick={() => toggleSort("livesDone")}>Lives</Th>
                <Th num onClick={() => toggleSort("totalOrders")}>Orders</Th>
                <Th num onClick={() => toggleSort("totalGmv")}>Total GMV</Th>
                <Th num onClick={() => toggleSort("avgGmvPerLive")}>Avg GMV/live</Th>
                <Th num onClick={() => toggleSort("lastLiveAt")}>Last live</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const sm = SELLER_STAGE_META[s.stage];
                return (
                  <tr key={s.id} className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--surface-2)]/60">
                    <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">{s.name}</td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex h-[22px] items-center rounded-full px-2.5 text-xs font-medium"
                        style={{ background: `${sm.hex}1a`, color: sm.hex }}>
                        {sm.label}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <Select value={s.ownerUserId ?? ""} onValueChange={(v) => setOwner(s.id, v)}>
                        <SelectTrigger className="h-8 w-36 border-transparent bg-transparent hover:border-[var(--border-strong)] hover:bg-[var(--surface)]">
                          {s.ownerName ? (
                            <span className="flex items-center gap-1.5">
                              <Avatar name={s.ownerName} size={20} /> {s.ownerName}
                            </span>
                          ) : <SelectValue placeholder="Assign POC" />}
                        </SelectTrigger>
                        <SelectContent>
                          {users.map((u) => (
                            <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-4 py-2.5 text-right tnum">{s.livesDone}{s.cancelled > 0 && <span className="text-[var(--text-tertiary)]"> · {s.cancelled}✕</span>}</td>
                    <td className="px-4 py-2.5 text-right tnum">{num(s.totalOrders)}</td>
                    <td className="px-4 py-2.5 text-right tnum font-medium">{inr(s.totalGmv)}</td>
                    <td className="px-4 py-2.5 text-right tnum text-[var(--text-secondary)]">{inr(s.avgGmvPerLive)}</td>
                    <td className="px-4 py-2.5 text-right tnum text-[var(--text-secondary)]">
                      {s.lastLiveAt ? formatDateIST(s.lastLiveAt, "d MMM yy") : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-[var(--surface-2)] font-medium">
                <td className="px-4 py-2.5" colSpan={3}>Total · {totals.sellers} sellers</td>
                <td className="px-4 py-2.5 text-right tnum">{totals.lives}</td>
                <td className="px-4 py-2.5 text-right tnum">{num(totals.orders)}</td>
                <td className="px-4 py-2.5 text-right tnum">{inr(totals.gmv)}</td>
                <td /><td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </>
  );
}

function Th({ children, num, onClick }: { children: React.ReactNode; num?: boolean; onClick: () => void }) {
  return (
    <th className={cn("px-4 py-2.5", num ? "text-right" : "text-left")}>
      <button onClick={onClick} className={cn("inline-flex items-center gap-1 hover:text-[var(--text-primary)]", num && "ml-auto")}>
        {children}
        <ArrowUpDown className="size-3 opacity-50" />
      </button>
    </th>
  );
}
