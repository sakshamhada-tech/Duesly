"use client";

import { useSyncExternalStore } from "react";
import { greetingFor } from "@/lib/greeting";
import { useT } from "@/i18n/client";

const noopSubscribe = () => () => {};

/** Uses the device's time, so it renders nothing on the server (no guessed text, no hydration mismatch). */
export function Greeting({ className }: { className?: string }) {
  const t = useT();
  const part = useSyncExternalStore(noopSubscribe, () => greetingFor(new Date().getHours()), () => null);
  return <p className={className}>{part ? t(`home.greeting.${part}`) : " "}</p>;
}
