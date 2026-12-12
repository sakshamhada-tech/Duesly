"use client";

import { useRef, useState } from "react";
import { logReminder } from "@/app/(app)/remind/actions";
import { cn } from "@/lib/utils";

type Props = {
  memberId: string;
  subscriptionId: string;
  trigger: string;
  /** Server-built link, shown as the href so it can be inspected or long-pressed. */
  url: string;
  label?: string;
  className?: string;
  onSent?: () => void;
};

/** Logs the reminder, then opens WhatsApp: same tab on phones, a new tab on desktop. */
export function SendReminderButton({ memberId, subscriptionId, trigger, url, label = "Send", className, onSent }: Props) {
  const inFlight = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setError(null);
    try {
      const r = await logReminder({ memberId, subscriptionId, trigger });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      onSent?.();
      if (window.matchMedia("(min-width:1024px)").matches) window.open(r.url, "_blank", "noopener");
      else window.location.href = r.url;
    } catch {
      setError("We could not reach the server. Please try again.");
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onClick}
        aria-disabled={pending}
        className={cn(
          "flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground",
          pending && "pointer-events-none opacity-60",
          className,
        )}
      >
        {label}
      </a>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </>
  );
}
