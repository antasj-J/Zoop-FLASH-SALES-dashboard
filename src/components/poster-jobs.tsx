"use client";

import { createContext, useContext, useState, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { saveSaleBanners } from "@/server/actions";
import { generatePosters, type PosterInput, type PosterStep } from "@/lib/poster";
import { popPikachu } from "@/components/pikachu";

interface Job {
  step: PosterStep | null;        // current progress (null while finishing)
  error?: string;
  result?: { app: string; wa: string | null };
}

interface PosterJobsCtx {
  jobs: Record<string, Job>;
  start: (saleId: string, input: PosterInput) => void;
}

const Ctx = createContext<PosterJobsCtx>({ jobs: {}, start: () => {} });
export const usePosterJobs = () => useContext(Ctx);

/**
 * Runs poster generation OUTSIDE the drawer so it keeps going (and persists)
 * even if you close the drawer or navigate away. Mounted once in the dashboard
 * layout. Result is cached on the sale in Supabase and held here until refetch.
 */
export function PosterJobsProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const [jobs, setJobs] = useState<Record<string, Job>>({});
  const running = useRef<Set<string>>(new Set());

  const patch = useCallback((id: string, j: Job | null) => {
    setJobs((cur) => {
      const next = { ...cur };
      if (j === null) delete next[id];
      else next[id] = j;
      return next;
    });
  }, []);

  const start = useCallback(
    (saleId: string, input: PosterInput) => {
      if (running.current.has(saleId)) return; // already generating
      running.current.add(saleId);
      patch(saleId, { step: "app" });

      // Fire and forget — not tied to any component lifecycle.
      (async () => {
        try {
          const res = await generatePosters(
            input,
            (step) => patch(saleId, { step }),
            // Persist + show the app banner as soon as it's ready (~2 min), so it
            // sticks even if the WhatsApp step or a refresh interrupts the rest.
            async (appUrl) => {
              patch(saleId, { step: "wa", result: { app: appUrl, wa: null } });
              try { await saveSaleBanners(saleId, appUrl, null); } catch {}
              popPikachu();
              qc.invalidateQueries({ queryKey: ["sales"] });
            },
          );
          patch(saleId, { step: null });
          await saveSaleBanners(saleId, res.appDataUrl, res.waDataUrl);
          patch(saleId, { step: "done", result: { app: res.appDataUrl, wa: res.waDataUrl } });
          popPikachu();
          qc.invalidateQueries({ queryKey: ["sales"] });
        } catch (e) {
          patch(saleId, { step: null, error: e instanceof Error ? e.message : "Generation failed" });
        } finally {
          running.current.delete(saleId);
        }
      })();
    },
    [patch, qc],
  );

  return <Ctx.Provider value={{ jobs, start }}>{children}</Ctx.Provider>;
}
