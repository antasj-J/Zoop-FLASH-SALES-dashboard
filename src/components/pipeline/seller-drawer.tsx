"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, MapPin, Phone, Repeat } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StageBadge } from "@/components/ui/badge";
import { Avatar, Separator } from "@/components/ui/misc";
import { Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateSeller } from "@/server/actions";
import { SELLER_STAGES, SELLER_STAGE_META, STAGE_META } from "@/lib/domain";
import { formatDateIST } from "@/lib/time";
import { inr, num } from "@/lib/utils";
import type { SellerDTO, SaleDTO } from "@/lib/types";

export function SellerDrawer({
  seller,
  sales,
  canEdit,
  onClose,
  onScheduleNext,
}: {
  seller: SellerDTO | null;
  sales: SaleDTO[];
  canEdit: boolean;
  onClose: () => void;
  onScheduleNext: (seller: SellerDTO) => void;
}) {
  const qc = useQueryClient();
  const [notes, setNotes] = useState(seller?.notes ?? "");
  const [busy, setBusy] = useState(false);

  if (!seller) return null;
  const history = sales
    .filter((s) => s.sellerId === seller.id)
    .sort((a, b) => +new Date(b.startsAt) - +new Date(a.startsAt));

  async function save(patch: Partial<SellerDTO>) {
    setBusy(true);
    try {
      await updateSeller(seller!.id, patch as never);
      qc.invalidateQueries();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={!!seller} onOpenChange={(o) => !o && onClose()}>
      <SheetContent width={480} className="flex flex-col">
        <SheetTitle className="sr-only">{seller.name}</SheetTitle>
        <div className="border-b border-[var(--border)] px-5 pb-4 pt-5">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">{seller.name}</h2>
          <div className="mt-2 flex items-center gap-2">
            <span
              className="inline-flex h-[22px] items-center rounded-[6px] px-2 text-xs font-medium"
              style={{
                backgroundColor: `${SELLER_STAGE_META[seller.stage].hex}26`,
                color: SELLER_STAGE_META[seller.stage].hex,
              }}
            >
              {SELLER_STAGE_META[seller.stage].label}
            </span>
            {seller.ownerName && (
              <span className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Avatar name={seller.ownerName} size={18} /> {seller.ownerName}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 border-b border-[var(--border)] px-5 py-3">
          <Button variant="primary" size="sm" onClick={() => onScheduleNext(seller)}>
            <CalendarPlus className="size-4" strokeWidth={1.75} /> Schedule next live
          </Button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <section className="grid grid-cols-2 gap-3 text-sm">
            <Stat label="Lives done" value={num(seller.livesDone)} />
            <Stat
              label="Last live"
              value={seller.lastLiveAt ? formatDateIST(seller.lastLiveAt, "d MMM yyyy") : "—"}
            />
            <Stat label="Avg GMV/live" value={inr(seller.avgGmvPerLive)} />
            <Stat label="Avg price" value={inr(seller.avgPriceInr)} />
          </section>

          <Separator />

          <section className="space-y-2 text-sm text-[var(--text-secondary)]">
            {seller.location && (
              <div className="flex items-center gap-2">
                <MapPin className="size-4 text-[var(--text-tertiary)]" strokeWidth={1.75} />
                {seller.location}
              </div>
            )}
            {seller.contactHandle && (
              <div className="flex items-center gap-2">
                <Phone className="size-4 text-[var(--text-tertiary)]" strokeWidth={1.75} />
                {seller.contactHandle}
              </div>
            )}
            {seller.repeatCadence && (
              <div className="flex items-center gap-2">
                <Repeat className="size-4 text-[var(--text-tertiary)]" strokeWidth={1.75} />
                {seller.repeatCadence}
              </div>
            )}
          </section>

          {canEdit && (
            <section>
              <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--text-tertiary)]">
                Stage
              </h3>
              <Select value={seller.stage} onValueChange={(v) => save({ stage: v as SellerDTO["stage"] })}>
                <SelectTrigger className="h-8 w-52" disabled={busy}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SELLER_STAGES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {SELLER_STAGE_META[s].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </section>
          )}

          <section>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--text-tertiary)]">
              Notes
            </h3>
            {canEdit ? (
              <div className="space-y-2">
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => save({ notes })}>
                  Save notes
                </Button>
              </div>
            ) : (
              <p className="whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
                {seller.notes || "No notes."}
              </p>
            )}
          </section>

          <section>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--text-tertiary)]">
              Flash sale history
            </h3>
            {history.length === 0 ? (
              <p className="text-sm text-[var(--text-tertiary)]">No flash sales yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {history.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between rounded-md border border-[var(--border)] px-3 py-2 text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="size-1.5 rounded-full"
                        style={{ backgroundColor: STAGE_META[s.stage].hex }}
                      />
                      <span className="tnum text-[var(--text-secondary)]">
                        {formatDateIST(s.startsAt, "d MMM")}
                      </span>
                    </span>
                    <span className="tnum text-[var(--text-primary)]">{inr(s.netGmvInr)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md border border-[var(--border)] p-3">
      <div className="text-xs text-[var(--text-tertiary)]">{label}</div>
      <div className="mt-0.5 text-base font-medium text-[var(--text-primary)] tnum">{value}</div>
    </div>
  );
}
