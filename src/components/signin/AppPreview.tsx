import { Avatar } from "@/components/Avatar";

// An illustration of the Home screen for the laptop sign-in page: made-up members, not real data.
const NAV = ["Home", "Remind", "Members", "Attendance", "Settings"];
const TILES = [
  { label: "Overdue", value: "3", dot: "bg-status-overdue-dot" },
  { label: "Due soon", value: "4", dot: "bg-status-due-soon-dot" },
  { label: "Active", value: "82", dot: "bg-status-active-dot" },
  { label: "Collected", value: "₹1.8L", dot: "bg-saffron" },
];
const ROWS = [
  { name: "Rahul Sharma", plan: "Monthly · ends 15 Dec", status: "Due soon", pill: "bg-status-due-soon-bg text-status-due-soon-fg" },
  { name: "Priya Kulkarni", plan: "Quarterly · 3 days overdue", status: "Overdue", pill: "bg-status-overdue-bg text-status-overdue-fg" },
  { name: "Arjun Mehta", plan: "10-class pack · 2 left", status: "Active", pill: "bg-status-active-bg text-status-active-fg" },
];

/** A window-like preview of the app, anchored to the bottom of the laptop hero. */
export function AppPreview({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      data-testid="app-preview"
      className={`grid select-none grid-cols-[8.5rem_1fr] overflow-hidden rounded-t-2xl bg-background text-foreground shadow-[0_-12px_60px_rgb(0_0_0/0.45)] ring-1 ring-white/10 ${className}`}
    >
      <div className="space-y-1 border-r border-border bg-card px-2.5 py-4 text-xs">
        {NAV.map((n, i) => (
          <div key={n} className={i === 0 ? "rounded-lg bg-accent px-2.5 py-1.5 font-semibold text-accent-text" : "px-2.5 py-1.5 text-muted-foreground"}>
            {n}
          </div>
        ))}
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between rounded-xl bg-gradient-to-br from-brand to-brand-2 px-4 py-3 text-white">
          <div>
            <div className="text-[0.7rem] text-white/80">Remind today</div>
            <div className="text-2xl font-bold tabular-nums">6</div>
          </div>
          <span className="rounded-full bg-saffron px-3 py-1 text-[0.7rem] font-bold text-saffron-foreground">Send reminders</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {TILES.map((t) => (
            <div key={t.label} className="rounded-xl bg-card px-3 py-2 shadow-card">
              <div className="flex items-center gap-1.5 text-[0.65rem] text-muted-foreground">
                <span className={`size-1.5 rounded-full ${t.dot}`} />
                {t.label}
              </div>
              <div className="text-lg font-bold tabular-nums">{t.value}</div>
            </div>
          ))}
        </div>
        <div className="space-y-1.5">
          {ROWS.map((r) => (
            <div key={r.name} className="flex items-center gap-2.5 rounded-xl bg-card px-3 py-2 shadow-card">
              <Avatar name={r.name} size={28} />
              <div className="min-w-0 flex-1 text-xs">
                <div className="font-semibold">{r.name}</div>
                <div className="text-[0.65rem] text-muted-foreground">{r.plan}</div>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[0.65rem] font-semibold ${r.pill}`}>{r.status}</span>
              <span className="rounded-full bg-whatsapp px-2.5 py-1 text-[0.65rem] font-bold text-whatsapp-foreground">WhatsApp</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A WhatsApp-style message bubble showing the kind of reminder the app sends. */
export function WhatsAppPreview({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      data-testid="whatsapp-preview"
      className={`w-64 rounded-2xl rounded-br-sm bg-[#dcf8c6] px-3.5 py-2.5 text-[0.8rem] leading-snug text-[#111b21] shadow-[0_14px_36px_rgb(0_0_0/0.4)] ${className}`}
    >
      Hi Rahul 👋 your Monthly plan at Iron Temple Gym ends on 15 Dec. Renew anytime: ₹1,500 via UPI.
      <div className="mt-1 text-right text-[0.65rem] text-[#111b21]/55">10:02 ✓✓</div>
    </div>
  );
}
