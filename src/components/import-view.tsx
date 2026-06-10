"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Upload, CheckCircle2, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { importFlashSalesCsv, type ImportResult } from "@/server/import";

export function ImportView() {
  const qc = useQueryClient();
  const [fileName, setFileName] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileName(f.name);
    setText(await f.text());
    setResult(null);
    setErr(null);
  }

  async function run() {
    if (!text) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await importFlashSalesCsv(text);
      setResult(res);
      qc.invalidateQueries();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Import flash sales" />
      <div className="min-h-0 flex-1 overflow-auto p-6">
        <div className="mx-auto max-w-xl space-y-4">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
            <p className="mb-4 text-sm text-[var(--text-secondary)]">
              Export the <span className="font-medium text-[var(--text-primary)]">Dashboard</span>{" "}
              tab from the Google Sheet as CSV and upload it here. Columns are matched by header
              keyword (seller, date, stream, status, orders, GMV, POC). Old statuses map to stages:
              Done → post-sale/prep, Confirmed/Scheduled → date locked, Tentative → pitched,
              Cancelled → cancelled.
            </p>

            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface-2)] px-4 py-8 text-center hover:border-[var(--text-tertiary)]">
              <Upload className="size-6 text-[var(--text-tertiary)]" strokeWidth={1.75} />
              <span className="text-sm text-[var(--text-secondary)]">
                {fileName ?? "Click to choose a .csv file"}
              </span>
              <input type="file" accept=".csv,text/csv" className="hidden" onChange={onFile} />
            </label>

            <div className="mt-4 flex justify-end">
              <Button variant="primary" disabled={!text || busy} onClick={run}>
                {busy && <Loader2 className="size-4 animate-spin" />}
                Import
              </Button>
            </div>
          </div>

          {err && (
            <div className="rounded-md border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_8%,transparent)] px-4 py-3 text-sm text-[var(--danger)]">
              {err}
            </div>
          )}

          {result && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-medium text-[var(--success)]">
                <CheckCircle2 className="size-4" strokeWidth={1.75} /> Import complete
              </div>
              <ul className="space-y-1 text-sm text-[var(--text-secondary)]">
                <li className="tnum">{result.created} flash sales created</li>
                <li className="tnum">{result.sellersCreated} new sellers added</li>
                <li className="tnum">{result.skipped} rows skipped</li>
              </ul>
              {result.errors.length > 0 && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs text-[var(--text-tertiary)]">
                    {result.errors.length} warnings
                  </summary>
                  <ul className="mt-2 space-y-0.5 text-xs text-[var(--text-tertiary)]">
                    {result.errors.slice(0, 50).map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
