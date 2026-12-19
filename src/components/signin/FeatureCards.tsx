import { Avatar } from "@/components/Avatar";
import type { T } from "@/i18n/translate";

// Illustrations for the laptop sign-in page: made-up members and figures, not real data.
const CARD = "rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.03] p-4 text-left";
// Bar heights as literal classes (the production CSP blocks style="…").
const BARS = ["h-[40%]", "h-[55%]", "h-[48%]", "h-[70%]", "h-[92%]"];

/** Three cards under the sign-in headline: who's due, the WhatsApp reminder, money collected. */
export function FeatureCards({ t, className = "" }: { t: T; className?: string }) {
  return (
    <div data-testid="feature-cards" className={`w-full grid-cols-3 gap-4 ${className}`}>
      <div className={CARD}>
        <h2 className="text-sm font-semibold">{t("signin.cards.dueTitle")}</h2>
        <p className="mt-0.5 text-xs text-[#eceef5]/65">{t("signin.cards.dueBody")}</p>
        <div aria-hidden className="mt-3">
          {[
            { name: "Rahul Sharma", status: t("signin.cards.statusDueSoon"), pill: "bg-[#fdecc8] text-[#8a4b05]" },
            { name: "Priya Kulkarni", status: t("signin.cards.statusOverdue"), pill: "bg-[#fde2e2] text-[#9f1d1d]" },
            { name: "Arjun Mehta", status: t("signin.cards.statusActive"), pill: "bg-[#d8f3e3] text-[#14643a]" },
          ].map((m) => (
            <div key={m.name} className="flex items-center gap-2.5 border-t border-white/[0.07] py-2 text-xs">
              <Avatar name={m.name} size={24} />
              <span className="flex-1">{m.name}</span>
              <span className={`rounded-full px-2 py-0.5 text-[0.65rem] font-semibold ${m.pill}`}>{m.status}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={CARD}>
        <h2 className="text-sm font-semibold">{t("signin.cards.remindTitle")}</h2>
        <p className="mt-0.5 text-xs text-[#eceef5]/65">{t("signin.cards.remindBody")}</p>
        <div
          aria-hidden
          className="mt-4 rounded-2xl rounded-br-sm bg-[#dcf8c6] px-3.5 py-2.5 text-[0.8rem] leading-snug text-[#111b21] shadow-[0_10px_30px_rgb(0_0_0/0.35)]"
        >
          {t("signin.cards.sampleMessage")}
          <div className="mt-1 text-right text-[0.65rem] text-[#111b21]/55">10:02 ✓✓</div>
        </div>
      </div>

      <div className={CARD}>
        <h2 className="text-sm font-semibold">{t("signin.cards.collectedTitle")}</h2>
        <p className="mt-0.5 text-xs text-[#eceef5]/65">{t("signin.cards.collectedBody")}</p>
        <div aria-hidden className="mt-3">
          <div className="text-2xl font-bold tabular-nums">
            ₹1.8L <span className="text-xs font-medium text-[#eceef5]/60">{t("signin.cards.thisMonth")}</span>
          </div>
          <div className="mt-3 flex h-16 items-end gap-2">
            {BARS.map((h, i) => (
              <i
                key={i}
                className={`${h} flex-1 rounded-t-md ${i === BARS.length - 1 ? "bg-gradient-to-b from-[#fbbf24] to-[#f97316]" : "bg-white/15"}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
