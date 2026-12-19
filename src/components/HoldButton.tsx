"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A destructive button that fires only after being pressed and held for 3 seconds
 * (mouse, touch, or Space/Enter). A red fill sweeps across while held; letting go early drains it.
 */
const MS = 3000; // matches duration-[3000ms] on the fill

export function HoldButton({
  onComplete,
  label,
  hint,
  holdingHint,
}: {
  onComplete: () => void;
  label: ReactNode;
  hint: string;
  holdingHint: string;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function start() {
    if (timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      navigator.vibrate?.(40);
      onComplete();
    }, MS);
  }
  function cancel() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  }
  useEffect(() => cancel, []);

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        if (e.button === 0) start();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") cancel();
      }}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
      className="relative [-webkit-touch-callout:none] flex min-h-12 w-full select-none items-center justify-between gap-3 overflow-hidden rounded-2xl border-2 border-destructive bg-card px-4 font-medium text-destructive shadow-card outline-none touch-manipulation focus-visible:ring-3 focus-visible:ring-destructive/40"
    >
      <span
        aria-hidden
        className={`absolute inset-0 origin-left bg-destructive/30 transition-transform ${
          holding ? "scale-x-100 duration-[3000ms] ease-linear" : "scale-x-0 duration-200 ease-out"
        }`}
      />
      <span className="relative">{label}</span>
      <span className={`relative text-xs ${holding ? "font-semibold" : "font-normal text-muted-foreground"}`}>
        {holding ? holdingHint : hint}
      </span>
    </button>
  );
}
