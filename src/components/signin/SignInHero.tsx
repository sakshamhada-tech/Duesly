import Link from "next/link";
import { Check, Lock, Sparkles } from "lucide-react";
import { APP_NAME } from "@/lib/brand";
import { LogoMark } from "@/components/LogoMark";

const BENEFITS = [
  "See who is overdue or ending soon, at a glance",
  "Send reminders on WhatsApp in one tap",
  "Record payments, class packs and attendance",
];

export type SignInSurface = "phone" | "desktop";

/**
 * The sign-in pitch shared by the landing page and /login (design spec: "Sign-in page and landing page").
 * Phone: one navy page. Laptop (lg+): navy story on the left, a sign-in card on the right.
 * `actions` renders the Google button (and any alerts) for each surface; only one surface is visible at a time.
 */
export function SignInHero({
  actions,
  footer,
}: {
  actions: (surface: SignInSurface) => React.ReactNode;
  /** Rendered once, below the sign-in (phone) or under the card (laptop). Used for the development-only form. */
  footer?: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-1 flex-col lg:grid lg:grid-cols-[55fr_45fr] lg:grid-rows-[1fr_auto]">
      <section className="relative isolate flex flex-1 flex-col overflow-hidden lg:row-span-2 bg-[radial-gradient(120%_70%_at_50%_0%,#2c3a66_0%,#141a30_55%,#0b0e18_100%)] px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[calc(1.75rem+env(safe-area-inset-top))] text-[#eceef5] lg:justify-center lg:bg-[radial-gradient(120%_90%_at_0%_0%,#2c3a66_0%,#141a30_55%,#0b0e18_100%)] lg:px-14 lg:py-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-16 -z-10 size-64 rounded-full bg-[radial-gradient(circle,rgb(245_158_11/0.35),transparent_70%)] lg:-top-24 lg:right-0 lg:size-80"
        />
        <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight lg:absolute lg:left-14 lg:top-8">
          <LogoMark size={32} />
          {APP_NAME}
        </div>

        <div className="mx-auto w-full max-w-md lg:mx-0">
          <h1 className="mt-10 text-[1.75rem] font-bold leading-[1.15] tracking-tight lg:mt-0 lg:text-[2.5rem]">
            Never miss a <span className="text-[#fbbf24]">renewal</span> again.
          </h1>
          <p className="mt-3 text-[0.95rem] leading-relaxed text-[#eceef5]/80">
            Track memberships for your gym, library or studio, and send WhatsApp reminders in one tap.
          </p>

          {/* An illustration of the Home screen, not real figures. */}
          <div
            aria-hidden
            className="mt-6 grid grid-cols-3 rounded-2xl border border-white/10 bg-white/[0.07] px-1.5 py-3.5 backdrop-blur-sm"
          >
            {[
              { label: "Overdue", value: "3", tone: "text-[#f87171]" },
              { label: "Due soon", value: "4", tone: "text-[#fbbf24]" },
              { label: "Collected", value: "₹1.8L", tone: "text-white" },
            ].map((s, i) => (
              <div key={s.label} className={`px-3 ${i ? "border-l border-white/10" : ""}`}>
                <div className="text-[0.7rem] text-[#a5abc2]">{s.label}</div>
                <div className={`mt-1 text-xl font-bold tabular-nums ${s.tone}`}>{s.value}</div>
              </div>
            ))}
          </div>

          <ul className="mt-6 space-y-3">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm text-[#dfe2ee]">
                <span aria-hidden className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-[#f59e0b]/20 text-[#f59e0b]">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {b}
              </li>
            ))}
          </ul>
        </div>

        <div className="mx-auto mt-auto w-full max-w-md space-y-4 pt-8 lg:hidden">
          {actions("phone")}
          <p className="text-center text-xs text-[#eceef5]/65">
            Free during beta · Your data stays private ·{" "}
            <Link href="/terms" className="underline underline-offset-2">
              Terms
            </Link>{" "}
            ·{" "}
            <Link href="/privacy" className="underline underline-offset-2">
              Privacy
            </Link>
          </p>
        </div>
      </section>

      <section className="hidden items-center justify-center bg-background p-10 lg:flex">
        <div className="w-full max-w-xs">
          <LogoMark size={36} />
          <h2 className="mt-4 text-2xl font-bold tracking-tight">Welcome to {APP_NAME}</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Sign in to manage your members and renewals.</p>
          <div className="mt-6 space-y-4">{actions("desktop")}</div>
          <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="size-3.5" aria-hidden />
              Your data stays private
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="size-3.5" aria-hidden />
              Free during beta
            </span>
          </div>
          <p className="mt-5 border-t pt-4 text-xs text-muted-foreground">
            By continuing you agree to our{" "}
            <Link href="/terms" className="underline underline-offset-2">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline underline-offset-2">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </section>

      {footer && <div className="bg-background p-6 lg:col-start-2 lg:flex lg:justify-center lg:px-10 lg:pb-10 lg:pt-0">{footer}</div>}
    </main>
  );
}
