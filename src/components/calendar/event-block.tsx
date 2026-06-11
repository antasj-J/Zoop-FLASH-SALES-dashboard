"use client";

import { AlertTriangle } from "lucide-react";
import { Avatar } from "@/components/ui/misc";
import { STAGE_META } from "@/lib/domain";
import { formatTimeRange } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { SaleDTO } from "@/lib/types";

export function EventBlock({
  sale,
  style,
  dragging,
  translucent,
  onPointerDownMove,
  onPointerDownResize,
  onClick,
}: {
  sale: SaleDTO;
  style: React.CSSProperties;
  dragging?: boolean;
  translucent?: boolean;
  onPointerDownMove?: (e: React.PointerEvent) => void;
  onPointerDownResize?: (e: React.PointerEvent) => void;
  onClick?: () => void;
}) {
  const meta = STAGE_META[sale.stage];
  const cancelled = sale.stage === "cancelled";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick?.(); } }}
      onPointerDown={onPointerDownMove}
      style={{
        ...style,
        backgroundColor: cancelled ? "var(--surface-2)" : meta.bg,
        borderColor: cancelled ? "var(--border)" : `${meta.hex}40`,
      }}
      className={cn(
        "group absolute overflow-hidden rounded-lg border px-2 py-1.5 text-left select-none backdrop-blur-[1px]",
        "transition-all duration-150",
        dragging
          ? "z-30 scale-[1.02] shadow-[0_8px_32px_-4px_rgba(0,0,0,0.18)] cursor-grabbing"
          : "cursor-pointer hover:z-50 hover:shadow-[0_4px_16px_-2px_rgba(0,0,0,0.16)] hover:!opacity-100",
        // overlapping cards sit translucent so the ones beneath stay legible
        translucent && !dragging && "opacity-90",
        sale.hasClash && "ring-2 ring-[var(--danger)] ring-offset-1",
      )}
    >
      {/* left stage bar */}
      {!cancelled && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-[3px] rounded-l-lg"
          style={{ backgroundColor: meta.hex }}
        />
      )}
      {sale.hasClash && (
        <AlertTriangle
          className="absolute right-1.5 top-1.5 size-3.5"
          style={{ color: "var(--danger)" }}
          strokeWidth={2}
          aria-label="Clash"
        />
      )}
      <div className="pl-2" style={cancelled ? { opacity: 0.45 } : undefined}>
        <div className="tnum text-[11px] leading-tight" style={{ color: meta.hex, fontWeight: 500 }}>
          {formatTimeRange(sale.startsAt, sale.durationMin)}
        </div>
        <div
          className="mt-0.5 truncate text-[13px] font-semibold leading-tight text-[var(--text-primary)]"
          style={cancelled ? { textDecoration: "line-through" } : undefined}
        >
          {sale.sellerName}
        </div>
        <div className="mt-1 flex items-center gap-1">
          <Avatar name={sale.pocName} size={14} />
          <span className="truncate text-[11px] text-[var(--text-secondary)]">{sale.pocName}</span>
        </div>
      </div>

      {onPointerDownResize && !cancelled && (
        <span
          onPointerDown={(e) => { e.stopPropagation(); onPointerDownResize(e); }}
          className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize opacity-0 group-hover:opacity-100"
          aria-hidden
        />
      )}
    </div>
  );
}
