"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ChevronRight, AlertTriangle, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SellerPicker } from "@/components/seller-picker";
import { createSale, updateSale } from "@/server/actions";
import { findClashes } from "@/lib/clash";
import { istToUtc, formatTimeRange } from "@/lib/time";
import { fsLabel, SALE_STAGES, STAGE_META, PAYOUT_STATUSES, PAYOUT_META } from "@/lib/domain";
import { cn } from "@/lib/utils";
import type { SaleDTO, SellerDTO, UserDTO } from "@/lib/types";

export interface SalePrefill {
  saleId?: string;
  sellerId?: string | null;
  pocUserId?: string;
  dateISO?: string;
  timeHHmm?: string;
  durationMin?: number;
  stage?: (typeof SALE_STAGES)[number];
  customerDiscountPct?: number | null;
  sellerBornePct?: number | null;
  capInr?: number | null;
  notes?: string | null;
}

interface FormValues {
  sellerId: string;
  pocUserId: string;
  dateISO: string;
  timeHHmm: string;
  durationMin: number;
  stage: (typeof SALE_STAGES)[number];
  customerDiscountPct: string;
  sellerBornePct: string;
  capInr: string;
  payoutStatus: (typeof PAYOUT_STATUSES)[number];
  prepBannerDone: boolean;
  prepScheduledLiveDone: boolean;
  prepClevertapDone: boolean;
  prepWaBroadcastDone: boolean;
  linkrunnerUrl: string;
  notes: string;
}

const DURATIONS = [30, 45, 60, 90, 120, 150, 180];

export function SaleModal({
  open,
  onOpenChange,
  mode,
  prefill,
  sellers,
  users,
  allSales,
  currentUserId,
  onCreateSeller,
  onChangeSellerPoc,
  onSaved,
  onDuplicate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  mode: "create" | "edit";
  prefill: SalePrefill;
  sellers: SellerDTO[];
  users: UserDTO[];
  allSales: SaleDTO[];
  currentUserId: string;
  currentUserName?: string;
  onCreateSeller: (name: string, ownerUserId: string) => Promise<string>;
  onChangeSellerPoc: (sellerId: string) => void;
  onSaved?: () => void;
  onDuplicate?: (base: SalePrefill) => void;
}) {
  const [showCommercials, setShowCommercials] = useState(false);
  const [showPrep, setShowPrep] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const duplicateRef = useRef(false);
  // Inline "new seller" needs a POC the first time (set once at seller level).
  const [newSellerName, setNewSellerName] = useState<string | null>(null);
  const [newSellerPoc, setNewSellerPoc] = useState("");
  const [creatingSeller, setCreatingSeller] = useState(false);

  const operators = users.filter((u) => u.active);

  const { register, handleSubmit, watch, setValue, reset } = useForm<FormValues>({
    defaultValues: blankValues(currentUserId),
  });

  // Last discount for the chosen seller (default helper, spec §7).
  const lastForSeller = (sellerId: string) =>
    allSales
      .filter((s) => s.sellerId === sellerId && s.customerDiscountPct != null)
      .sort((a, b) => +new Date(b.startsAt) - +new Date(a.startsAt))[0];

  useEffect(() => {
    if (!open) return;
    setNewSellerName(null);
    const last = prefill.sellerId ? lastForSeller(prefill.sellerId) : undefined;
    const sellerOwner = prefill.sellerId
      ? sellers.find((s) => s.id === prefill.sellerId)?.ownerUserId ?? undefined
      : undefined;
    reset({
      sellerId: prefill.sellerId ?? "",
      pocUserId: prefill.pocUserId ?? sellerOwner ?? currentUserId,
      dateISO: prefill.dateISO ?? todayISO(),
      timeHHmm: prefill.timeHHmm ?? "16:00",
      durationMin: prefill.durationMin ?? 90,
      stage: prefill.stage ?? "date_locked",
      customerDiscountPct:
        prefill.customerDiscountPct?.toString() ??
        last?.customerDiscountPct?.toString() ??
        "",
      sellerBornePct:
        prefill.sellerBornePct?.toString() ?? last?.sellerBornePct?.toString() ?? "",
      capInr: prefill.capInr?.toString() ?? "",
      payoutStatus: "na",
      prepBannerDone: false,
      prepScheduledLiveDone: false,
      prepClevertapDone: false,
      prepWaBroadcastDone: false,
      linkrunnerUrl: "",
      notes: prefill.notes ?? "",
    });
    setError(null);
    setShowCommercials(
      prefill.customerDiscountPct != null || prefill.sellerBornePct != null,
    );
    setShowPrep(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const sellerId = watch("sellerId");
  // Keep the sale's POC locked to the seller's POC (incl. after a CRM change).
  const sellerOwnerId = sellers.find((s) => s.id === sellerId)?.ownerUserId ?? null;
  useEffect(() => {
    if (sellerOwnerId) setValue("pocUserId", sellerOwnerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sellerOwnerId]);
  const dateISO = watch("dateISO");
  const timeHHmm = watch("timeHHmm");
  const durationMin = Number(watch("durationMin"));
  const custPct = watch("customerDiscountPct");
  const sellerPct = watch("sellerBornePct");

  // Live clash check (spec §7).
  const clashes = useMemo(() => {
    if (!dateISO || !timeHHmm) return [];
    try {
      const startsAt = istToUtc(dateISO, timeHHmm);
      const candidates = allSales.map((s) => ({
        id: s.id,
        fsNumber: s.fsNumber,
        sellerName: s.sellerName,
        startsAt: s.startsAt,
        durationMin: s.durationMin,
        stage: s.stage,
      }));
      return findClashes(prefill.saleId ?? null, startsAt, durationMin || 90, candidates);
    } catch {
      return [];
    }
  }, [dateISO, timeHHmm, durationMin, allSales, prefill.saleId]);

  const zoopBorne =
    custPct && sellerPct && !Number.isNaN(+custPct) && !Number.isNaN(+sellerPct)
      ? +custPct - +sellerPct
      : null;

  async function submit(values: FormValues, duplicate: boolean) {
    setSaving(true);
    setError(null);
    const input = {
      sellerId: values.sellerId,
      pocUserId: values.pocUserId,
      dateISO: values.dateISO,
      timeHHmm: values.timeHHmm,
      durationMin: Number(values.durationMin),
      stage: values.stage,
      customerDiscountPct: values.customerDiscountPct ? Number(values.customerDiscountPct) : null,
      sellerBornePct: values.sellerBornePct ? Number(values.sellerBornePct) : null,
      capInr: values.capInr ? Number(values.capInr) : null,
      payoutStatus: values.payoutStatus,
      prepBannerDone: values.prepBannerDone,
      prepScheduledLiveDone: values.prepScheduledLiveDone,
      prepClevertapDone: values.prepClevertapDone,
      prepWaBroadcastDone: values.prepWaBroadcastDone,
      linkrunnerUrl: values.linkrunnerUrl || null,
      notes: values.notes || null,
    };
    try {
      if (mode === "edit" && prefill.saleId) {
        await updateSale(prefill.saleId, input);
      } else {
        await createSale(input);
      }
      onSaved?.();
      onOpenChange(false);
      if (duplicate && onDuplicate) {
        // Reopen prefilled +7 days (recurring fast-path, spec §7).
        onDuplicate({
          sellerId: values.sellerId,
          pocUserId: values.pocUserId,
          dateISO: shiftDays(values.dateISO, 7),
          timeHHmm: values.timeHHmm,
          durationMin: Number(values.durationMin),
          customerDiscountPct: input.customerDiscountPct,
          sellerBornePct: input.sellerBornePct,
          capInr: input.capInr,
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1 rounded-t-lg"
          style={{ background: "linear-gradient(90deg, var(--zoop-yellow), var(--blue))" }}
        />
        <DialogHeader>
          <DialogTitle>
            {mode === "edit"
              ? `Edit ${prefill.saleId ? fsLabel(allSales.find((s) => s.id === prefill.saleId)?.fsNumber ?? 0) : "sale"}`
              : "Schedule a flash sale"}
          </DialogTitle>
          <DialogDescription>
            {timeHHmm && dateISO
              ? formatTimeRange(istToUtc(dateISO, timeHHmm), durationMin || 90)
              : "Set date, time, seller and POC."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((v) => submit(v, duplicateRef.current))}
          className="space-y-4"
        >
          {/* Date / time / duration */}
          <div className="grid grid-cols-3 gap-3">
            <Field label="Date">
              <Input type="date" {...register("dateISO")} />
            </Field>
            <Field label="Start time">
              <Input type="time" {...register("timeHHmm")} />
            </Field>
            <Field label="Duration">
              <Select
                value={String(durationMin)}
                onValueChange={(v) => setValue("durationMin", Number(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DURATIONS.map((d) => (
                    <SelectItem key={d} value={String(d)}>
                      {d} min
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field label="Seller">
            <SellerPicker
              sellers={sellers}
              value={sellerId || null}
              onChange={(id) => {
                setValue("sellerId", id);
                // POC follows the seller (set once at seller level).
                const owner = sellers.find((s) => s.id === id)?.ownerUserId;
                if (owner) setValue("pocUserId", owner);
              }}
              onCreateNew={(name) => { if (name) { setNewSellerName(name); setNewSellerPoc(currentUserId); } }}
            />
          </Field>

          {/* New-seller POC step — asked once, becomes the seller's POC */}
          {newSellerName && (
            <div className="space-y-2 rounded-lg border border-[var(--zoop-yellow)]/50 bg-[#fffbeb] p-3">
              <div className="text-sm font-medium text-[var(--text-primary)]">New seller: {newSellerName}</div>
              <Field label="Who's the POC for this seller? (set once)">
                <Select value={newSellerPoc} onValueChange={setNewSellerPoc}>
                  <SelectTrigger><SelectValue placeholder="Pick POC" /></SelectTrigger>
                  <SelectContent>
                    {operators.map((u) => (<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </Field>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setNewSellerName(null)}>Cancel</Button>
                <Button
                  type="button" variant="primary" size="sm"
                  disabled={!newSellerPoc || creatingSeller}
                  onClick={async () => {
                    setCreatingSeller(true);
                    try {
                      const id = await onCreateSeller(newSellerName, newSellerPoc);
                      if (id) { setValue("sellerId", id); setValue("pocUserId", newSellerPoc); }
                      setNewSellerName(null);
                    } finally { setCreatingSeller(false); }
                  }}
                >
                  {creatingSeller && <Loader2 className="size-4 animate-spin" />} Add seller
                </Button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="POC">
              {(() => {
                const owner = sellers.find((s) => s.id === sellerId)?.ownerUserId ?? null;
                const ownerName = users.find((u) => u.id === owner)?.name;
                return (
                  <div className="flex h-9 items-center justify-between gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--surface-2)] px-3 text-sm">
                    <span className={ownerName ? "text-[var(--text-primary)]" : "text-[var(--text-tertiary)]"}>
                      {!sellerId ? "Pick a seller first" : ownerName ?? "No POC set"}
                    </span>
                    {sellerId && (
                      <button type="button" onClick={() => onChangeSellerPoc(sellerId)}
                        className="shrink-0 text-xs font-medium text-[var(--blue)] hover:underline">
                        Change
                      </button>
                    )}
                  </div>
                );
              })()}
            </Field>
            <Field label="Stage">
              <Select value={watch("stage")} onValueChange={(v) => setValue("stage", v as FormValues["stage"])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SALE_STAGES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {STAGE_META[s].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          {/* Live clash warning — warn, never block (spec §7). */}
          {clashes.length > 0 && (
            <div
              className="flex items-start gap-2 rounded-md border border-[var(--warning)] bg-[color-mix(in_srgb,var(--warning)_8%,transparent)] px-3 py-2 text-sm"
              role="alert"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[var(--warning)]" strokeWidth={1.75} />
              <div className="text-[var(--text-secondary)]">
                Overlaps{" "}
                {clashes.map((c, i) => (
                  <span key={c.id} className="font-medium text-[var(--text-primary)]">
                    {fsLabel(c.fsNumber)} {c.sellerName}
                    {i < clashes.length - 1 ? ", " : ""}
                  </span>
                ))}
                . You can still save.
              </div>
            </div>
          )}

          {/* Commercials (collapsed) */}
          <Collapsible
            label="Commercials"
            open={showCommercials}
            onToggle={() => setShowCommercials((v) => !v)}
            summary={
              zoopBorne != null ? `Zoop bears ${zoopBorne}%` : "Discount, payout"
            }
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="Customer discount %">
                <Input inputMode="decimal" placeholder="20" {...register("customerDiscountPct")} />
              </Field>
              <Field label="Cap — up to ₹">
                <Input inputMode="numeric" placeholder="200" {...register("capInr")} />
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Seller bears % (optional — Zoop bears the rest)">
                <Input inputMode="decimal" placeholder="0" {...register("sellerBornePct")} />
              </Field>
            </div>
            {custPct ? (
              <p className="mt-2 rounded-md bg-[var(--surface-2)] px-2.5 py-2 text-xs text-[var(--text-secondary)]">
                <span className="font-medium text-[var(--text-primary)]">{custPct}% off</span>
                {watch("capInr") ? <> up to ₹{Number(watch("capInr")).toLocaleString("en-IN")}</> : null}.
                {" "}Zoop bears{" "}
                <span className="font-medium" style={{ color: "var(--blue)" }}>{Math.max(0, +custPct - (+sellerPct || 0))}%</span>
                {sellerPct ? <>, seller bears {sellerPct}%</> : <> (seller bears nothing)</>}.
              </p>
            ) : null}
            <div className="mt-3">
              <Field label="Payout status">
                <Select value={watch("payoutStatus")} onValueChange={(v) => setValue("payoutStatus", v as FormValues["payoutStatus"])}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYOUT_STATUSES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {PAYOUT_META[p].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </Collapsible>

          {/* Prep checklist (collapsed) */}
          <Collapsible
            label="Prep checklist"
            open={showPrep}
            onToggle={() => setShowPrep((v) => !v)}
            summary="Banner, live, CleverTap, WA"
          >
            <div className="grid grid-cols-2 gap-2">
              <PrepCheck label="Banner" checked={watch("prepBannerDone")} onChange={(v) => setValue("prepBannerDone", v)} />
              <PrepCheck label="Scheduled live" checked={watch("prepScheduledLiveDone")} onChange={(v) => setValue("prepScheduledLiveDone", v)} />
              <PrepCheck label="CleverTap" checked={watch("prepClevertapDone")} onChange={(v) => setValue("prepClevertapDone", v)} />
              <PrepCheck label="WA broadcast" checked={watch("prepWaBroadcastDone")} onChange={(v) => setValue("prepWaBroadcastDone", v)} />
            </div>
            <div className="mt-3">
              <Field label="Linkrunner URL">
                <Input type="url" placeholder="https://…" {...register("linkrunnerUrl")} />
              </Field>
            </div>
          </Collapsible>

          <Field label="Notes">
            <Textarea placeholder="Anything the team should know…" {...register("notes")} />
          </Field>

          {error && <p className="text-sm text-[var(--danger)]">{error}</p>}

          <div className="flex items-center justify-between pt-1">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <div className="flex items-center gap-2">
              {mode === "create" && (
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={saving || !sellerId}
                  onClick={() => (duplicateRef.current = true)}
                >
                  Save &amp; duplicate
                </Button>
              )}
              <Button
                type="submit"
                variant="primary"
                disabled={saving || !sellerId}
                onClick={() => (duplicateRef.current = false)}
              >
                {saving && <Loader2 className="size-4 animate-spin" />}
                Save
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function PrepCheck({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-[var(--border)] px-3 text-sm text-[var(--text-primary)] hover:bg-[var(--surface-2)]">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(!!v)} />
      {label}
    </label>
  );
}

function Collapsible({
  label,
  summary,
  open,
  onToggle,
  children,
}: {
  label: string;
  summary?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-md border border-[var(--border)]">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-3 py-2.5 text-left"
      >
        <span className="text-sm font-medium text-[var(--text-primary)]">{label}</span>
        <span className="flex items-center gap-2">
          {!open && summary && (
            <span className="text-xs text-[var(--text-tertiary)]">{summary}</span>
          )}
          <ChevronRight
            className={cn("size-4 text-[var(--text-tertiary)] transition-transform", open && "rotate-90")}
            strokeWidth={1.75}
          />
        </span>
      </button>
      {open && <div className="border-t border-[var(--border)] p-3">{children}</div>}
    </div>
  );
}

function blankValues(currentUserId: string): FormValues {
  return {
    sellerId: "",
    pocUserId: currentUserId,
    dateISO: todayISO(),
    timeHHmm: "16:00",
    durationMin: 90,
    stage: "date_locked",
    customerDiscountPct: "",
    sellerBornePct: "",
    capInr: "",
    payoutStatus: "na",
    prepBannerDone: false,
    prepScheduledLiveDone: false,
    prepClevertapDone: false,
    prepWaBroadcastDone: false,
    linkrunnerUrl: "",
    notes: "",
  };
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function shiftDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
