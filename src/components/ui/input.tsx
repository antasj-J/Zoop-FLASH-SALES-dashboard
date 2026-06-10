"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "h-9 w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--zoop-yellow)]",
      "disabled:bg-[var(--surface-2)] disabled:text-[var(--text-tertiary)] disabled:cursor-not-allowed",
      "tnum",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "min-h-[72px] w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--zoop-yellow)]",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
