"use client";

import { useEffect, useState } from "react";

/* eslint-disable @next/next/no-img-element */

/** Pikachu used as the loading indicator (a gentle bounce instead of a spinner). */
export function PikachuSpinner({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <img
      src="/icon.jpg"
      alt="loading"
      width={size}
      height={size}
      className={className}
      style={{ animation: "pika-bounce 0.9s ease-in-out infinite", display: "inline-block" }}
    />
  );
}

/** Fire a quick Pikachu "pop" anywhere a save just happened. */
export function popPikachu() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("pikachu-pop"));
}

/** Mounted once globally; shows Pikachu for a beat whenever popPikachu() fires. */
export function PikachuToaster() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const onPop = () => {
      setShow(true);
      clearTimeout(t);
      t = setTimeout(() => setShow(false), 750);
    };
    window.addEventListener("pikachu-pop", onPop);
    return () => { window.removeEventListener("pikachu-pop", onPop); clearTimeout(t); };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed bottom-5 right-5 z-[200]"
      style={{
        transition: "transform .18s cubic-bezier(.16,1,.3,1), opacity .18s",
        transform: show ? "scale(1) translateY(0)" : "scale(.4) translateY(12px)",
        opacity: show ? 1 : 0,
      }}
    >
      <div className="flex items-center gap-2 rounded-full border border-[var(--zoop-yellow)] bg-[var(--surface)] py-1.5 pl-1.5 pr-3 shadow-[var(--shadow-overlay)]">
        <img src="/icon.jpg" alt="" width={26} height={26} style={{ animation: "pika-bounce .6s ease" }} />
        <span className="text-xs font-medium text-[var(--text-primary)]">Saved</span>
      </div>
    </div>
  );
}
