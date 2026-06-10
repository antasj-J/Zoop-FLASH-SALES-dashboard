"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar } from "@/components/ui/misc";
import { useSales, useUsers } from "@/hooks/queries";
import { inr, num, cn } from "@/lib/utils";
import type { SaleDTO, UserDTO } from "@/lib/types";

type Range = "week" | "month" | "all";

export function ScoreboardView({
  initialSales,
  initialUsers,
}: {
  initialSales: SaleDTO[];
  initialUsers: UserDTO[];
}) {
  const router = useRouter();
  const { data: sales = [] } = useSales(initialSales);
  const { data: users = [] } = useUsers(initialUsers);
  const [range, setRange] = useState<Range>("month");

  const rows = useMemo(() => {
    const now = Date.now();
    const start =
      range === "week" ? now - 7 * 864e5 : range === "month" ? now - 30 * 864e5 : 0;
    const inRange = sales.filter((s) => +new Date(s.startsAt) >= start || range === "all");

    return users
      .filter((u) => u.active)
      .map((u) => {
        const mine = inRange.filter((s) => s.pocUserId === u.id);
        const run = mine.filter((s) =>
          ["live_done", "post_sale_done", "payout_done"].includes(s.stage),
        );
        const upcoming = mine.filter(
          (s) => +new Date(s.startsAt) >= now && +new Date(s.startsAt) <= now + 7 * 864e5 && s.stage !== "cancelled",
        );
        const totalOrders = run.reduce((a, s) => a + (s.ordersCount ?? 0), 0);
        const totalGmv = run.reduce((a, s) => a + (s.netGmvInr ?? 0), 0);
        const gmvRun = run.filter((s) => s.netGmvInr != null);
        return {
          user: u,
          upcoming: upcoming.length,
          salesRun: run.length,
          cancelled: mine.filter((s) => s.stage === "cancelled").length,
          totalOrders,
          totalGmv,
          payoutsPending: mine.filter((s) => s.payoutStatus === "pending").length,
          avgGmv: gmvRun.length ? Math.round(totalGmv / gmvRun.length) : null,
        };
      })
      .sort((a, b) => b.totalGmv - a.totalGmv);
  }, [sales, users, range]);

  const cols: { key: string; label: string; num?: boolean }[] = [
    { key: "upcoming", label: "Upcoming 7d", num: true },
    { key: "salesRun", label: "Sales run", num: true },
    { key: "cancelled", label: "Cancelled", num: true },
    { key: "totalOrders", label: "Orders", num: true },
    { key: "totalGmv", label: "Net GMV", num: true },
    { key: "payoutsPending", label: "Payouts pending", num: true },
    { key: "avgGmv", label: "Avg GMV/sale", num: true },
  ];

  return (
    <>
      <PageHeader
        title="Scoreboard"
        center={
          <Tabs value={range} onValueChange={(v) => setRange(v as Range)}>
            <TabsList>
              <TabsTrigger value="week">Week</TabsTrigger>
              <TabsTrigger value="month">Month</TabsTrigger>
              <TabsTrigger value="all">All-time</TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />
      <div className="min-h-0 flex-1 overflow-auto p-6">
        <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-2)]">
                <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]">
                  Operator
                </th>
                {cols.map((c) => (
                  <th
                    key={c.key}
                    className="px-4 py-2 text-right text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]"
                  >
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.user.id}
                  onClick={() => router.push(`/tracker?poc=${r.user.id}`)}
                  className="cursor-pointer border-b border-[var(--border)] last:border-0 hover:bg-[var(--surface-2)]"
                >
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={r.user.name} size={28} />
                      <div>
                        <div className="font-medium text-[var(--text-primary)]">{r.user.name}</div>
                        <div className="text-xs text-[var(--text-tertiary)]">
                          Operator
                        </div>
                      </div>
                    </div>
                  </td>
                  <Cell v={r.upcoming} />
                  <Cell v={r.salesRun} />
                  <Cell v={r.cancelled} muted={r.cancelled === 0} />
                  <Cell v={num(r.totalOrders)} />
                  <Cell v={inr(r.totalGmv)} strong />
                  <Cell v={r.payoutsPending} warn={r.payoutsPending > 0} />
                  <Cell v={r.avgGmv != null ? inr(r.avgGmv) : "—"} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function Cell({
  v,
  strong,
  warn,
  muted,
}: {
  v: React.ReactNode;
  strong?: boolean;
  warn?: boolean;
  muted?: boolean;
}) {
  return (
    <td
      className={cn(
        "px-4 py-2.5 text-right tnum",
        strong ? "font-medium text-[var(--text-primary)]" : "text-[var(--text-secondary)]",
        warn && "text-[var(--warning)]",
        muted && "text-[var(--text-tertiary)]",
      )}
    >
      {v}
    </td>
  );
}
