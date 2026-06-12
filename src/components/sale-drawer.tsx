"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, CopyPlus, Ban, ExternalLink, AlertTriangle, Link2, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StageBadge, PayoutBadge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar } from "@/components/ui/misc";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { PosterSection } from "@/components/poster-section";
import { popPikachu } from "@/components/pikachu";
import { useSaleActivity } from "@/hooks/queries";
import { patchSale, cancelSale, updateMetric, saveLinkrunnerForSale } from "@/server/actions";
import { EDITABLE_COLUMNS, GROUP_META, type MetricGroup } from "@/lib/metrics";
import { fsLabel, SALE_STAGES, STAGE_META, PAYOUT_STATUSES, PAYOUT_META } from "@/lib/domain";
import { formatDateIST, formatTimeRange } from "@/lib/time";
import { inr, num, cn } from "@/lib/utils";
import type { SaleDTO, UserDTO } from "@/lib/types";

export function SaleDrawer({
  sale,
  users,
  onClose,
  onEdit,
  onDuplicate,
  currentUserName,
}: {
  sale: SaleDTO | null;
  users: UserDTO[];
  onClose: () => void;
  onEdit: (sale: SaleDTO) => void;
  onDuplicate: (sale: SaleDTO) => void;
  currentUserName?: string;
}) {
  const qc = useQueryClient();
  const { data: activity } = useSaleActivity(sale?.id ?? null);
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const [showCommercials, setShowCommercials] = useState(false);
  const [showPrep, setShowPrep] = useState(false);

  if (!sale) return null;
  const isPast = new Date(sale.startsAt).getTime() < Date.now();
  const prepDone = [sale.prepBannerDone, sale.prepScheduledLiveDone, sale.prepClevertapDone, sale.prepWaBroadcastDone].filter(Boolean).length;

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try { await fn(); popPikachu(); await qc.invalidateQueries(); }
    finally { setBusy(false); }
  }

  const prepItems: { key: keyof SaleDTO; label: string }[] = [
    { key: "prepBannerDone",         label: "Banner"         },
    { key: "prepScheduledLiveDone",  label: "Scheduled live" },
    { key: "prepClevertapDone",      label: "CleverTap"      },
    { key: "prepWaBroadcastDone",    label: "WA broadcast"   },
  ];

  return (
    <Sheet open={!!sale} onOpenChange={(o) => !o && onClose()}>
      <SheetContent width={560} className="flex flex-col">
        <SheetTitle className="sr-only">{fsLabel(sale.fsNumber)} details</SheetTitle>

        {/* Header */}
        <div
          className="border-b border-[var(--border)] px-5 pb-4 pt-5"
          style={{ background: "linear-gradient(135deg, rgba(255,214,10,0.10), rgba(59,130,246,0.06) 60%, transparent)" }}
        >
          <div className="mb-1 flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
            <span className="tnum font-medium">{sale.displayNo != null ? fsLabel(sale.displayNo) : "Cancelled"}</span>
            {sale.hasClash && (
              <span className="inline-flex items-center gap-1 text-[var(--danger)]">
                <AlertTriangle className="size-3.5" strokeWidth={1.75} /> clash
              </span>
            )}
          </div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]"
            style={sale.stage === "cancelled" ? { textDecoration: "line-through", opacity: 0.6 } : undefined}>
            {sale.sellerName}
          </h2>
          <div className="mt-2"><StageBadge stage={sale.stage} /></div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] px-5 py-3">
          <Button variant="secondary" size="sm" onClick={() => onEdit(sale)}>
            <Pencil className="size-4" strokeWidth={1.75} /> Edit
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onDuplicate(sale)}>
            <CopyPlus className="size-4" strokeWidth={1.75} /> Duplicate +7d
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/tracker?fs=${sale.fsNumber}`}>
              <ExternalLink className="size-4" strokeWidth={1.75} /> Tracker
            </Link>
          </Button>
          {sale.stage !== "cancelled" && (
            <Button
              variant={confirmCancel ? "destructive-solid" : "destructive"}
              size="sm"
              disabled={busy}
              onClick={() => confirmCancel
                ? run(() => cancelSale(sale.id, currentUserName)).then(() => setConfirmCancel(false))
                : setConfirmCancel(true)
              }
            >
              <Ban className="size-4" strokeWidth={1.75} />
              {confirmCancel ? "Confirm cancel" : "Cancel sale"}
            </Button>
          )}
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Schedule */}
          <Section title="Schedule">
            <Row label="When">{formatDateIST(sale.startsAt, "EEE, d MMM yyyy")}</Row>
            <Row label="Time">
              <span className="tnum">{formatTimeRange(sale.startsAt, sale.durationMin)}</span>
              <span className="ml-1 text-[var(--text-tertiary)]">· {sale.durationMin} min</span>
            </Row>
          </Section>

          {/* POC */}
          <Section title="Ownership">
            <Row label="POC">
              <Select
                value={sale.pocUserId}
                onValueChange={(v) => run(() => patchSale(sale.id, { pocUserId: v }, currentUserName))}
              >
                <SelectTrigger className="h-8 w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Row>
          </Section>

          {/* Stage */}
          <Section title="Stage">
            <Select
              value={sale.stage}
              onValueChange={(v) => run(() => patchSale(sale.id, { stage: v as SaleDTO["stage"] }, currentUserName))}
            >
              <SelectTrigger className="h-8 w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SALE_STAGES.map((s) => (
                  <SelectItem key={s} value={s}>{STAGE_META[s].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Section>

          {/* Outcome — shown first for past sales since it's what matters */}
          {isPast && (
            <Section title="Outcome">
              <OutcomeEditor sale={sale} onSaved={() => { popPikachu(); qc.invalidateQueries(); }} currentUserName={currentUserName} />
            </Section>
          )}

          {/* Commercials — collapsed */}
          <Collapsible
            label="Commercials"
            summary={sale.customerDiscountPct != null ? `${sale.customerDiscountPct}% / ${sale.sellerBornePct ?? 0}%` : "Add discount terms"}
            open={showCommercials}
            onToggle={() => setShowCommercials((v) => !v)}
          >
            <CommercialsEditor sale={sale} onSaved={() => { popPikachu(); qc.invalidateQueries(); }} />
          </Collapsible>

          {/* Prep — collapsed */}
          <Collapsible
            label="Prep checklist"
            summary={`${prepDone}/4 done`}
            open={showPrep}
            onToggle={() => setShowPrep((v) => !v)}
          >
            <div className="grid grid-cols-2 gap-2">
              {prepItems.map((p) => (
                <label
                  key={p.key as string}
                  className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] px-3 text-sm hover:bg-[var(--surface-2)] transition-colors"
                >
                  <Checkbox
                    checked={!!sale[p.key]}
                    disabled={busy}
                    onCheckedChange={(v) => run(() => patchSale(sale.id, { [p.key]: !!v } as Record<string, boolean>, currentUserName))}
                  />
                  {p.label}
                </label>
              ))}
            </div>
          </Collapsible>

          {/* Streams & links — colorful, always-visible, editable */}
          <StreamLinks sale={sale} onSaved={() => { popPikachu(); qc.invalidateQueries(); }} currentUserName={currentUserName} />

          {/* Live Loot posters — auto-generated for comms */}
          <PosterSection sale={sale} />

          {/* Notes */}
          <Section title="Notes">
            <p className="whitespace-pre-wrap text-sm text-[var(--text-secondary)]">
              {sale.notes || <span className="text-[var(--text-tertiary)]">No notes.</span>}
            </p>
          </Section>

          {/* Activity */}
          {activity && activity.length > 0 && (
            <Section title="Activity">
              <ul className="space-y-2">
                {activity.map((a) => (
                  <li key={a.id} className="flex items-start gap-2 text-xs">
                    <Avatar name={a.actorName ?? "?"} size={18} />
                    <div className="text-[var(--text-secondary)]">
                      <span className="font-medium text-[var(--text-primary)]">{a.actorName ?? "Someone"}</span>{" "}
                      {a.action.replace(/_/g, " ")}
                      {a.detail ? ` · ${a.detail}` : ""}
                      <span className="ml-1 text-[var(--text-tertiary)]">· {formatDateIST(a.createdAt, "d MMM, h:mm a")}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Collapsible({ label, summary, open, onToggle, children }: {
  label: string; summary?: string; open: boolean; onToggle: () => void; children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-[var(--border)]">
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between px-3 py-2.5">
        <span className="text-sm font-medium text-[var(--text-primary)]">{label}</span>
        <span className="flex items-center gap-2">
          {!open && summary && <span className="text-xs text-[var(--text-tertiary)]">{summary}</span>}
          <ChevronRight className={cn("size-4 text-[var(--text-tertiary)] transition-transform", open && "rotate-90")} strokeWidth={1.75} />
        </span>
      </button>
      {open && <div className="border-t border-[var(--border)] p-3">{children}</div>}
    </div>
  );
}

function StreamLinks({ sale, onSaved, currentUserName }: {
  sale: SaleDTO; onSaved: () => void; currentUserName?: string;
}) {
  const [streams, setStreams] = useState((sale.streamIds ?? []).join(", "));
  const [url, setUrl] = useState(sale.linkrunnerUrl ?? "");
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await patchSale(sale.id, {
        streamIds: streams.trim() ? streams.split(/[,\s]+/).map((x) => x.trim()).filter(Boolean) : null,
      }, currentUserName);
      // Linkrunner propagates to the seller + all their future lives.
      await saveLinkrunnerForSale(sale.id, sale.sellerId, url);
      onSaved();
    } finally { setBusy(false); }
  }

  return (
    <section
      className="rounded-xl border border-[var(--blue)]/30 p-3"
      style={{ background: "linear-gradient(135deg, #3b82f60d, #6366f10d)" }}
    >
      <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--blue)" }}>
        <Link2 className="size-3.5" strokeWidth={2} /> Streams &amp; links
      </h3>
      <div className="space-y-2">
        <div className="space-y-1">
          <span className="text-[11px] text-[var(--text-tertiary)]">Stream IDs (comma-separated)</span>
          <Input className="h-8 bg-[var(--surface)]" value={streams} onChange={(e) => setStreams(e.target.value)} placeholder="43213, 43245" />
        </div>
        <div className="space-y-1">
          <span className="text-[11px] text-[var(--text-tertiary)]">Linkrunner URL</span>
          <Input className="h-8 bg-[var(--surface)]" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://linkrunner.io/…" />
        </div>
        <div className="flex items-center justify-between">
          {sale.linkrunnerUrl
            ? <a href={sale.linkrunnerUrl} target="_blank" rel="noreferrer" className="truncate text-xs text-[var(--blue)] hover:underline">Open current link ↗</a>
            : <span />}
          <Button size="sm" variant="secondary" disabled={busy} onClick={save}>Save links</Button>
        </div>
      </div>
    </section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
        <span className="h-3 w-0.5 rounded-full" style={{ background: "var(--zoop-yellow)" }} />
        {title}
      </h3>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-[var(--text-secondary)]">{label}</span>
      <span className="text-right text-[var(--text-primary)]">{children}</span>
    </div>
  );
}

function CommercialsEditor({ sale, onSaved }: { sale: SaleDTO; onSaved: () => void }) {
  const [cust, setCust] = useState(sale.customerDiscountPct?.toString() ?? "");
  const [seller, setSeller] = useState(sale.sellerBornePct?.toString() ?? "");
  const [cap, setCap] = useState(sale.capInr?.toString() ?? "");
  const [payout, setPayout] = useState(sale.payoutStatus);
  const [busy, setBusy] = useState(false);
  const sellerPct = seller ? +seller : 0;
  const custPct = cust ? +cust : 0;
  const zoopPct = Math.max(0, custPct - sellerPct);

  async function save() {
    setBusy(true);
    try {
      await patchSale(sale.id, {
        customerDiscountPct: cust ? cust : null,
        sellerBornePct: seller ? seller : null,
        capInr: cap ? +cap : null,
        payoutStatus: payout,
      });
      onSaved();
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <LabeledMini label="Customer discount %">
          <Input className="h-8" inputMode="decimal" value={cust} onChange={(e) => setCust(e.target.value)} placeholder="20" />
        </LabeledMini>
        <LabeledMini label="Cap — up to ₹">
          <Input className="h-8" inputMode="numeric" value={cap} onChange={(e) => setCap(e.target.value)} placeholder="200" />
        </LabeledMini>
      </div>
      <LabeledMini label="Seller bears % (optional — Zoop bears the rest)">
        <Input className="h-8" inputMode="decimal" value={seller} onChange={(e) => setSeller(e.target.value)} placeholder="0" />
      </LabeledMini>

      {custPct > 0 && (
        <p className="rounded-md bg-[var(--surface-2)] px-2.5 py-2 text-xs text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-primary)]">{custPct}% off</span>
          {cap ? <> up to <span className="font-medium text-[var(--text-primary)]">₹{(+cap).toLocaleString("en-IN")}</span></> : null}.
          {" "}Zoop bears <span className="font-medium" style={{ color: "var(--blue)" }}>{zoopPct}%</span>
          {sellerPct > 0 ? <>, seller bears <span className="font-medium">{sellerPct}%</span></> : <> (seller bears nothing)</>}.
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        <LabeledMini label="Payout">
          <Select value={payout} onValueChange={(v) => setPayout(v as SaleDTO["payoutStatus"])}>
            <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              {PAYOUT_STATUSES.map((p) => (<SelectItem key={p} value={p}>{PAYOUT_META[p].label}</SelectItem>))}
            </SelectContent>
          </Select>
        </LabeledMini>
        <Button size="sm" variant="primary" disabled={busy} onClick={save}>Save</Button>
      </div>
    </div>
  );
}

/** Full performance entry, grouped like the Dashboard sheet. Saves each field
 *  via updateMetric so it lands in the Performance table. */
function OutcomeEditor({ sale, onSaved }: { sale: SaleDTO; onSaved: () => void; currentUserName?: string }) {
  const [draft, setDraft] = useState<Record<string, string>>(() => {
    const d: Record<string, string> = {};
    EDITABLE_COLUMNS.forEach((c) => {
      const v = c.key === "ordersCount" ? sale.ordersCount
        : c.key === "netGmvInr" ? sale.netGmvInr
        : (sale.metrics as unknown as Record<string, number | null>)[c.key];
      d[c.key] = v == null ? "" : String(v);
    });
    return d;
  });
  const [busy, setBusy] = useState(false);

  const groups: { g: MetricGroup; cols: typeof EDITABLE_COLUMNS }[] = (["acq","eng","ord","fin"] as MetricGroup[])
    .map((g) => ({ g, cols: EDITABLE_COLUMNS.filter((c) => c.group === g) }));

  async function saveAll() {
    setBusy(true);
    try {
      for (const c of EDITABLE_COLUMNS) {
        const raw = draft[c.key]?.trim();
        const value = !raw ? null : Math.round(Number(raw.replace(/[₹,]/g, "")));
        if (value !== null && Number.isNaN(value)) continue;
        await updateMetric(sale.id, c.key, value);
      }
      onSaved();
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-3">
      {groups.map(({ g, cols }) => (
        <div key={g}>
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide" style={{ color: GROUP_META[g].hex }}>
            {GROUP_META[g].label}
          </div>
          <div className="grid grid-cols-2 gap-2 rounded-lg p-2" style={{ background: GROUP_META[g].bg }}>
            {cols.map((c) => (
              <LabeledMini key={c.key} label={c.money ? `${c.label} ₹` : c.label}>
                <Input
                  className="h-8 bg-[var(--surface)]"
                  inputMode="numeric"
                  value={draft[c.key]}
                  onChange={(e) => setDraft((d) => ({ ...d, [c.key]: e.target.value }))}
                />
              </LabeledMini>
            ))}
          </div>
        </div>
      ))}
      <Button size="sm" variant="primary" disabled={busy} onClick={saveAll}>
        {busy ? "Saving…" : "Save performance"}
      </Button>
      <p className="text-[11px] text-[var(--text-tertiary)]">Reflects live in the Performance sheet. %, conv, ROAS &amp; CAC are auto-computed.</p>
    </div>
  );
}

function LabeledMini({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <span className="text-[11px] text-[var(--text-tertiary)]">{label}</span>
      {children}
    </div>
  );
}
