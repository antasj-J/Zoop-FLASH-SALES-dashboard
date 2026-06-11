"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { START_HOUR, END_HOUR, TOTAL_HOURS, SNAP_MIN, DAY_HEADER_PX } from "./constants";
import { EventBlock } from "./event-block";
import { istDateKey, istToUtc, minutesIntoDayIST } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { SaleDTO } from "@/lib/types";

interface DragState {
  id: string;
  mode: "move" | "resize";
  grabOffsetMin: number; // for move: minutes between pointer and block top
  dayIndex: number;
  startMin: number;
  durationMin: number;
}

/**
 * Side-by-side columns within each overlap cluster, so every card stays fully
 * visible (no hidden cards behind a cascade). Each event gets a lane index and
 * the cluster's total lane count; width = column / laneCount.
 */
function layout(sales: SaleDTO[]) {
  const sorted = [...sales].sort(
    (a, b) => +new Date(a.startsAt) - +new Date(b.startsAt),
  );
  const items = sorted.map((s) => {
    const start = minutesIntoDayIST(s.startsAt);
    return { sale: s, start, end: start + s.durationMin, lane: 0, lanes: 1 };
  });

  // Walk clusters of transitively-overlapping events; assign each a free lane.
  let i = 0;
  while (i < items.length) {
    let j = i + 1;
    let clusterEnd = items[i].end;
    while (j < items.length && items[j].start < clusterEnd) {
      clusterEnd = Math.max(clusterEnd, items[j].end);
      j++;
    }
    const cluster = items.slice(i, j);
    const laneEnds: number[] = [];
    cluster.forEach((it) => {
      let lane = laneEnds.findIndex((e) => e <= it.start);
      if (lane === -1) { lane = laneEnds.length; laneEnds.push(it.end); }
      else laneEnds[lane] = it.end;
      it.lane = lane;
    });
    const laneCount = Math.max(1, laneEnds.length);
    cluster.forEach((it) => (it.lanes = laneCount));
    i = j;
  }
  return { placed: items };
}

export function WeekGrid({
  days,
  sales,
  todayKey,
  onOpenSale,
  onCreateAt,
  onMove,
}: {
  days: Date[];
  sales: SaleDTO[];
  todayKey: string;
  onOpenSale: (id: string) => void;
  onCreateAt: (dateISO: string, timeHHmm: string) => void;
  onMove: (id: string, startsAtISO: string, durationMin: number) => void;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [nowMin, setNowMin] = useState(() => minutesIntoDayIST(new Date()));

  // Fit the whole day (10 AM–midnight) into the available height so there's no
  // long scroll. Falls back to a min row height + scroll on very short screens.
  const [hourPx, setHourPx] = useState(56);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const apply = () => setHourPx(Math.max(40, el.clientHeight / TOTAL_HOURS));
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const gridHeight = TOTAL_HOURS * hourPx;
  const minToY = (m: number) => ((m - START_HOUR * 60) / 60) * hourPx;
  const yToMin = (y: number) =>
    Math.round(((y / hourPx) * 60 + START_HOUR * 60) / SNAP_MIN) * SNAP_MIN;

  useEffect(() => {
    const t = setInterval(() => setNowMin(minutesIntoDayIST(new Date())), 60_000);
    return () => clearInterval(t);
  }, []);

  const dayKeys = days.map((d) => format(d, "yyyy-MM-dd"));
  const byDay = useMemo(() => {
    const m = new Map<string, SaleDTO[]>();
    dayKeys.forEach((k) => m.set(k, []));
    for (const s of sales) {
      const k = istDateKey(s.startsAt);
      if (m.has(k)) m.get(k)!.push(s);
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sales, dayKeys.join(",")]);

  function geom(e: React.PointerEvent) {
    const rect = bodyRef.current!.getBoundingClientRect();
    const colW = rect.width / 7;
    const dayIndex = Math.min(6, Math.max(0, Math.floor((e.clientX - rect.left) / colW)));
    const yInBody = e.clientY - rect.top;
    return { dayIndex, yInBody };
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!drag) return;
    const { dayIndex, yInBody } = geom(e);
    if (drag.mode === "move") {
      const topMin = yToMin(yInBody) - drag.grabOffsetMin;
      const clamped = Math.max(START_HOUR * 60, Math.min(topMin, END_HOUR * 60 - drag.durationMin));
      setDrag({ ...drag, dayIndex, startMin: clamped });
    } else {
      const bottomMin = yToMin(yInBody);
      const dur = Math.max(30, bottomMin - drag.startMin);
      setDrag({ ...drag, durationMin: dur });
    }
  }

  function endDrag() {
    if (!drag) return;
    const day = dayKeys[drag.dayIndex];
    const hh = String(Math.floor(drag.startMin / 60)).padStart(2, "0");
    const mm = String(drag.startMin % 60).padStart(2, "0");
    // build ISO via IST → UTC using the same helper the server uses
    onMove(drag.id, istToUtc(day, `${hh}:${mm}`).toISOString(), drag.durationMin);
    setDrag(null);
  }

  return (
    <div className="flex h-full flex-col">
      {/* Day headers */}
      <div className="flex shrink-0 border-b border-[var(--border)] pl-12">
        {days.map((d) => {
          const key = format(d, "yyyy-MM-dd");
          const isToday = key === todayKey;
          return (
            <div
              key={key}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-0.5 border-l border-[var(--border)] bg-[var(--surface-2)]",
                isToday && "border-b-[3px] border-b-[var(--zoop-yellow)]",
              )}
              style={{ height: DAY_HEADER_PX }}
            >
              <span className="text-xs uppercase text-[var(--text-tertiary)]">
                {format(d, "EEE")}
              </span>
              {isToday ? (
                <span className="flex size-7 items-center justify-center rounded-full bg-[var(--zoop-yellow)] text-base font-medium text-[var(--zoop-black)] tnum">
                  {format(d, "d")}
                </span>
              ) : (
                <span className="text-base text-[var(--text-primary)] tnum">{format(d, "d")}</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Grid body — auto-fits the day into view (no long scroll) */}
      <div ref={wrapRef} className="min-h-0 flex-1 overflow-y-auto">
        <div className="relative flex pl-12" style={{ height: gridHeight }}>
          {/* hour labels */}
          <div className="absolute left-0 top-0 w-12">
            {Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => {
              const h = START_HOUR + i;
              return (
                <div
                  key={h}
                  className="relative"
                  style={{ height: i === END_HOUR - START_HOUR ? 0 : hourPx }}
                >
                  <span className="absolute -top-2 right-2 text-xs tabular-nums text-[var(--text-tertiary)]">
                    {format(new Date(2000, 0, 1, h), "h a")}
                  </span>
                </div>
              );
            })}
          </div>

          {/* the 7 day columns share one positioned surface for drag math */}
          <div
            ref={bodyRef}
            className="relative flex flex-1"
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerLeave={() => drag && endDrag()}
          >
            {/* hour gridlines */}
            {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => (
              <div
                key={i}
                className="pointer-events-none absolute inset-x-0 border-t border-[var(--border)]"
                style={{ top: (i + 1) * hourPx }}
              />
            ))}

            {days.map((d, dayIndex) => {
              const key = format(d, "yyyy-MM-dd");
              const isToday = key === todayKey;
              const daySales = byDay.get(key) ?? [];
              const { placed } = layout(daySales);
              return (
                <div
                  key={key}
                  className="relative flex-1 border-l border-[var(--border)]"
                  onDoubleClick={(e) => {
                    const rect = bodyRef.current!.getBoundingClientRect();
                    const min = yToMin(e.clientY - rect.top);
                    const hh = String(Math.floor(min / 60)).padStart(2, "0");
                    const mm = String(min % 60).padStart(2, "0");
                    onCreateAt(key, `${hh}:${mm}`);
                  }}
                >
                  {/* current time line */}
                  {isToday && nowMin >= START_HOUR * 60 && nowMin <= END_HOUR * 60 && (
                    <div
                      className="pointer-events-none absolute inset-x-0 z-20 border-t border-[var(--danger)]"
                      style={{ top: minToY(nowMin) }}
                    >
                      <span className="absolute -left-1 -top-[3px] size-1.5 rounded-full bg-[var(--danger)]" />
                    </div>
                  )}

                  {placed.map(({ sale, start, lane, lanes }) => {
                    const isDragged = drag?.id === sale.id;
                    const startMin = isDragged ? drag!.startMin : start;
                    const durationMin = isDragged ? drag!.durationMin : sale.durationMin;
                    const renderDayIndex = isDragged ? drag!.dayIndex : dayIndex;
                    if (isDragged && renderDayIndex !== dayIndex) return null; // moved to other column
                    const top = minToY(startMin);
                    const height = (durationMin / 60) * hourPx;
                    // Side-by-side: each lane gets an equal slice, tiny gutter.
                    const widthPct = 100 / lanes;
                    return (
                      <EventBlock
                        key={sale.id}
                        sale={sale}
                        dragging={isDragged}
                        style={{
                          top,
                          height: Math.max(28, height - 2),
                          left: `calc(${lane * widthPct}% + 1px)`,
                          width: `calc(${widthPct}% - 2px)`,
                          zIndex: isDragged ? 40 : 10,
                        }}
                        onClick={() => !drag && onOpenSale(sale.id)}
                        onPointerDownMove={(e) => {
                          if (sale.stage === "cancelled") return;
                          (e.target as Element).setPointerCapture?.(e.pointerId);
                          const rect = bodyRef.current!.getBoundingClientRect();
                          const pointerMin = yToMin(e.clientY - rect.top);
                          setDrag({
                            id: sale.id,
                            mode: "move",
                            grabOffsetMin: pointerMin - start,
                            dayIndex,
                            startMin: start,
                            durationMin: sale.durationMin,
                          });
                        }}
                        onPointerDownResize={(e) => {
                          (e.target as Element).setPointerCapture?.(e.pointerId);
                          setDrag({
                            id: sale.id,
                            mode: "resize",
                            grabOffsetMin: 0,
                            dayIndex,
                            startMin: start,
                            durationMin: sale.durationMin,
                          });
                        }}
                      />
                    );
                  })}

                  {/* render dragged block when it has moved INTO this column */}
                  {drag &&
                    drag.dayIndex === dayIndex &&
                    !daySales.some((s) => s.id === drag.id) &&
                    (() => {
                      const sale = sales.find((s) => s.id === drag.id);
                      if (!sale) return null;
                      return (
                        <EventBlock
                          key={`ghost-${sale.id}`}
                          sale={sale}
                          dragging
                          style={{
                            top: minToY(drag.startMin),
                            height: Math.max(28, (drag.durationMin / 60) * hourPx - 2),
                            left: "2px",
                            right: "2px",
                          }}
                        />
                      );
                    })()}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
