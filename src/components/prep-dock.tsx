"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ClipboardList, ChevronDown, ExternalLink, Sparkles, Check, X, Undo2 } from "lucide-react";
import { useSales, useUsers } from "@/hooks/queries";
import { useCurrentUser } from "@/components/user-context";
import { useSalesUI } from "@/components/sales-ui-provider";
import { popPikachu } from "@/components/pikachu";
import { patchSale, saveLinkrunnerForSale, setSalePrepSkipped } from "@/server/actions";
import { formatDateIST, formatTimeRange, istDateKey } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { SaleDTO } from "@/lib/types";

const LINKS = {
  linkrunner: "https://dashboard.linkrunner.io/dashboard/campaigns?p_id=358&limit=100&search=sg",
  clevertap: "https://eu1.dashboard.clevertap.com/WZ8-995-477Z/campaigns",
  aisensy: "https://www.app.aisensy.com/projects/69d0ea17a4552919f5292e01/dashboard",
};

type ItemKey = "linkrunner" | "prepBannerDone" | "prepScheduledLiveDone" | "prepClevertapDone" | "prepWaBroadcastDone";

const ITEMS: { key: ItemKey; label: string; link?: string }[] = [
  { key: "linkrunner", label: "Linkrunner link", link: LINKS.linkrunner },
  { key: "prepBannerDone", label: "Banner" },
  { key: "prepScheduledLiveDone", label: "Scheduled live" },
  { key: "prepClevertapDone", label: "CleverTap", link: LINKS.clevertap },
  { key: "prepWaBroadcastDone", label: "WA broadcast", link: LINKS.aisensy },
];

function isDone(sale: SaleDTO, key: ItemKey): boolean {
  if (key === "linkrunner") return !!sale.linkrunnerUrl;
  return !!sale[key];
}
function isSkipped(sale: SaleDTO, key: ItemKey): boolean {
  return (sale.prepSkipped ?? []).includes(key);
}
// "resolved" = done OR intentionally skipped (no longer pending)
function isResolved(sale: SaleDTO, key: ItemKey): boolean {
  return isDone(sale, key) || isSkipped(sale, key);
}

export function PrepDock() {
  const qc = useQueryClient();
  const { data: sales = [] } = useSales();
  const { data: users = [] } = useUsers();
  const { currentUser } = useCurrentUser();
  const { openSale } = useSalesUI();

  const [min, setMin] = useState(false);
  useEffect(() => { setMin(localStorage.getItem("zoop_prepdock_min") === "1"); }, []);
  function toggleMin(v: boolean) { setMin(v); localStorage.setItem("zoop_prepdock_min", v ? "1" : "0"); }

  const myId = users.find((u) => u.name === currentUser)?.id ?? null;

  const tasks = useMemo(() => {
    if (!myId) return [];
    // Only lives scheduled for today or tomorrow (IST).
    const today = istDateKey(new Date());
    const tomorrow = istDateKey(new Date(Date.now() + 864e5));
    return sales
      .filter((s) => s.pocUserId === myId && s.stage !== "cancelled")
      .filter((s) => { const k = istDateKey(s.startsAt); return k === today || k === tomorrow; })
      .filter((s) => ITEMS.some((it) => !isResolved(s, it.key)))
      .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
  }, [sales, myId]);

  const pendingCount = useMemo(
    () => tasks.reduce((n, s) => n + ITEMS.filter((it) => !isResolved(s, it.key)).length, 0),
    [tasks],
  );

  if (!currentUser || currentUser === "Guest" || tasks.length === 0) return null;

  async function toggle(sale: SaleDTO, key: Exclude<ItemKey, "linkrunner">, value: boolean) {
    qc.setQueryData<SaleDTO[]>(["sales"], (old) =>
      (old ?? []).map((s) => (s.id === sale.id ? { ...s, [key]: value } : s)),
    );
    popPikachu();
    await patchSale(sale.id, { [key]: value } as Record<string, boolean>, currentUser ?? undefined);
    qc.invalidateQueries({ queryKey: ["sales"] });
  }

  async function toggleSkip(sale: SaleDTO, key: ItemKey) {
    const cur = sale.prepSkipped ?? [];
    const next = cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key];
    qc.setQueryData<SaleDTO[]>(["sales"], (old) =>
      (old ?? []).map((s) => (s.id === sale.id ? { ...s, prepSkipped: next } : s)),
    );
    popPikachu();
    await setSalePrepSkipped(sale.id, next);
    qc.invalidateQueries({ queryKey: ["sales"] });
  }

  // ── Minimized pill ──
  if (min) {
    return (
      <button
        onClick={() => toggleMin(false)}
        className="fixed bottom-5 right-5 z-[120] flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-[#7c2d12] shadow-[0_8px_24px_-6px_rgba(245,158,11,0.6)] transition-transform hover:scale-[1.03]"
        style={{ background: "linear-gradient(135deg, #fde047, #fb923c)" }}
      >
        <ClipboardList className="size-4" strokeWidth={2} />
        {pendingCount} prep {pendingCount === 1 ? "task" : "tasks"}
      </button>
    );
  }

  // ── Expanded dock ──
  return (
    <div className="fixed bottom-5 right-5 z-[120] flex max-h-[72vh] w-[370px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#fcd34d] bg-white shadow-[0_20px_50px_-15px_rgba(245,158,11,0.5)]">
      <div
        className="flex items-center justify-between px-4 py-3"
        style={{ background: "linear-gradient(135deg, #fde047, #fb923c)" }}
      >
        <div className="flex items-center gap-2 text-[#7c2d12]">
          <ClipboardList className="size-4" strokeWidth={2} />
          <span className="text-sm font-semibold">Your prep · {pendingCount} left</span>
        </div>
        <button onClick={() => toggleMin(true)} aria-label="Minimize" className="rounded-md p-1 text-[#7c2d12]/80 hover:bg-black/10">
          <ChevronDown className="size-4" strokeWidth={2} />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {tasks.map((sale) => {
          const pending = ITEMS.filter((it) => !isDone(sale, it.key)).length;
          return (
            <div key={sale.id} className="rounded-xl border border-[#fde68a] bg-[#fffdf5]">
              <button
                onClick={() => openSale(sale.id)}
                className="flex w-full items-center justify-between gap-2 px-3 pt-2.5 text-left"
              >
                <span className="truncate text-sm font-semibold text-[var(--text-primary)]">{sale.sellerName}</span>
                <span className="shrink-0 rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10px] font-medium text-[#92400e]">
                  {pending} left
                </span>
              </button>
              <div className="px-3 pb-1 text-[11px] text-[var(--text-tertiary)] tnum">
                {formatDateIST(sale.startsAt, "EEE d MMM")} · {formatTimeRange(sale.startsAt, sale.durationMin)}
              </div>
              <div className="space-y-0.5 p-1.5">
                {ITEMS.map((it) =>
                  it.key === "linkrunner" ? (
                    <LinkrunnerRow
                      key={it.key}
                      sale={sale}
                      skipped={isSkipped(sale, "linkrunner")}
                      onSkip={() => toggleSkip(sale, "linkrunner")}
                      onSaved={() => { popPikachu(); qc.invalidateQueries({ queryKey: ["sales"] }); }}
                    />
                  ) : (
                    <Row
                      key={it.key}
                      label={it.label}
                      done={isDone(sale, it.key)}
                      skipped={isSkipped(sale, it.key)}
                      onToggle={(v) => toggle(sale, it.key as Exclude<ItemKey, "linkrunner">, v)}
                      onSkip={() => toggleSkip(sale, it.key)}
                      doNow={it.key === "prepBannerDone" ? () => openSale(sale.id) : undefined}
                      doNowLink={it.link}
                    />
                  ),
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Row({ label, done, skipped, onToggle, onSkip, doNow, doNowLink }: {
  label: string; done: boolean; skipped: boolean; onToggle: (v: boolean) => void; onSkip: () => void;
  doNow?: () => void; doNowLink?: string;
}) {
  return (
    <div className="group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-[#fffbeb]">
      <button
        onClick={() => onToggle(!done)}
        disabled={skipped}
        aria-label={done ? "Mark not done" : "Mark done"}
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-md border transition-all",
          done ? "border-[#16a34a] bg-[#16a34a] text-white"
            : skipped ? "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-tertiary)]"
            : "border-[var(--border-strong)] bg-white hover:border-[#f59e0b]",
        )}
      >
        {done ? <Check className="size-3.5" strokeWidth={3} /> : skipped ? <X className="size-3.5" strokeWidth={3} /> : null}
      </button>
      <span className={cn("flex-1 text-sm", (done || skipped) ? "text-[var(--text-tertiary)] line-through" : "text-[var(--text-primary)]")}>
        {label}{skipped && <span className="ml-1 text-[10px] no-underline">skipped</span>}
      </span>
      {skipped ? (
        <button onClick={onSkip} aria-label="Un-skip" className="rounded-md p-1 text-[var(--text-tertiary)] hover:bg-white hover:text-[var(--text-primary)]">
          <Undo2 className="size-3.5" strokeWidth={1.75} />
        </button>
      ) : !done ? (
        <>
          {doNowLink ? (
            <a href={doNowLink} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-md bg-[#fb923c] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#f97316]">
              Do now <ExternalLink className="size-3" strokeWidth={2} />
            </a>
          ) : doNow ? (
            <button onClick={doNow} className="flex items-center gap-1 rounded-md bg-[#fb923c] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#f97316]">
              Do now <Sparkles className="size-3" strokeWidth={2} />
            </button>
          ) : null}
          <button onClick={onSkip} title="Skip this" aria-label="Skip" className="rounded-md p-1 text-[var(--text-tertiary)] hover:bg-white hover:text-[var(--danger)]">
            <X className="size-3.5" strokeWidth={2} />
          </button>
        </>
      ) : null}
    </div>
  );
}

function LinkrunnerRow({ sale, skipped, onSkip, onSaved }: { sale: SaleDTO; skipped: boolean; onSkip: () => void; onSaved: () => void }) {
  const done = !!sale.linkrunnerUrl;
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!url.trim()) return;
    setBusy(true);
    try { await saveLinkrunnerForSale(sale.id, sale.sellerId, url.trim()); onSaved(); setOpen(false); setUrl(""); }
    finally { setBusy(false); }
  }

  return (
    <div className="rounded-lg px-2 py-1.5 hover:bg-[#fffbeb]">
      <div className="flex items-center gap-2">
        <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-md border",
          done ? "border-[#16a34a] bg-[#16a34a] text-white"
            : skipped ? "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-tertiary)]"
            : "border-[var(--border-strong)] bg-white")}>
          {done ? <Check className="size-3.5" strokeWidth={3} /> : skipped ? <X className="size-3.5" strokeWidth={3} /> : null}
        </span>
        <span className={cn("flex-1 text-sm", (done || skipped) ? "text-[var(--text-tertiary)] line-through" : "text-[var(--text-primary)]")}>
          Linkrunner link{skipped && <span className="ml-1 text-[10px] no-underline">skipped</span>}
        </span>
        {skipped ? (
          <button onClick={onSkip} aria-label="Un-skip" className="rounded-md p-1 text-[var(--text-tertiary)] hover:bg-white hover:text-[var(--text-primary)]">
            <Undo2 className="size-3.5" strokeWidth={1.75} />
          </button>
        ) : !done ? (
          <>
            <a href={LINKS.linkrunner} target="_blank" rel="noreferrer"
              className="flex items-center gap-1 rounded-md bg-[#fb923c] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#f97316]">
              Do now <ExternalLink className="size-3" strokeWidth={2} />
            </a>
            <button onClick={() => setOpen((v) => !v)} className="rounded-md border border-[var(--border-strong)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-white">
              Paste
            </button>
            <button onClick={onSkip} title="Skip this" aria-label="Skip" className="rounded-md p-1 text-[var(--text-tertiary)] hover:bg-white hover:text-[var(--danger)]">
              <X className="size-3.5" strokeWidth={2} />
            </button>
          </>
        ) : null}
      </div>
      {open && !done && (
        <div className="mt-1.5 flex items-center gap-1.5 pl-7">
          <input
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && save()}
            placeholder="paste seller's Linkrunner link"
            className="h-7 flex-1 rounded-md border border-[var(--border-strong)] px-2 text-xs outline-none focus:border-[#f59e0b]"
          />
          <button onClick={save} disabled={busy} className="rounded-md bg-[#16a34a] px-2 py-1 text-[11px] font-semibold text-white disabled:opacity-50">
            Save
          </button>
        </div>
      )}
      {done && <div className="mt-0.5 pl-7 text-[10px] text-[var(--text-tertiary)]">Saved for {sale.sellerName} — auto-added to future lives.</div>}
    </div>
  );
}
