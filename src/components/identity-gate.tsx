"use client";

import { useCurrentUser } from "@/components/user-context";
import { ZoopLogo } from "@/components/zoop-logo";
import { Avatar } from "@/components/ui/misc";
import { OPERATORS } from "@/lib/domain";
import { cn } from "@/lib/utils";

/** Shown before the dashboard until the person says who they are. */
export function IdentityGate() {
  const { currentUser, ready, setCurrentUser } = useCurrentUser();
  if (!ready || currentUser) return null;

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center p-4"
      style={{ background: "linear-gradient(135deg, #fff7e0, #ffedd5 55%, #fef3c7)" }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#fcd34d] bg-white/80 p-8 shadow-[0_20px_60px_-20px_rgba(245,158,11,0.5)] backdrop-blur">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <ZoopLogo height={30} />
          <div>
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">Who&apos;s on?</h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">Pick yourself to see your prep tasks.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {OPERATORS.map((name) => (
            <button
              key={name}
              onClick={() => setCurrentUser(name)}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border border-[#fde68a] bg-white px-3 py-3 text-left text-sm font-medium text-[var(--text-primary)] transition-all",
                "hover:border-[#f59e0b] hover:bg-[#fffbeb] hover:shadow-sm active:scale-[0.98]",
              )}
            >
              <Avatar name={name} size={30} />
              {name}
            </button>
          ))}
        </div>

        <button
          onClick={() => setCurrentUser("Guest")}
          className="mt-3 w-full rounded-xl border border-dashed border-[#fbbf24] bg-transparent px-3 py-2.5 text-sm font-medium text-[#b45309] transition-colors hover:bg-[#fffbeb]"
        >
          Continue as Guest
        </button>
      </div>
    </div>
  );
}
