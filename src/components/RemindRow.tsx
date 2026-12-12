"use client";

import { useState } from "react";
import Link from "next/link";
import { SendReminderButton } from "./SendReminderButton";

export type RemindRowProps = {
  memberId: string;
  name: string;
  planLine: string;
  reason: string;
  subscriptionId: string;
  trigger: string;
  message: string;
  url: string;
};

export function RemindRow({ memberId, name, planLine, reason, subscriptionId, trigger, message, url }: RemindRowProps) {
  const [sent, setSent] = useState(false);
  return (
    <li data-testid="remind-row" className="space-y-2 rounded-xl border p-3">
      <div className="flex items-start justify-between gap-3">
        <Link href={`/members/${memberId}`} className="min-w-0 py-1">
          <span className="block truncate font-medium">{name}</span>
          <span className="block truncate text-sm text-muted-foreground">{planLine}</span>
        </Link>
        <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">{reason}</span>
      </div>
      <p className="line-clamp-2 text-sm text-muted-foreground">{message}</p>
      {sent ? (
        <p role="status" className="flex min-h-11 items-center text-sm font-medium text-green-800">
          Sent
        </p>
      ) : (
        <SendReminderButton memberId={memberId} subscriptionId={subscriptionId} trigger={trigger} url={url} onSent={() => setSent(true)} />
      )}
    </li>
  );
}
