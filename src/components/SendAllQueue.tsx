"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { SendReminderButton } from "./SendReminderButton";
import { Avatar } from "./Avatar";
import { queueState } from "@/domain/sendAll";
import { useT } from "@/i18n/client";
import { useAccountId } from "@/components/account/AccountContext";

export type QueueItem = {
  memberId: string;
  name: string;
  planLine: string;
  reason: string;
  subscriptionId: string;
  trigger: string;
  message: string;
  url: string;
};

type Run = { done: string[]; sent: number; skipped: number };

// The run lives in sessionStorage so it survives the page reloading after a trip to WhatsApp.
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function writeRun(key: string, run: Run | null) {
  if (run) sessionStorage.setItem(key, JSON.stringify(run));
  else sessionStorage.removeItem(key);
  listeners.forEach((fn) => fn());
}
function parseRun(raw: string | null): Run | null {
  if (!raw) return null;
  try {
    const r = JSON.parse(raw) as Run;
    return Array.isArray(r.done) ? r : null;
  } catch {
    return null;
  }
}

const btn = "flex min-h-11 items-center justify-center rounded-xl border bg-card px-4 text-sm font-medium shadow-card";

/** "Send all": walks through every due member, one Send tap each. Shows `children` (the list) when idle. */
export function SendAllQueue({ items, day, children }: { items: QueueItem[]; day: string; children: ReactNode }) {
  const t = useT();
  const router = useRouter();
  const account = useAccountId();
  const key = `duesly:sendAll:${account}:${day}`;
  const raw = useSyncExternalStore(subscribe, () => sessionStorage.getItem(key), () => null);
  const run = parseRun(raw);
  const [result, setResult] = useState<{ id: string; kind: "sent" | "already" | "noLongerDue" } | null>(null);
  const panel = useRef<HTMLElement>(null);
  const currentId = run ? queueState(items.map((i) => i.memberId), run.done).current : undefined;
  // Bring the panel to the top of the screen for each member, clear of the bottom nav and + button.
  useEffect(() => {
    if (currentId !== undefined) panel.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [currentId]);

  if (!run) {
    return (
      <>
        {items.length >= 2 && (
          <button
            type="button"
            onClick={() => writeRun(key, { done: [], sent: 0, skipped: 0 })}
            className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-whatsapp px-4 font-semibold text-whatsapp-foreground shadow-card"
          >
            {t("remind.sendAll.button", { count: items.length })}
          </button>
        )}
        {children}
      </>
    );
  }

  const { current, position, total } = queueState(
    items.map((i) => i.memberId),
    run.done,
  );
  const item = items.find((i) => i.memberId === current);
  const finish = () => {
    writeRun(key, null);
    setResult(null);
    router.refresh();
  };
  const advance = (id: string, outcome: "sent" | "skipped") =>
    writeRun(key, {
      done: [...run.done, id],
      sent: run.sent + (outcome === "sent" ? 1 : 0),
      skipped: run.skipped + (outcome === "skipped" ? 1 : 0),
    });

  return (
    <section ref={panel} aria-label={t("remind.sendAll.title")} className="scroll-mt-20 space-y-4 rounded-2xl border-2 border-whatsapp/60 bg-card p-4 shadow-card">
      {item ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">{t("remind.sendAll.progress", { position, total })}</p>
            <button type="button" onClick={finish} className="min-h-11 px-2 text-sm text-muted-foreground underline">
              {t("remind.sendAll.stop")}
            </button>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className="h-full rounded-full bg-whatsapp transition-[width] duration-300" style={{ width: `${((position - 1) / total) * 100}%` }} />
          </div>
          <p className="text-xs text-muted-foreground">{t("remind.sendAll.hint")}</p>
          <div className="flex items-center gap-3">
            <Avatar name={item.name} />
            <div className="min-w-0">
              <h2 className="truncate font-semibold">{item.name}</h2>
              <p className="truncate text-sm text-muted-foreground">
                {[item.reason, item.planLine].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <p className="rounded-xl bg-muted/60 p-3 text-sm whitespace-pre-line">{item.message}</p>
          <SendReminderButton
            key={item.memberId}
            memberId={item.memberId}
            subscriptionId={item.subscriptionId}
            trigger={item.trigger}
            url={item.url}
            label={t("remind.sendAll.sendTo", { name: item.name.split(" ")[0] })}
            className="min-h-12 text-base"
            onResult={(kind) => {
              if (kind === "sent") advance(item.memberId, "sent");
              else setResult({ id: item.memberId, kind });
            }}
          />
          <button type="button" onClick={() => advance(item.memberId, "skipped")} className={`${btn} w-full`}>
            {result?.id === item.memberId ? t("remind.sendAll.next") : t("remind.sendAll.skip")}
          </button>
        </>
      ) : (
        <>
          <p role="status" className="font-semibold">
            {t("remind.sendAll.done", { sent: run.sent, skipped: run.skipped })}
          </p>
          <button type="button" onClick={finish} className={`${btn} w-full`}>
            {t("remind.sendAll.close")}
          </button>
        </>
      )}
    </section>
  );
}
