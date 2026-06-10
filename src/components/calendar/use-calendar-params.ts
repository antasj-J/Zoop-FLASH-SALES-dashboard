"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useCallback, useMemo } from "react";

export type CalView = "week" | "month";

export interface CalendarParams {
  view: CalView;
  anchor: string; // yyyy-MM-dd
  poc: string[];
  stage: string[];
  seller: string | null;
  mine: boolean;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

/** Calendar state lives in the URL so views are shareable (spec §6). */
export function useCalendarParams() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const params = useMemo<CalendarParams>(
    () => ({
      view: (sp.get("view") as CalView) || "week",
      anchor: sp.get("date") || todayISO(),
      poc: csv(sp.get("poc")),
      stage: csv(sp.get("stage")),
      seller: sp.get("seller"),
      mine: sp.get("mine") === "1",
    }),
    [sp],
  );

  const setParams = useCallback((next: Partial<CalendarParams>) => {
    const merged = { ...params, ...next };
    const q = new URLSearchParams();
    if (merged.view !== "week") q.set("view", merged.view);
    if (merged.anchor !== todayISO()) q.set("date", merged.anchor);
    if (merged.poc.length) q.set("poc", merged.poc.join(","));
    if (merged.stage.length) q.set("stage", merged.stage.join(","));
    if (merged.seller) q.set("seller", merged.seller);
    if (merged.mine) q.set("mine", "1");
    const qs = q.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [params, pathname, router]);

  return { params, setParams };
}

function csv(v: string | null): string[] {
  return v ? v.split(",").filter(Boolean) : [];
}
