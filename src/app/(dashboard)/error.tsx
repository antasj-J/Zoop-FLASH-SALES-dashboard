"use client";

import { useState } from "react";
import { AlertTriangle, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const id = error.digest ?? "unknown";
  return (
    <div className="flex h-full items-center justify-center">
      <div className="flex max-w-[360px] flex-col items-center text-center">
        <AlertTriangle className="mb-3 size-6 text-[var(--danger)]" strokeWidth={1.75} />
        <p className="mb-4 text-sm text-[var(--text-secondary)]">
          Something went wrong loading this view.
        </p>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={reset}>
            Retry
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              navigator.clipboard.writeText(id);
              setCopied(true);
            }}
          >
            <Copy className="size-4" strokeWidth={1.75} />
            {copied ? "Copied" : `Error ${id.slice(0, 8)}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
