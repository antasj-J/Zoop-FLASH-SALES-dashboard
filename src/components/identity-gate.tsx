"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useCurrentUser } from "@/components/user-context";
import { ZoopLogo } from "@/components/zoop-logo";
import { Avatar } from "@/components/ui/misc";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { OPERATORS } from "@/lib/domain";
import { isPasswordSet, verifyTeamPassword } from "@/server/actions";
import { cn } from "@/lib/utils";

export function IdentityGate() {
  const { currentUser, ready, setCurrentUser } = useCurrentUser();
  const [pwRequired, setPwRequired] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [pending, setPending] = useState<string | null>(null); // chosen person, awaiting password
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setAuthed(localStorage.getItem("zoop_authed") === "1");
    isPasswordSet().then(setPwRequired);
  }, []);

  if (!ready || currentUser) return null;

  function pick(person: string) {
    if (!pwRequired || authed) { setCurrentUser(person); return; }
    setPending(person);
    setErr(null);
    setPw("");
  }

  async function submitPw(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const ok = await verifyTeamPassword(pw);
    setBusy(false);
    if (!ok) { setErr("Wrong password."); return; }
    localStorage.setItem("zoop_authed", "1");
    setCurrentUser(pending!);
  }

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center p-4"
      style={{ background: "linear-gradient(135deg, #fff7e0, #ffedd5 55%, #fef3c7)" }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#fcd34d] bg-white/80 p-8 shadow-[0_20px_60px_-20px_rgba(245,158,11,0.5)] backdrop-blur">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <ZoopLogo height={30} />
          {!pending ? (
            <div>
              <h1 className="text-xl font-semibold text-[var(--text-primary)]">Who&apos;s on?</h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">Pick yourself to see your prep tasks.</p>
            </div>
          ) : (
            <div>
              <h1 className="text-xl font-semibold text-[var(--text-primary)]">Hi {pending} 👋</h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">Enter the team password to continue.</p>
            </div>
          )}
        </div>

        {!pending ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              {OPERATORS.map((name) => (
                <button
                  key={name}
                  onClick={() => pick(name)}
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
              onClick={() => pick("Guest")}
              className="mt-3 w-full rounded-xl border border-dashed border-[#fbbf24] bg-transparent px-3 py-2.5 text-sm font-medium text-[#b45309] transition-colors hover:bg-[#fffbeb]"
            >
              Continue as Guest
            </button>
          </>
        ) : (
          <form onSubmit={submitPw} className="space-y-3">
            <Input
              autoFocus
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="Team password"
              className="h-10 text-center"
            />
            {err && <p className="text-center text-sm text-[var(--danger)]">{err}</p>}
            <Button type="submit" variant="primary" className="w-full" disabled={busy}>
              {busy && <Loader2 className="size-4 animate-spin" />} Enter
            </Button>
            <button
              type="button"
              onClick={() => setPending(null)}
              className="flex w-full items-center justify-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="size-3.5" strokeWidth={1.75} /> Back
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
