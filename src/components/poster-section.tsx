"use client";

import { useEffect, useState, useCallback } from "react";
import { Sparkles, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dayLabelFromISO, POSTER_THEMES, POSTER_CATEGORIES, SUBCATS, type PosterStep } from "@/lib/poster";
import { usePosterJobs } from "@/components/poster-jobs";
import { PikachuSpinner } from "@/components/pikachu";
import { istDateKey, istTimeValue } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { SaleDTO } from "@/lib/types";

interface SellerPoster {
  photoB64: string | null;
  category: string | null;
  subcats: string[] | null;
  theme: string | null;
}

const STEP_LABEL: Record<PosterStep, string> = {
  app: "Generating app banner (16:9)…",
  "compress-app": "Compressing app banner…",
  wa: "Generating WhatsApp banner (3:4)…",
  "compress-wa": "Compressing WhatsApp banner…",
  done: "Done",
};

export function PosterSection({ sale }: { sale: SaleDTO }) {
  const { jobs, start } = usePosterJobs();
  const job = jobs[sale.id];

  const [app, setApp] = useState<string | null>(null);
  const [wa, setWa] = useState<string | null>(null);
  const [seller, setSeller] = useState<SellerPoster | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  // Per-live poster choices (discount / theme / category / sub-categories)
  const [discount, setDiscount] = useState<string>(sale.customerDiscountPct != null ? String(sale.customerDiscountPct) : "20");
  const [theme, setTheme] = useState<string>("ZOOP Theme");
  const [category, setCategory] = useState<string>("");
  const [subcats, setSubcats] = useState<string[]>([]);
  const [extra, setExtra] = useState<string>("");
  function toggleSub(v: string) {
    setSubcats((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : cur.length >= 3 ? cur : [...cur, v]));
  }

  // A background job that's running / just finished takes precedence over the
  // last-fetched banners (so reopening the drawer shows live progress + result).
  const generating = !!job && job.step !== "done" && !job.error;
  const appShown = job?.result?.app ?? app;
  const waShown = job?.result?.wa ?? wa;
  // Once the app banner exists, show it even while the WhatsApp banner is still cooking.
  const waPending = generating && !!appShown;

  // Load cached banners + seller config + logo on open.
  useEffect(() => {
    let live = true;
    setLoading(true);
    Promise.all([
      fetch(`/api/sales/${sale.id}/banners`).then((r) => r.json()),
      fetch(`/api/sellers/${sale.sellerId}/poster`).then((r) => r.json()),
      fetch(`/api/settings?key=zoop_logo_b64`).then((r) => r.json()),
    ]).then(([b, s, set]) => {
      if (!live) return;
      setApp(b.app ?? null);
      setWa(b.wa ?? null);
      setSeller(s);
      setLogo(set.value ?? null);
      if (s?.subcats?.length) setSubcats(s.subcats);
      setLoading(false);
    });
    return () => { live = false; };
  }, [sale.id, sale.sellerId]);

  const run = useCallback(() => {
    setErr(null);
    const today = istDateKey(new Date());
    const tomorrow = istDateKey(new Date(Date.now() + 864e5));
    const dateKey = istDateKey(sale.startsAt);
    // Hand off to the global provider — keeps running even if the drawer closes.
    start(sale.id, {
      seller: sale.sellerName,
      day: dayLabelFromISO(sale.startsAt, today, tomorrow, dateKey),
      time: istTimeValue(sale.startsAt),
      discount: discount || "20",
      extra: extra.trim() || undefined,
      theme,
      subcats,
      photoB64: seller?.photoB64 ?? null,
      logoB64: logo,
    });
  }, [sale, seller, logo, discount, extra, theme, subcats, start]);

  function download(dataUrl: string, ext: string) {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `live-loot-${sale.sellerName.replace(/\s+/g, "-").toLowerCase()}.${ext}`;
    a.click();
  }

  return (
    <section
      className="rounded-xl border border-[var(--zoop-yellow)]/40 p-3"
      style={{ background: "linear-gradient(135deg, rgba(255,214,10,0.12), rgba(59,130,246,0.06))" }}
    >
      <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
        <Sparkles className="size-3.5" style={{ color: "var(--zoop-yellow)" }} strokeWidth={2} />
        Live Loot posters
      </h3>

      {loading ? (
        <div className="flex h-16 items-center justify-center gap-2 text-xs text-[var(--text-tertiary)]">
          <PikachuSpinner size={20} /> Loading…
        </div>
      ) : generating && !appShown ? (
        // Generating state — runs in the background; safe to close the drawer
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <PikachuSpinner size={40} />
          <div className="text-sm font-medium text-[var(--text-primary)]">Generating…</div>
          <div className="text-xs text-[var(--text-secondary)]">{job?.step ? STEP_LABEL[job.step] : ""}</div>
          <div className="text-[11px] text-[var(--text-tertiary)]">
            Runs in the background (~2 min) — you can close this and come back.
          </div>
        </div>
      ) : appShown ? (
        // Result (app banner saved; WhatsApp may still be generating)
        <div className="space-y-3">
          <Banner label="App banner · 16:9" src={appShown} onDownload={() => download(appShown, "webp")} />
          {waShown ? (
            <Banner label="WhatsApp · 3:4" src={waShown} onDownload={() => download(waShown, "jpg")} narrow />
          ) : waPending ? (
            <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--border-strong)] py-4 text-xs text-[var(--text-secondary)]">
              <PikachuSpinner size={18} /> Generating WhatsApp banner…
            </div>
          ) : (
            <p className="text-[11px] text-[var(--text-tertiary)]">
              WhatsApp banner needs the Zoop logo — upload it once in Settings.
            </p>
          )}
          {!waPending && (
            <button onClick={run} className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
              <RefreshCw className="size-3.5" strokeWidth={1.75} /> Regenerate
            </button>
          )}
        </div>
      ) : (
        // Empty — choose look + generate
        <div className="space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Auto-builds an app banner (and a WhatsApp banner if the logo is set) from this sale&apos;s
            discount, day &amp; time{seller?.photoB64 ? " using the seller's photo" : " (no seller photo set — add one on the Sellers page)"}.
          </p>
          <PosterControls
            discount={discount} setDiscount={setDiscount}
            extra={extra} setExtra={setExtra}
            theme={theme} setTheme={setTheme}
            category={category} setCategory={(c) => { setCategory(c); setSubcats([]); }}
            subcats={subcats} toggleSub={toggleSub}
          />
          <Button variant="primary" onClick={run}>
            <Sparkles className="size-4" strokeWidth={1.75} /> Generate posters
          </Button>
        </div>
      )}

      {(err || job?.error) && <p className="mt-2 text-xs text-[var(--danger)]">{err || job?.error}</p>}
    </section>
  );
}

const DISCOUNTS = ["10", "20", "30", "40", "50", "60", "70", "80"];

function PosterControls({ discount, setDiscount, extra, setExtra, theme, setTheme, category, setCategory, subcats, toggleSub }: {
  discount: string; setDiscount: (v: string) => void;
  extra: string; setExtra: (v: string) => void;
  theme: string; setTheme: (v: string) => void;
  category: string; setCategory: (v: string) => void;
  subcats: string[]; toggleSub: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <Label className="text-[11px]">Discount % on poster</Label>
        <div className="flex flex-wrap gap-1.5">
          {DISCOUNTS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDiscount(d)}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors",
                discount === d
                  ? "border-[var(--blue)] bg-[var(--blue)] text-white"
                  : "border-[var(--border-strong)] text-[var(--text-secondary)] hover:border-[var(--blue)]",
              )}
            >
              {d}%
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-[11px]">Theme</Label>
          <Select value={theme} onValueChange={setTheme}>
            <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
            <SelectContent>
              {POSTER_THEMES.map((t) => (<SelectItem key={t} value={t}>{t}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="h-8"><SelectValue placeholder="—" /></SelectTrigger>
            <SelectContent>
              {POSTER_CATEGORIES.map((c) => (<SelectItem key={c} value={c}>{c}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {category && SUBCATS[category] && (
        <div className="space-y-1">
          <Label className="text-[11px]">Sub-categories on banner · pick up to 3</Label>
          <div className="flex flex-wrap gap-1.5">
            {SUBCATS[category].map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => toggleSub(sc)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  subcats.includes(sc)
                    ? "border-[var(--blue)] bg-[var(--blue)] text-white"
                    : "border-[var(--border-strong)] text-[var(--text-secondary)] hover:border-[var(--blue)]",
                )}
              >
                {sc}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="space-y-1">
        <Label className="text-[11px]">Extra offer (optional)</Label>
        <Input
          className="h-8"
          value={extra}
          onChange={(e) => setExtra(e.target.value)}
          placeholder="e.g. Extra 10% from Zoop · Free shipping"
        />
      </div>
    </div>
  );
}

function Banner({ label, src, onDownload, narrow }: { label: string; src: string; onDownload: () => void; narrow?: boolean }) {
  return (
    <div>
      <div className="mb-1 text-[10px] font-medium uppercase tracking-wide text-[var(--text-tertiary)]">{label}</div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={label}
        className={narrow ? "mx-auto block max-h-64 rounded-lg border border-[var(--border)]" : "block w-full rounded-lg border border-[var(--border)]"}
      />
      <button
        onClick={onDownload}
        className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-md border border-[var(--border-strong)] py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-2)]"
      >
        <Download className="size-3.5" strokeWidth={1.75} /> Download
      </button>
    </div>
  );
}
