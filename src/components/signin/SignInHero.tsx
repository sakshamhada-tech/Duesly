import Link from "next/link";
import { Check } from "lucide-react";
import { APP_NAME } from "@/lib/brand";
import { LogoMark } from "@/components/LogoMark";
import { FeatureCards } from "./FeatureCards";
import { LanguagePicker } from "@/components/i18n/LanguagePicker";
import { getT } from "@/i18n/server";

const BENEFITS = ["glance", "whatsapp", "record"] as const;

const GRID = {
  backgroundImage:
    "linear-gradient(rgb(255 255 255 / 0.045) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.045) 1px, transparent 1px)",
  backgroundSize: "44px 44px",
  maskImage: "radial-gradient(60% 55% at 50% 30%, #000, transparent)",
  WebkitMaskImage: "radial-gradient(60% 55% at 50% 30%, #000, transparent)",
};

/**
 * The sign-in pitch shared by the landing page and /login. Always dark, in both themes.
 * Phone: one navy page with the button at the bottom.
 * Laptop (lg+): centred, product-launch style; headline, Google button, then three feature cards.
 * `actions` (the Google button and any alert) is rendered in the phone and the laptop spot; one is visible at a time.
 */
export async function SignInHero({
  actions,
  footer,
}: {
  actions: React.ReactNode;
  /** Rendered once, below everything. Used for the development-only form. */
  footer?: React.ReactNode;
}) {
  const { t } = await getT();
  return (
    <main className="flex min-h-dvh flex-1 flex-col">
      <section className="relative isolate flex flex-1 flex-col overflow-hidden bg-[radial-gradient(120%_70%_at_50%_0%,#2c3a66_0%,#141a30_55%,#0b0e18_100%)] px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[calc(1.75rem+env(safe-area-inset-top))] text-[#eceef5] lg:bg-none lg:bg-[#0b0e18] lg:px-10 lg:pb-14 lg:pt-6">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 hidden lg:block" style={GRID} />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-16 -z-10 size-64 rounded-full bg-[radial-gradient(circle,rgb(245_158_11/0.35),transparent_70%)] lg:left-1/2 lg:right-auto lg:-top-48 lg:h-[26rem] lg:w-[48rem] lg:-translate-x-1/2 lg:rounded-none lg:bg-[radial-gradient(closest-side,rgb(245_158_11/0.30),rgb(46_63_122/0.25),transparent)]"
        />

        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
            <LogoMark size={32} />
            {APP_NAME}
          </div>
          <div className="flex items-center gap-6">
            <nav className="hidden gap-6 text-sm text-[#eceef5]/70 lg:flex">
              <Link href="/privacy" className="hover:text-white">
                {t("common.privacy")}
              </Link>
              <Link href="/terms" className="hover:text-white">
                {t("common.terms")}
              </Link>
            </nav>
            <LanguagePicker />
          </div>
        </header>

        <div className="mx-auto w-full max-w-md lg:flex lg:max-w-5xl lg:flex-1 lg:flex-col lg:items-center lg:justify-center lg:text-center">
          <p className="mt-8 hidden rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs text-[#eceef5]/85 lg:inline-block">
            ✨ {t("signin.badge")}
          </p>
          <h1 className="mt-10 text-[1.75rem] font-bold leading-[1.15] tracking-tight lg:mt-5 lg:text-[3.5rem] lg:leading-[1.05]">
            {t("signin.headlineBefore")} <span className="text-[#fbbf24]">{t("signin.headlineAccent")}</span> {t("signin.headlineAfter")}
          </h1>
          <p className="mt-3 text-[0.95rem] leading-relaxed text-[#eceef5]/80 lg:mt-4 lg:max-w-lg lg:text-base">
            {t("signin.lead")}
          </p>

          <div className="hidden w-full max-w-xs space-y-3 pt-7 lg:block">
            {actions}
            <p className="text-xs text-[#eceef5]/65">
              {t("signin.agreeBefore")}{" "}
              <Link href="/terms" className="underline underline-offset-2">
                {t("common.terms")}
              </Link>{" "}
              {t("signin.agreeAnd")}{" "}
              <Link href="/privacy" className="underline underline-offset-2">
                {t("common.privacyPolicy")}
              </Link>
              .
            </p>
          </div>

          <FeatureCards t={t} className="mt-12 hidden lg:grid" />

          {/* An illustration of the Home screen, not real figures. */}
          <div
            aria-hidden
            className="mt-6 grid grid-cols-3 rounded-2xl border border-white/10 bg-white/[0.07] px-1.5 py-3.5 backdrop-blur-sm lg:hidden"
          >
            {[
              { label: t("signin.stats.overdue"), value: "3", tone: "text-[#f87171]" },
              { label: t("signin.stats.dueSoon"), value: "4", tone: "text-[#fbbf24]" },
              { label: t("signin.stats.collected"), value: "₹1.8L", tone: "text-white" },
            ].map((s, i) => (
              <div key={s.label} className={`px-3 ${i ? "border-l border-white/10" : ""}`}>
                <div className="text-[0.7rem] text-[#a5abc2]">{s.label}</div>
                <div className={`mt-1 text-xl font-bold tabular-nums ${s.tone}`}>{s.value}</div>
              </div>
            ))}
          </div>

          <ul className="mt-6 space-y-3 lg:hidden">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-sm text-[#dfe2ee]">
                <span aria-hidden className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-[#f59e0b]/20 text-[#f59e0b]">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {t(`signin.benefits.${b}`)}
              </li>
            ))}
          </ul>
        </div>

        <div className="mx-auto mt-auto w-full max-w-md space-y-4 pt-8 lg:hidden">
          {actions}
          <p className="text-center text-xs text-[#eceef5]/65">
            {t("signin.phoneFooter")} ·{" "}
            <Link href="/terms" className="underline underline-offset-2">
              {t("common.terms")}
            </Link>{" "}
            ·{" "}
            <Link href="/privacy" className="underline underline-offset-2">
              {t("common.privacy")}
            </Link>
          </p>
        </div>
      </section>

      {footer && <div className="flex justify-center bg-background p-6">{footer}</div>}
    </main>
  );
}
