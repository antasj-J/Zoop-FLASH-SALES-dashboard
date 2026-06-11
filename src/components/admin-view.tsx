"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { UserPlus, Upload } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar } from "@/components/ui/misc";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useEffect } from "react";
import { useUsers } from "@/hooks/queries";
import { setSetting } from "@/server/actions";
import type { UserDTO } from "@/lib/types";

// Simple user list — no auth/roles needed since the app is open access.
export function AdminView({ initialUsers }: { initialUsers: UserDTO[] }) {
  const qc = useQueryClient();
  const { data: users = [] } = useUsers(initialUsers);
  const [adding, setAdding] = useState(false);

  return (
    <>
      <PageHeader
        title="Team"
        actions={
          <>
            <Button variant="secondary" asChild>
              <Link href="/admin/import">
                <Upload className="size-4" strokeWidth={1.75} /> Import CSV
              </Link>
            </Button>
            <Button variant="primary" onClick={() => setAdding(true)}>
              <UserPlus className="size-4" strokeWidth={1.75} /> Add member
            </Button>
          </>
        }
      />
      <div className="min-h-0 flex-1 space-y-6 overflow-auto p-6">
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-2)] text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]">
                <th className="px-4 py-3 text-left">Name</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.name} size={32} />
                      <span className="font-medium text-[var(--text-primary)]">{u.name}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <LogoSetting />
      </div>
      <AddMemberModal open={adding} onOpenChange={setAdding} onSaved={() => qc.invalidateQueries({ queryKey: ["users"] })} />
    </>
  );
}

/** Zoop logo PNG — stored once, used by the WhatsApp poster generator. */
function LogoSetting() {
  const [logo, setLogo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/settings?key=zoop_logo_b64").then((r) => r.json()).then((d) => setLogo(d.value ?? null));
  }, []);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = async (ev) => {
      const url = ev.target?.result as string;
      const raw = url.split(",")[1]; // store raw base64 (no prefix) for the worker
      setBusy(true);
      try { await setSetting("zoop_logo_b64", raw); setLogo(raw); }
      finally { setBusy(false); }
    };
    rd.readAsDataURL(f);
  }

  return (
    <div className="max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <h3 className="mb-1 text-sm font-semibold text-[var(--text-primary)]">Zoop logo (for WhatsApp posters)</h3>
      <p className="mb-3 text-xs text-[var(--text-secondary)]">
        Upload the Zoop logo PNG once. It&apos;s baked into the seller WhatsApp banners. Without it, only the app banner is generated.
      </p>
      {logo && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={`data:image/png;base64,${logo}`} alt="Zoop logo" className="mb-3 max-h-12 rounded-md bg-[var(--surface-2)] p-1" />
      )}
      <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-[var(--border-strong)] px-3 py-2 text-xs text-[var(--text-secondary)] hover:border-[var(--blue)]">
        {busy ? "Saving…" : logo ? "Replace logo PNG" : "Upload logo PNG"}
        <input type="file" accept="image/png" className="hidden" onChange={onFile} />
      </label>
    </div>
  );
}

function AddMemberModal({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (v: boolean) => void; onSaved: () => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      onSaved();
      onOpenChange(false);
      setName("");
    } finally { setBusy(false); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add team member</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pooja" required />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={busy}>Add</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
