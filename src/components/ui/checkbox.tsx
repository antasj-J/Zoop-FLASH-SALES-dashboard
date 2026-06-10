"use client";

import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      "peer size-4 shrink-0 rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface)]",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--zoop-yellow)]",
      "data-[state=checked]:bg-[var(--text-primary)] data-[state=checked]:border-[var(--text-primary)] data-[state=checked]:text-white",
      "disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer transition-colors",
      className,
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator className="flex items-center justify-center">
      <Check className="size-3" strokeWidth={2.5} />
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
));
Checkbox.displayName = "Checkbox";
