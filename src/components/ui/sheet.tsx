"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Right-slide drawer — 480px, full height (UI guidelines §5). */
export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

export const SheetContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & { width?: number }
>(({ className, children, width = 480, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/30 data-[state=open]:animate-[overlay-in_150ms_ease-out]" />
    <DialogPrimitive.Content
      ref={ref}
      style={{ width }}
      className={cn(
        "fixed inset-y-0 right-0 z-50 flex h-full max-w-[92vw] flex-col bg-[var(--surface)] shadow-[var(--shadow-overlay)]",
        "data-[state=open]:animate-[drawer-in_200ms_var(--ease-out)] focus:outline-none",
        className,
      )}
      {...props}
    >
      <DialogPrimitive.Close
        aria-label="Close"
        className="absolute right-4 top-4 z-10 rounded-sm text-[var(--text-tertiary)] hover:text-[var(--text-primary)] focus:outline-none"
      >
        <X className="size-4" strokeWidth={1.75} />
      </DialogPrimitive.Close>
      {children}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
));
SheetContent.displayName = "SheetContent";

/** Visually-hidden title for a11y when the drawer renders its own header. */
export const SheetTitle = DialogPrimitive.Title;
export const SheetDescription = DialogPrimitive.Description;
