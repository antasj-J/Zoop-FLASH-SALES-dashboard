"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Plus, MapPin } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/misc";
import { SellerDrawer } from "@/components/pipeline/seller-drawer";
import { SellerEditModal } from "@/components/sellers-view";
import { useSellers, useSales, useUsers } from "@/hooks/queries";
import { useSalesUI } from "@/components/sales-ui-provider";
import { updateSeller } from "@/server/actions";
import {
  PIPELINE_ACTIVE_STAGES,
  PIPELINE_TERMINAL_STAGES,
  SELLER_STAGE_META,
  type SellerStage,
} from "@/lib/domain";
import { formatDateIST } from "@/lib/time";
import { inr, cn } from "@/lib/utils";
import type { SellerDTO, SaleDTO, UserDTO } from "@/lib/types";

export function PipelineView({
  initialSellers,
  initialSales,
  initialUsers,
}: {
  initialSellers: SellerDTO[];
  initialSales: SaleDTO[];
  initialUsers: UserDTO[];
}) {
  const qc = useQueryClient();
  const { data: sellers = [] } = useSellers(initialSellers);
  const { data: sales = [] } = useSales(initialSales);
  const { data: users = [] } = useUsers(initialUsers);
  const { openCreate } = useSalesUI();
  const [tab, setTab] = useState<"board" | "recurring">("board");
  const [openSellerId, setOpenSellerId] = useState<string | null>(null);
  const [editing, setEditing] = useState<SellerDTO | "new" | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  const byStage = useMemo(() => {
    const m = new Map<SellerStage, SellerDTO[]>();
    [...PIPELINE_ACTIVE_STAGES, ...PIPELINE_TERMINAL_STAGES].forEach((s) => m.set(s, []));
    sellers.forEach((s) => m.get(s.stage)?.push(s));
    return m;
  }, [sellers]);

  const recurring = useMemo(
    () =>
      sellers
        .filter((s) => s.stage === "recurring")
        .sort((a, b) => (b.avgGmvPerLive ?? 0) - (a.avgGmvPerLive ?? 0)),
    [sellers],
  );

  async function moveTo(sellerId: string, stage: SellerStage) {
    setDragId(null);
    const seller = sellers.find((s) => s.id === sellerId);
    if (!seller || seller.stage === stage) return;
    qc.setQueryData<SellerDTO[]>(["sellers"], (old) =>
      (old ?? []).map((s) => (s.id === sellerId ? { ...s, stage } : s)),
    );
    await updateSeller(sellerId, { stage });
    qc.invalidateQueries({ queryKey: ["sellers"] });
  }

  function scheduleNext(seller: SellerDTO) {
    setOpenSellerId(null);
    openCreate({ sellerId: seller.id, stage: "date_locked" });
  }

  const openSeller = openSellerId ? sellers.find((s) => s.id === openSellerId) ?? null : null;

  return (
    <>
      <PageHeader
        title="Pipeline"
        center={
          <Tabs value={tab} onValueChange={(v) => setTab(v as "board" | "recurring")}>
            <TabsList>
              <TabsTrigger value="board">Board</TabsTrigger>
              <TabsTrigger value="recurring">Recurring sellers</TabsTrigger>
            </TabsList>
          </Tabs>
        }
        actions={
          <Button variant="primary" onClick={() => setEditing("new")}>
            <Plus className="size-4" strokeWidth={1.75} /> New entry
          </Button>
        }
      />

      {tab === "board" ? (
        <div className="min-h-0 flex-1 overflow-x-auto p-4">
          <div className="flex h-full gap-3">
            {[...PIPELINE_ACTIVE_STAGES, ...PIPELINE_TERMINAL_STAGES].map((stage) => {
              const list = byStage.get(stage) ?? [];
              const terminal = PIPELINE_TERMINAL_STAGES.includes(stage);
              return (
                <div
                  key={stage}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => dragId && moveTo(dragId, stage)}
                  className={cn(
                    "flex w-64 shrink-0 flex-col rounded-lg",
                    terminal ? "opacity-80" : "",
                  )}
                >
                  <div className="mb-2 flex items-center gap-2 px-1">
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: SELLER_STAGE_META[stage].hex }}
                    />
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {SELLER_STAGE_META[stage].label}
                    </span>
                    <span className="tnum text-xs text-[var(--text-tertiary)]">{list.length}</span>
                  </div>
                  <div className="flex-1 space-y-2 overflow-y-auto">
                    {list.map((s) => (
                      <SellerCard
                        key={s.id}
                        seller={s}
                        draggable={true}
                        onDragStart={() => setDragId(s.id)}
                        onClick={() => setEditing(s)}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto p-6">
          <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-2)] text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]">
                  <th className="px-4 py-2 text-left">Seller</th>
                  <th className="px-4 py-2 text-left">Owner</th>
                  <th className="px-4 py-2 text-right">Lives</th>
                  <th className="px-4 py-2 text-right">Avg GMV/live</th>
                  <th className="px-4 py-2 text-left">Cadence</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {recurring.map((s) => (
                  <tr
                    key={s.id}
                    className="cursor-pointer border-b border-[var(--border)] last:border-0 hover:bg-[var(--surface-2)]"
                    onClick={() => setOpenSellerId(s.id)}
                  >
                    <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">{s.name}</td>
                    <td className="px-4 py-2.5 text-[var(--text-secondary)]">{s.ownerName ?? "—"}</td>
                    <td className="px-4 py-2.5 text-right tnum">{s.livesDone}</td>
                    <td className="px-4 py-2.5 text-right tnum font-medium">{inr(s.avgGmvPerLive)}</td>
                    <td className="px-4 py-2.5 text-[var(--text-tertiary)]">{s.repeatCadence ?? "—"}</td>
                    <td className="px-4 py-2.5 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          scheduleNext(s);
                        }}
                      >
                        <CalendarPlus className="size-4" strokeWidth={1.75} /> Schedule next
                      </Button>
                    </td>
                  </tr>
                ))}
                {recurring.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--text-tertiary)]">
                      No recurring sellers yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <SellerDrawer
        seller={openSeller}
        sales={sales}
        canEdit={true}
        onClose={() => setOpenSellerId(null)}
        onScheduleNext={scheduleNext}
      />

      <SellerEditModal
        seller={editing}
        users={users}
        onClose={() => setEditing(null)}
        onSaved={() => qc.invalidateQueries()}
      />
    </>
  );
}

function SellerCard({
  seller,
  draggable,
  onDragStart,
  onClick,
}: {
  seller: SellerDTO;
  draggable: boolean;
  onDragStart: () => void;
  onClick: () => void;
}) {
  const overdue =
    seller.nextFollowupAt && new Date(seller.nextFollowupAt) < new Date();
  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onClick={onClick}
      className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 hover:bg-[var(--surface-2)]"
    >
      <div className="mb-1.5 flex items-start justify-between gap-2">
        <span className="text-sm font-medium text-[var(--text-primary)]">{seller.name}</span>
        {seller.ownerName && <Avatar name={seller.ownerName} size={20} />}
      </div>
      {seller.location && (
        <div className="mb-1.5 flex items-center gap-1 text-[11px] text-[var(--text-tertiary)]">
          <MapPin className="size-3" strokeWidth={1.75} /> {seller.location}
          {seller.visitBy && <span className="text-[var(--blue)]">· visit: {seller.visitBy}</span>}
        </div>
      )}
      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
        <span className="tnum">{seller.livesDone} lives</span>
        <span className="tnum">{inr(seller.avgGmvPerLive)}/live</span>
      </div>
      {seller.nextFollowupAt && (
        <div
          className={cn(
            "mt-1.5 text-xs tnum",
            overdue ? "text-[var(--danger)]" : "text-[var(--text-tertiary)]",
          )}
        >
          Follow up {formatDateIST(seller.nextFollowupAt, "d MMM")}
        </div>
      )}
    </div>
  );
}
