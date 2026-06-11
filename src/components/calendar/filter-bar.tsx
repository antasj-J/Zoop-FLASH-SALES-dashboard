"use client";

import { useState } from "react";
import { ChevronDown, Check, X, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/misc";
import { SALE_STAGES, STAGE_META } from "@/lib/domain";
import { cn } from "@/lib/utils";
import type { UserDTO, SellerDTO } from "@/lib/types";
import type { CalendarParams } from "./use-calendar-params";

export function FilterBar({
  params,
  setParams,
  users,
  sellers,
}: {
  params: CalendarParams;
  setParams: (p: Partial<CalendarParams>) => void;
  users: UserDTO[];
  sellers: SellerDTO[];
}) {
  const operators = users;
  const [sellerQ, setSellerQ] = useState("");
  const toggle = (arr: string[], v: string) =>
    arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
  const selectedSeller = sellers.find((s) => s.id === params.seller);
  const filteredSellers = sellerQ
    ? sellers.filter((s) => s.name.toLowerCase().includes(sellerQ.toLowerCase()))
    : sellers;

  return (
    <div className="flex items-center gap-2">
      <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
        <Switch checked={params.mine} onCheckedChange={(v) => setParams({ mine: v })} />
        Just mine
      </label>

      {/* Seller filter */}
      <Popover>
        <PopoverTrigger asChild>
          <button
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm",
              selectedSeller
                ? "border-[var(--text-primary)] text-[var(--text-primary)]"
                : "border-[var(--border-strong)] text-[var(--text-secondary)]",
            )}
          >
            {selectedSeller ? selectedSeller.name : "Seller"}
            <ChevronDown className="size-3.5 text-[var(--text-tertiary)]" strokeWidth={1.75} />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-56 p-0">
          <div className="flex items-center gap-2 border-b border-[var(--border)] px-3">
            <Search className="size-4 text-[var(--text-tertiary)]" strokeWidth={1.75} />
            <input
              autoFocus
              value={sellerQ}
              onChange={(e) => setSellerQ(e.target.value)}
              placeholder="Search sellers…"
              className="h-9 w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-tertiary)]"
            />
          </div>
          <div className="max-h-64 overflow-y-auto p-1">
            {selectedSeller && (
              <button
                onClick={() => setParams({ seller: null })}
                className="flex w-full items-center gap-1.5 rounded-sm px-2 py-1.5 text-left text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-2)]"
              >
                <X className="size-3.5" strokeWidth={1.75} /> Clear
              </button>
            )}
            {filteredSellers.map((s) => (
              <Option
                key={s.id}
                label={s.name}
                checked={params.seller === s.id}
                onClick={() => setParams({ seller: params.seller === s.id ? null : s.id })}
              />
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <MultiSelect
        label="POC"
        count={params.poc.length}
        onClear={() => setParams({ poc: [] })}
      >
        {operators.map((u) => (
          <Option
            key={u.id}
            label={u.name}
            checked={params.poc.includes(u.id)}
            onClick={() => setParams({ poc: toggle(params.poc, u.id) })}
          />
        ))}
      </MultiSelect>

      <MultiSelect
        label="Stage"
        count={params.stage.length}
        onClear={() => setParams({ stage: [] })}
      >
        {SALE_STAGES.map((s) => (
          <Option
            key={s}
            label={STAGE_META[s].label}
            dot={STAGE_META[s].hex}
            checked={params.stage.includes(s)}
            onClick={() => setParams({ stage: toggle(params.stage, s) })}
          />
        ))}
      </MultiSelect>
    </div>
  );
}

function MultiSelect({
  label,
  count,
  onClear,
  children,
}: {
  label: string;
  count: number;
  onClear: () => void;
  children: React.ReactNode;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm",
            count > 0
              ? "border-[var(--text-primary)] text-[var(--text-primary)]"
              : "border-[var(--border-strong)] text-[var(--text-secondary)]",
          )}
        >
          {label}
          {count > 0 && (
            <span className="tnum rounded-full bg-[var(--surface-2)] px-1.5 text-xs">
              {count}
            </span>
          )}
          <ChevronDown className="size-3.5 text-[var(--text-tertiary)]" strokeWidth={1.75} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-52 p-1">
        {children}
        {count > 0 && (
          <button
            onClick={onClear}
            className="mt-1 flex w-full items-center gap-1.5 border-t border-[var(--border)] px-2 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="size-3.5" strokeWidth={1.75} /> Clear
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}

function Option({
  label,
  checked,
  dot,
  onClick,
}: {
  label: string;
  checked: boolean;
  dot?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm hover:bg-[var(--surface-2)]"
    >
      <span className="flex items-center gap-2 text-[var(--text-primary)]">
        {dot && <span className="size-2 rounded-full" style={{ backgroundColor: dot }} />}
        {label}
      </span>
      {checked && <Check className="size-4 text-[var(--text-primary)]" strokeWidth={1.75} />}
    </button>
  );
}
