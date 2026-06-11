"use client";

import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { addDays, addMonths, format, startOfWeek } from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  PanelRightClose,
  PanelRightOpen,
  CalendarDays,
} from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WeekGrid } from "./week-grid";
import { MonthGrid } from "./month-grid";
import { FilterBar } from "./filter-bar";
import { RightRail } from "./right-rail";
import { useCalendarParams } from "./use-calendar-params";
import { useSales, useUsers, useSellers } from "@/hooks/queries";
import { useSalesUI } from "@/components/sales-ui-provider";
import { moveSale } from "@/server/actions";
import { endsAt } from "@/lib/time";
import type { SaleDTO, UserDTO } from "@/lib/types";

export function CalendarView({
  initialSales,
  initialUsers,
}: {
  initialSales: SaleDTO[];
  initialUsers: UserDTO[];
}) {
  const qc = useQueryClient();
  const { params, setParams } = useCalendarParams();
  const { data: sales = [] } = useSales(initialSales);
  const { data: users = [] } = useUsers(initialUsers);
  const { data: sellers = [] } = useSellers();
  const { openCreate, openCreateAt, openSale, currentUserId } = useSalesUI();
  const [railOpen, setRailOpen] = useState(true);

  const todayKey = format(new Date(), "yyyy-MM-dd");
  const anchorDate = useMemo(() => new Date(params.anchor + "T00:00:00"), [params.anchor]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(anchorDate, { weekStartsOn: 0 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [anchorDate]);

  const filtered = useMemo(() => {
    return sales.filter((s) => {
      if (params.mine && s.pocUserId !== currentUserId) return false;
      if (params.poc.length && !params.poc.includes(s.pocUserId)) return false;
      if (params.seller && s.sellerId !== params.seller) return false;
      if (params.stage.length) {
        if (!params.stage.includes(s.stage)) return false;
      } else {
        // default: hide cancelled + payout_done (spec §6)
        if (s.stage === "cancelled" || s.stage === "payout_done") return false;
      }
      return true;
    });
  }, [sales, params, currentUserId]);

  function shift(dir: -1 | 1) {
    const next =
      params.view === "week" ? addDays(anchorDate, dir * 7) : addMonths(anchorDate, dir);
    setParams({ anchor: format(next, "yyyy-MM-dd") });
  }

  async function handleMove(id: string, startsAtISO: string, durationMin: number) {
    // optimistic
    qc.setQueryData<SaleDTO[]>(["sales"], (old) =>
      (old ?? []).map((s) =>
        s.id === id
          ? {
              ...s,
              startsAt: startsAtISO,
              durationMin,
              endsAt: endsAt(startsAtISO, durationMin).toISOString(),
            }
          : s,
      ),
    );
    try {
      await moveSale(id, startsAtISO, durationMin);
    } finally {
      qc.invalidateQueries({ queryKey: ["sales"] });
    }
  }

  const rangeLabel =
    params.view === "week"
      ? `${format(weekDays[0], "d MMM")} – ${format(weekDays[6], "d MMM yyyy")}`
      : format(anchorDate, "MMMM yyyy");

  return (
    <>
      <PageHeader
        title={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" aria-label="Previous" onClick={() => shift(-1)}>
                <ChevronLeft className="size-4" strokeWidth={1.75} />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setParams({ anchor: todayKey })}
              >
                Today
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label="Next" onClick={() => shift(1)}>
                <ChevronRight className="size-4" strokeWidth={1.75} />
              </Button>
            </div>
            <span className="text-base font-medium text-[var(--text-primary)]">{rangeLabel}</span>
            <Tabs
              value={params.view}
              onValueChange={(v) => setParams({ view: v as "week" | "month" })}
            >
              <TabsList>
                <TabsTrigger value="week">Week</TabsTrigger>
                <TabsTrigger value="month">Month</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        }
        center={<FilterBar params={params} setParams={setParams} users={users} sellers={sellers} />}
        actions={
          <>
            <Button
              variant="ghost"
              size="icon"
              aria-label={railOpen ? "Hide panel" : "Show panel"}
              onClick={() => setRailOpen((v) => !v)}
            >
              {railOpen ? (
                <PanelRightClose className="size-4" strokeWidth={1.75} />
              ) : (
                <PanelRightOpen className="size-4" strokeWidth={1.75} />
              )}
            </Button>
            <Button variant="primary" onClick={() => openCreate()}>
              <Plus className="size-4" strokeWidth={1.75} /> Schedule a flash sale
            </Button>
          </>
        }
      />

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState onCreate={() => openCreate()} />
          ) : params.view === "week" ? (
            <WeekGrid
              days={weekDays}
              sales={filtered}
              todayKey={todayKey}
              onOpenSale={openSale}
              onCreateAt={openCreateAt}
              onMove={handleMove}
            />
          ) : (
            <MonthGrid
              anchor={anchorDate}
              sales={filtered}
              todayKey={todayKey}
              onOpenSale={openSale}
              onCreateAt={openCreateAt}
            />
          )}
        </div>
        {railOpen && (
          <RightRail
            sales={sales}
            todayKey={todayKey}
            onCreate={() => openCreate()}
            onOpenSale={openSale}
          />
        )}
      </div>
    </>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="flex max-w-[320px] flex-col items-center text-center">
        <CalendarDays className="mb-3 size-6 text-[var(--text-tertiary)]" strokeWidth={1.75} />
        <p className="mb-4 text-sm text-[var(--text-secondary)]">
          No flash sales match this view.
        </p>
        <Button variant="secondary" onClick={onCreate}>
          <Plus className="size-4" strokeWidth={1.75} /> Schedule a flash sale
        </Button>
      </div>
    </div>
  );
}
