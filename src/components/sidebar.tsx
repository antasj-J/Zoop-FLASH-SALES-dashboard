"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, LayoutList, Trophy, KanbanSquare, BarChart3 } from "lucide-react";
import { ZoopLogo } from "@/components/zoop-logo";
import { Avatar } from "@/components/ui/misc";
import { useCurrentUser } from "@/components/user-context";
import { OPERATORS, type Operator } from "@/lib/domain";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/",            label: "Calendar",    icon: Calendar,     color: "#3b82f6" },
  { href: "/tracker",     label: "Tracker",     icon: LayoutList,   color: "#6366f1" },
  { href: "/performance", label: "Performance", icon: BarChart3,    color: "#059669" },
  { href: "/scoreboard",  label: "Scoreboard",  icon: Trophy,       color: "#f59e0b" },
  { href: "/pipeline",    label: "Pipeline",    icon: KanbanSquare, color: "#8b5cf6" },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  const { currentUser, setCurrentUser } = useCurrentUser();

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface-2)]">
      <div className="flex h-14 items-center px-5">
        <ZoopLogo height={24} />
      </div>

      <nav className="flex-1 space-y-0.5 px-3 py-2">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-all duration-150",
                active
                  ? "bg-[var(--surface)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]",
              )}
            >
              <Icon className="size-4" strokeWidth={1.75} style={{ color: item.color }} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User selector — no auth needed, just pick who you are */}
      <div className="border-t border-[var(--border)] p-3">
        <p className="mb-1.5 px-2 text-[10px] font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
          I&apos;m
        </p>
        <div className="grid grid-cols-2 gap-1">
          {OPERATORS.map((name) => (
            <button
              key={name}
              onClick={() => setCurrentUser(name as Operator)}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-all duration-100",
                currentUser === name
                  ? "bg-[var(--zoop-yellow)] text-[var(--zoop-black)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]",
              )}
            >
              <Avatar name={name} size={18} />
              {name}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
