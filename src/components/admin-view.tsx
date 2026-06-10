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
import { useUsers } from "@/hooks/queries";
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
      <div className="min-h-0 flex-1 overflow-auto p-6">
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
      </div>
      <AddMemberModal open={adding} onOpenChange={setAdding} onSaved={() => qc.invalidateQueries({ queryKey: ["users"] })} />
    </>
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
