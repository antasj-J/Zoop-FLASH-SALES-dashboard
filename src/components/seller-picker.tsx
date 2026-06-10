"use client";

import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, Plus, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { SellerDTO } from "@/lib/types";

/** Searchable single-select seller picker (UI guidelines §6). Recents on top. */
export function SellerPicker({
  sellers,
  value,
  onChange,
  onCreateNew,
}: {
  sellers: SellerDTO[];
  value: string | null;
  onChange: (id: string) => void;
  onCreateNew?: (typedName: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  const selected = sellers.find((s) => s.id === value) ?? null;

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const list = ql
      ? sellers.filter((s) => s.name.toLowerCase().includes(ql))
      : [...sellers].sort((a, b) => {
          // recents/favorites: most lives done first, then name
          if (b.livesDone !== a.livesDone) return b.livesDone - a.livesDone;
          return a.name.localeCompare(b.name);
        });
    return list.slice(0, 50);
  }, [sellers, q]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex h-9 w-full items-center justify-between rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm",
            selected ? "text-[var(--text-primary)]" : "text-[var(--text-tertiary)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--zoop-yellow)]",
          )}
        >
          <span className="truncate">{selected ? selected.name : "Select a seller"}</span>
          <ChevronsUpDown className="size-4 shrink-0 text-[var(--text-tertiary)]" strokeWidth={1.75} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-3">
          <Search className="size-4 text-[var(--text-tertiary)]" strokeWidth={1.75} />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search sellers…"
            className="h-9 w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-tertiary)]"
          />
        </div>
        <div className="max-h-64 overflow-y-auto p-1">
          {filtered.length === 0 && (
            <div className="px-3 py-6 text-center text-sm text-[var(--text-tertiary)]">
              No sellers match.
            </div>
          )}
          {filtered.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                onChange(s.id);
                setOpen(false);
                setQ("");
              }}
              className="flex w-full items-center justify-between rounded-sm px-3 py-1.5 text-left text-sm hover:bg-[var(--surface-2)]"
            >
              <span className="truncate text-[var(--text-primary)]">{s.name}</span>
              <span className="flex items-center gap-2">
                {s.livesDone > 0 && (
                  <span className="tnum text-xs text-[var(--text-tertiary)]">
                    {s.livesDone} live{s.livesDone > 1 ? "s" : ""}
                  </span>
                )}
                {s.id === value && <Check className="size-4 text-[var(--text-primary)]" strokeWidth={1.75} />}
              </span>
            </button>
          ))}
        </div>
        {onCreateNew && (
          <button
            type="button"
            onClick={() => {
              onCreateNew(q.trim());
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 border-t border-[var(--border)] px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)]"
          >
            <Plus className="size-4" strokeWidth={1.75} />
            New seller{q.trim() ? ` "${q.trim()}"` : ""}
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
