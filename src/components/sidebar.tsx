"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Calendar, LayoutList, Store, KanbanSquare, BarChart3, Settings } from "lucide-react";
import { Avatar } from "@/components/ui/misc";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCurrentUser } from "@/components/user-context";
import { OPERATORS, type Operator } from "@/lib/domain";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/",            label: "Calendar",    icon: Calendar,     color: "#3b82f6" },
  { href: "/tracker",     label: "Tracker",     icon: LayoutList,   color: "#6366f1" },
  { href: "/performance", label: "Performance", icon: BarChart3,    color: "#059669" },
  { href: "/sellers",     label: "Sellers",     icon: Store,        color: "#f59e0b" },
  { href: "/pipeline",    label: "Pipeline",    icon: KanbanSquare, color: "#8b5cf6" },
  { href: "/admin",       label: "Settings",    icon: Settings,     color: "#52525b" },
] as const;

/** Compact 60px icon rail (TradingView-style) so the calendar gets the room. */
export function Sidebar() {
  const pathname = usePathname();
  const { currentUser, setCurrentUser, signOut } = useCurrentUser();
  const [open, setOpen] = useState(false);
  const me = currentUser ?? "Guest";

  return (
    <aside className="flex h-full w-[60px] shrink-0 flex-col items-center border-r border-[var(--border)] bg-[var(--surface-2)] py-3">
      {/* Logo mark — the play triangle */}
      <Link href="/" className="mb-4 flex size-9 items-center justify-center rounded-lg bg-[var(--zoop-yellow)]">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-label="Zoop">
          <path d="M4 3 L13 8 L4 13 Z" fill="var(--zoop-black)" />
        </svg>
      </Link>

      <nav className="flex flex-1 flex-col items-center gap-1.5">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Tooltip key={item.href}>
              <TooltipTrigger asChild>
                <Link
                  href={item.href}
                  className={cn(
                    "flex size-10 items-center justify-center rounded-lg transition-all duration-150",
                    active
                      ? "bg-[var(--surface)] shadow-sm"
                      : "hover:bg-[var(--surface)]",
                  )}
                >
                  <Icon
                    className="size-5"
                    strokeWidth={1.75}
                    style={{ color: active ? item.color : "var(--text-tertiary)" }}
                  />
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          );
        })}
      </nav>

      {/* User selector */}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            className="rounded-full ring-2 ring-[var(--zoop-yellow)] ring-offset-2 ring-offset-[var(--surface-2)]"
            aria-label={`Acting as ${me}`}
          >
            <Avatar name={me} size={32} />
          </button>
        </PopoverTrigger>
        <PopoverContent side="right" align="end" className="w-44 p-1">
          <p className="px-2 py-1.5 text-[10px] font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
            I&apos;m
          </p>
          {OPERATORS.map((name) => (
            <button
              key={name}
              onClick={() => { setCurrentUser(name as Operator); setOpen(false); }}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium transition-colors",
                currentUser === name
                  ? "bg-[var(--zoop-yellow)] text-[var(--zoop-black)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-2)]",
              )}
            >
              <Avatar name={name} size={20} />
              {name}
            </button>
          ))}
          <button
            onClick={() => { signOut(); setOpen(false); }}
            className="mt-1 w-full rounded-md border-t border-[var(--border)] px-2 py-1.5 text-left text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-2)]"
          >
            Switch person…
          </button>
        </PopoverContent>
      </Popover>
    </aside>
  );
}
