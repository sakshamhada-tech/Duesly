"use client";

import { useRef, useState } from "react";
import { logReminder } from "@/app/(app)/remind/actions";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";

type Props = {
  memberId: string;
  subscriptionId: string;
  trigger: string;
  /** Server-built link, used as the href so it can be inspected or long-pressed. */
  url: string;
  label?: string;
  className?: string;
  /** Called once the reminder is logged (or found already sent / not needed), before WhatsApp opens. */
  onResult?: (kind: "sent" | "already" | "noLongerDue") => void;
};

type State =
  | { kind: "idle" }
  | { kind: "sent"; url: string; blocked: boolean }
  | { kind: "already"; url: string }
  | { kind: "noLongerDue"; url: string };

const linkBtn = "flex min-h-11 items-center justify-center rounded-xl border bg-card px-4 text-sm font-medium shadow-card";

/**
 * Logs the reminder, then opens WhatsApp. On desktop a blank tab is opened synchronously in the click
 * (so popup blockers allow it) and pointed at WhatsApp once the log is saved.
 */
export function SendReminderButton({ memberId, subscriptionId, trigger, url, label, className, onResult }: Props) {
  const t = useT();
  const inFlight = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<State>({ kind: "idle" });

  async function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setError(null);
    const desktop = window.matchMedia("(min-width:1024px)").matches;
    const w = desktop ? window.open("", "_blank") : null;
    try {
      const r = await logReminder({ memberId, subscriptionId, trigger });
      if (!r.ok) {
        w?.close();
        setError(r.error);
        return;
      }
      if (r.noLongerDue) {
        w?.close();
        setState({ kind: "noLongerDue", url: r.url });
        onResult?.("noLongerDue");
        return;
      }
      if (r.alreadySent) {
        w?.close();
        setState({ kind: "already", url: r.url });
        onResult?.("already");
        return;
      }
      onResult?.("sent");
      if (desktop) {
        if (w) {
          w.opener = null;
          w.location.href = r.url;
          setState({ kind: "sent", url: r.url, blocked: false });
        } else setState({ kind: "sent", url: r.url, blocked: true });
      } else {
        setState({ kind: "sent", url: r.url, blocked: false });
        window.location.href = r.url;
      }
    } catch {
      w?.close();
      setError(t("errors.network"));
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  if (state.kind === "sent") {
    return (
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-sm font-semibold text-status-active-fg">
          {t("remind.button.sent")}
        </p>
        <a href={state.url} target="_blank" rel="noopener noreferrer" className={cn(linkBtn, state.blocked && "border-transparent bg-whatsapp text-whatsapp-foreground")}>
          {state.blocked ? t("remind.button.openWhatsApp") : t("remind.button.openAgain")}
        </a>
      </div>
    );
  }
  if (state.kind === "noLongerDue") {
    return (
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-sm font-medium">
          {t("remind.button.noLongerDue")}
        </p>
        <a href={state.url} target="_blank" rel="noopener noreferrer" className={linkBtn}>
          {t("remind.button.openChat")}
        </a>
      </div>
    );
  }
  if (state.kind === "already") {
    return (
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-sm font-medium">
          {t("remind.button.alreadySent")}
        </p>
        <a href={state.url} target="_blank" rel="noopener noreferrer" className={linkBtn}>
          {t("remind.button.sendAgain")}
        </a>
      </div>
    );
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
          "flex min-h-11 items-center justify-center rounded-xl bg-whatsapp px-4 text-sm font-semibold text-whatsapp-foreground shadow-card",
          pending && "pointer-events-none opacity-60",
          className,
        )}
      >
        {label ?? t("remind.button.send")}
      </a>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}
