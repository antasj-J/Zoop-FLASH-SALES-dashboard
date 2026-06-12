"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, ArrowUpDown, Pencil, Trash2, Plus, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar } from "@/components/ui/misc";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSellers, useUsers } from "@/hooks/queries";
import { updateSeller, createSeller, deleteSeller, updateSellerPoster, setSellerLinkrunner } from "@/server/actions";
import { SELLER_STAGES, SELLER_STAGE_META } from "@/lib/domain";
import { downscalePhoto } from "@/lib/poster";
import { SELLER_LOCATIONS } from "@/lib/metrics";
import { popPikachu } from "@/components/pikachu";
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
  const [editing, setEditing] = useState<SellerDTO | "new" | null>(null);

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
    popPikachu();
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
            <Button variant="primary" onClick={() => setEditing("new")}>
              <Plus className="size-4" strokeWidth={1.75} /> New seller
            </Button>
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
                <th className="px-4 py-2.5" />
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
                    <td className="px-2 py-2.5">
                      <div className="flex items-center justify-end gap-0.5">
                        <button
                          aria-label="Edit seller"
                          onClick={() => setEditing(s)}
                          className="rounded-md p-1.5 text-[var(--text-tertiary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
                        >
                          <Pencil className="size-4" strokeWidth={1.75} />
                        </button>
                        <DeleteButton seller={s} onDeleted={() => qc.invalidateQueries()} />
                      </div>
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
                <td /><td /><td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <SellerEditModal
        seller={editing}
        users={users}
        onClose={() => setEditing(null)}
        onSaved={() => qc.invalidateQueries()}
      />
    </>
  );
}

function DeleteButton({ seller, onDeleted }: { seller: SellerDTO; onDeleted: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const hasLives = seller.booked + seller.cancelled > 0;
  return (
    <button
      aria-label="Delete seller"
      disabled={busy}
      onClick={async () => {
        if (!confirm) {
          setConfirm(true);
          setTimeout(() => setConfirm(false), 3000);
          return;
        }
        if (hasLives && !window.confirm(`Delete ${seller.name} and all ${seller.booked + seller.cancelled} of their lives? This can't be undone.`)) return;
        setBusy(true);
        try { await deleteSeller(seller.id); onDeleted(); } finally { setBusy(false); }
      }}
      className={cn(
        "rounded-md p-1.5",
        confirm ? "bg-[var(--danger)] text-white" : "text-[var(--text-tertiary)] hover:bg-[var(--surface-2)] hover:text-[var(--danger)]",
      )}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" strokeWidth={1.75} />}
    </button>
  );
}

export function SellerEditModal({ seller, users, onClose, onSaved }: {
  seller: SellerDTO | "new" | null;
  users: { id: string; name: string }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isNew = seller === "new";
  const s = seller === "new" || seller === null ? null : seller;
  const [form, setForm] = useState(() => init(s));
  const [noteText, setNoteText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // re-init when target changes
  const key = s?.id ?? (isNew ? "new" : "none");
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) { setLastKey(key); setForm(init(s)); setNoteText(""); setErr(null); }

  function init(x: SellerDTO | null) {
    return {
      name: x?.name ?? "",
      stage: x?.stage ?? "lead",
      ownerUserId: x?.ownerUserId ?? "",
      location: x?.location ?? "",
      visitBy: x?.visitBy ?? "",
      avgPriceInr: x?.avgPriceInr?.toString() ?? "",
      contactHandle: x?.contactHandle ?? "",
      repeatCadence: x?.repeatCadence ?? "",
      linkrunnerUrl: x?.linkrunnerUrl ?? "",
      notes: x?.notes ?? "",
      hasPhoto: x?.hasPhoto ?? false,
      newPhotoB64: null as string | null, // downscaled raw base64 (no prefix) when replaced
    };
  }

  // Prepend a dated note line, e.g. "12/6: visited, will confirm Wed".
  function addNote() {
    const t = noteText.trim();
    if (!t) return;
    const d = new Date();
    const stamp = `${d.getDate()}/${d.getMonth() + 1}`;
    setForm((f) => ({ ...f, notes: `${stamp}: ${t}${f.notes ? "\n" + f.notes : ""}` }));
    setNoteText("");
  }

  function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const rd = new FileReader();
    rd.onload = async (ev) => {
      // Downscale before storing so it stays well under the action body limit.
      const b64 = await downscalePhoto(ev.target?.result as string);
      setForm((f) => ({ ...f, newPhotoB64: b64, hasPhoto: true }));
    };
    rd.readAsDataURL(file);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setBusy(true);
    setErr(null);
    const payload = {
      name: form.name.trim(),
      stage: form.stage,
      ownerUserId: form.ownerUserId || null,
      location: form.location || null,
      visitBy: form.location === "Delhi NCR" ? (form.visitBy || null) : null,
      avgPriceInr: form.avgPriceInr ? Number(form.avgPriceInr) : null,
      contactHandle: form.contactHandle || null,
      repeatCadence: form.repeatCadence || null,
      notes: form.notes || null,
    };
    try {
      let id = s?.id;
      if (isNew) { const r = await createSeller(payload); id = r.id; }
      else if (s) await updateSeller(s.id, payload);
      // Only the seller photo lives at seller level (theme/category vary per live).
      if (id && form.newPhotoB64) await updateSellerPoster(id, { photoB64: form.newPhotoB64 });
      // Linkrunner → seller + back-fill all their future lives
      if (id && (form.linkrunnerUrl || "") !== (s?.linkrunnerUrl || "")) {
        await setSellerLinkrunner(id, form.linkrunnerUrl || null);
      }
      popPikachu();
      onSaved();
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save");
    } finally { setBusy(false); }
  }

  return (
    <Dialog open={seller !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{isNew ? "New seller" : `Edit ${s?.name}`}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1.5">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>Stage</Label>
              <Select value={form.stage} onValueChange={(v) => setForm({ ...form, stage: v as SellerDTO["stage"] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SELLER_STAGES.map((st) => (<SelectItem key={st} value={st}>{SELLER_STAGE_META[st].label}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Owner / POC</Label>
              <Select value={form.ownerUserId} onValueChange={(v) => setForm({ ...form, ownerUserId: v })}>
                <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent>
                  {users.map((u) => (<SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Location</Label>
              <Select value={form.location} onValueChange={(v) => setForm({ ...form, location: v })}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {SELLER_LOCATIONS.map((loc) => (<SelectItem key={loc} value={loc}>{loc}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Avg price ₹</Label>
              <Input inputMode="numeric" value={form.avgPriceInr} onChange={(e) => setForm({ ...form, avgPriceInr: e.target.value })} placeholder="1000" />
            </div>
            <div className="space-y-1.5">
              <Label>Contact (phone / IG / WA)</Label>
              <Input value={form.contactHandle} onChange={(e) => setForm({ ...form, contactHandle: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Cadence</Label>
              <Input value={form.repeatCadence} onChange={(e) => setForm({ ...form, repeatCadence: e.target.value })} placeholder="Sat 4 PM" />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Linkrunner link <span className="font-normal text-[var(--text-tertiary)]">(auto-applied to all future lives)</span></Label>
              <Input value={form.linkrunnerUrl} onChange={(e) => setForm({ ...form, linkrunnerUrl: e.target.value })} placeholder="https://linkrunner.io/…" />
            </div>
          </div>

          {/* Delhi NCR → who visits */}
          {form.location === "Delhi NCR" && (
            <div className="space-y-1.5 rounded-lg border border-[var(--blue)]/30 bg-[var(--blue)]/5 p-3">
              <Label>Who will visit? <span className="font-normal text-[var(--text-tertiary)]">(Delhi NCR — leave blank if no visit)</span></Label>
              <Input value={form.visitBy} onChange={(e) => setForm({ ...form, visitBy: e.target.value })} placeholder="e.g. Antas on Fri" />
            </div>
          )}

          {/* Notes log — each added note is date-stamped */}
          <div className="space-y-1.5">
            <Label>Notes log</Label>
            <div className="flex items-center gap-2">
              <Input
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addNote(); } }}
                placeholder="Add a note… (auto-stamped with today's date)"
              />
              <Button type="button" variant="secondary" onClick={addNote}>Add</Button>
            </div>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="min-h-[90px] font-mono text-[12px]"
              placeholder="12/6: first contact, interested · 13/6: confirmed Sat slot"
            />
          </div>

          {/* Seller photo — the one poster input set at seller level.
              Theme / category / sub-categories are chosen per live in the drawer. */}
          <div className="space-y-2 rounded-lg border border-[var(--zoop-yellow)]/40 p-3"
            style={{ background: "linear-gradient(135deg, rgba(255,214,10,0.10), rgba(59,130,246,0.05))" }}>
            <Label>Seller photo {form.hasPhoto && <span className="text-[var(--success)]">· set ✓</span>}</Label>
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--text-secondary)] hover:border-[var(--blue)]">
              📸 {form.hasPhoto ? "Replace photo" : "Upload seller photo"} — clear face, good light
              <input type="file" accept="image/*" className="hidden" onChange={onPhoto} />
            </label>
            {form.newPhotoB64 && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={`data:image/jpeg;base64,${form.newPhotoB64}`} alt="" className="max-h-24 rounded-md border border-[var(--border)]" />
            )}
            <p className="text-[11px] text-[var(--text-tertiary)]">Used as the seller&apos;s face on every auto-generated Live Loot poster.</p>
          </div>

          {err && <p className="text-sm text-[var(--danger)]">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={busy}>
              {busy && <Loader2 className="size-4 animate-spin" />} {isNew ? "Create" : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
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
