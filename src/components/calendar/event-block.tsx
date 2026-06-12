"use client";

import { Link2 } from "lucide-react";
import { Avatar } from "@/components/ui/misc";
import { STAGE_META } from "@/lib/domain";
import { formatTimeRange } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { SaleDTO } from "@/lib/types";

export function EventBlock({
  sale,
  style,
  dragging,
  onPointerDownMove,
  onPointerDownResize,
  onClick,
}: {
  sale: SaleDTO;
  style: React.CSSProperties;
  dragging?: boolean;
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
        backgroundColor: cancelled ? "var(--surface-2)" : meta.outline ? "var(--surface)" : meta.bg,
        borderColor: cancelled ? "var(--border)" : meta.outline ? meta.hex : `${meta.hex}55`,
        borderWidth: meta.outline ? 1.5 : 1,
      }}
      className={cn(
        "group absolute overflow-hidden rounded-md border px-1.5 py-1 text-left select-none",
        "transition-shadow duration-150",
        dragging
          ? "z-30 scale-[1.02] shadow-[0_8px_32px_-4px_rgba(0,0,0,0.18)] cursor-grabbing"
          : "cursor-pointer hover:z-50 hover:shadow-[0_4px_16px_-2px_rgba(0,0,0,0.16)]",
      )}
    >
      {/* left stage bar */}
      {!cancelled && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-[3px]"
          style={{ backgroundColor: meta.hex }}
        />
      )}
      <div className="pl-1.5" style={cancelled ? { opacity: 0.5 } : undefined}>
        <div className="tnum truncate text-[10px] leading-tight" style={{ color: meta.text, fontWeight: 600 }}>
          {formatTimeRange(sale.startsAt, sale.durationMin)}
        </div>
        <div
          className="truncate text-[12px] font-semibold leading-tight text-[var(--text-primary)]"
          style={cancelled ? { textDecoration: "line-through" } : undefined}
        >
          {sale.sellerName}
        </div>
        <div className="mt-0.5 flex items-center gap-1">
          <Avatar name={sale.pocName} size={13} />
          <span className="truncate text-[10px] text-[var(--text-secondary)]">{sale.pocName}</span>
          {sale.linkrunnerUrl && (
            <Link2 className="ml-auto size-3 shrink-0 text-[var(--success)]" strokeWidth={2} aria-label="Linkrunner set" />
          )}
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
