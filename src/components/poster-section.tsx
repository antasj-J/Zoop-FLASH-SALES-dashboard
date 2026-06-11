"use client";

import { useEffect, useState, useCallback } from "react";
import { Sparkles, Download, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { saveSaleBanners } from "@/server/actions";
import {
  generatePosters, dayLabelFromISO, POSTER_THEMES, POSTER_CATEGORIES, SUBCATS, type PosterStep,
} from "@/lib/poster";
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
  const [app, setApp] = useState<string | null>(null);
  const [wa, setWa] = useState<string | null>(null);
  const [seller, setSeller] = useState<SellerPoster | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [gen, setGen] = useState<PosterStep | null>(null);
  const [err, setErr] = useState<string | null>(null);
  // Per-live poster choices (theme / category / sub-categories)
  const [theme, setTheme] = useState<string>("ZOOP Theme");
  const [category, setCategory] = useState<string>("");
  const [subcats, setSubcats] = useState<string[]>([]);
  function toggleSub(v: string) {
    setSubcats((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : cur.length >= 3 ? cur : [...cur, v]));
  }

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
      // seed from any saved seller defaults, else leave ZOOP / empty
      if (s?.theme) setTheme(s.theme);
      if (s?.category) setCategory(s.category);
      if (s?.subcats?.length) setSubcats(s.subcats);
      setLoading(false);
    });
    return () => { live = false; };
  }, [sale.id, sale.sellerId]);

  const run = useCallback(async () => {
    if (sale.customerDiscountPct == null) {
      setErr("Set a customer discount % (Commercials) before generating posters.");
      return;
    }
    setErr(null);
    const today = istDateKey(new Date());
    const tomorrow = istDateKey(new Date(Date.now() + 864e5));
    const dateKey = istDateKey(sale.startsAt);
    try {
      const res = await generatePosters(
        {
          seller: sale.sellerName,
          day: dayLabelFromISO(sale.startsAt, today, tomorrow, dateKey),
          time: istTimeValue(sale.startsAt),
          discount: String(sale.customerDiscountPct),
          theme,
          subcats,
          photoB64: seller?.photoB64 ?? null,
          logoB64: logo, // raw base64 (no prefix); enables the WA banner
        },
        (step) => setGen(step),
      );
      setApp(res.appDataUrl);
      setWa(res.waDataUrl);
      await saveSaleBanners(sale.id, res.appDataUrl, res.waDataUrl);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setGen(null);
    }
  }, [sale, seller, logo, theme, category, subcats]);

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
        <div className="flex h-16 items-center justify-center text-xs text-[var(--text-tertiary)]">
          <Loader2 className="mr-2 size-4 animate-spin" /> Loading…
        </div>
      ) : gen ? (
        // Generating state
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <Loader2 className="size-6 animate-spin" style={{ color: "var(--blue)" }} />
          <div className="text-sm font-medium text-[var(--text-primary)]">Generating…</div>
          <div className="text-xs text-[var(--text-secondary)]">{STEP_LABEL[gen]}</div>
          <div className="text-[11px] text-[var(--text-tertiary)]">This takes ~2 minutes — hang tight.</div>
        </div>
      ) : app ? (
        // Result
        <div className="space-y-3">
          <Banner label="App banner · 16:9" src={app} onDownload={() => download(app, "webp")} />
          {wa ? (
            <Banner label="WhatsApp · 3:4" src={wa} onDownload={() => download(wa, "jpg")} narrow />
          ) : (
            <p className="text-[11px] text-[var(--text-tertiary)]">
              WhatsApp banner needs the Zoop logo — upload it once in Admin.
            </p>
          )}
          <button onClick={run} className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <RefreshCw className="size-3.5" strokeWidth={1.75} /> Regenerate
          </button>
        </div>
      ) : (
        // Empty — choose look + generate
        <div className="space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Auto-builds an app banner (and a WhatsApp banner if the logo is set) from this sale&apos;s
            discount, day &amp; time{seller?.photoB64 ? " using the seller's photo" : " (no seller photo set — add one on the Sellers page)"}.
          </p>
          <PosterControls
            theme={theme} setTheme={setTheme}
            category={category} setCategory={(c) => { setCategory(c); setSubcats([]); }}
            subcats={subcats} toggleSub={toggleSub}
          />
          <Button variant="primary" onClick={run}>
            <Sparkles className="size-4" strokeWidth={1.75} /> Generate posters
          </Button>
        </div>
      )}

      {err && <p className="mt-2 text-xs text-[var(--danger)]">{err}</p>}
    </section>
  );
}

function PosterControls({ theme, setTheme, category, setCategory, subcats, toggleSub }: {
  theme: string; setTheme: (v: string) => void;
  category: string; setCategory: (v: string) => void;
  subcats: string[]; toggleSub: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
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
