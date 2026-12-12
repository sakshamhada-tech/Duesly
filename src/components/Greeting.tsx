"use client";

import { useSyncExternalStore } from "react";
import { greetingFor } from "@/lib/greeting";

const noopSubscribe = () => () => {};

/** Uses the device's time, so it renders nothing on the server (no guessed text, no hydration mismatch). */
export function Greeting({ className }: { className?: string }) {
  const text = useSyncExternalStore(noopSubscribe, () => greetingFor(new Date().getHours()), () => null);
  return <p className={className}>{text ?? " "}</p>;
}
