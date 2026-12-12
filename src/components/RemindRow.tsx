"use client";

import Link from "next/link";
import { SendReminderButton } from "./SendReminderButton";
import { Avatar } from "./Avatar";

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
  return (
    <li data-testid="remind-row" className="space-y-3 rounded-2xl bg-card p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <Link href={`/members/${memberId}`} className="flex min-w-0 items-center gap-3 py-1">
          <Avatar name={name} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{name}</span>
            <span className="block truncate text-sm text-muted-foreground">{planLine}</span>
          </span>
        </Link>
        <span className="shrink-0 rounded-full bg-status-due-soon-bg px-2.5 py-1 text-xs font-semibold text-status-due-soon-fg">{reason}</span>
      </div>
      <p className="line-clamp-2 text-sm text-muted-foreground">{message}</p>
      <SendReminderButton memberId={memberId} subscriptionId={subscriptionId} trigger={trigger} url={url} />
    </li>
  );
}
