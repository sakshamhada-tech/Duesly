"use client";

import { createContext, useContext, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

const AgreeContext = createContext<{ agreed: boolean; setAgreed: (v: boolean) => void } | null>(null);

/** Shares one "I agree" tick between the checkbox and the sign-in buttons (which may render twice). */
export function AgreeProvider({ children }: { children: ReactNode }) {
  const [agreed, setAgreed] = useState(false);
  return <AgreeContext.Provider value={{ agreed, setAgreed }}>{children}</AgreeContext.Provider>;
}

/** Whether the visitor ticked the box. Outside a provider nothing has been agreed. */
export function useAgreed(): boolean {
  return useContext(AgreeContext)?.agreed ?? false;
}

/**
 * The unticked-by-default "I agree to the Terms of Use and Privacy Policy" box. With a provider it
 * drives the sign-in buttons; without one (the /agree form) it is a plain required form field.
 */
export function AgreeCheckbox({ tone = "light", from }: { tone?: "light" | "dark"; from?: "agree" }) {
  const t = useT();
  const ctx = useContext(AgreeContext);
  const id = useId();
  const q = from ? `?from=${from}` : "";
  const link = cn("underline underline-offset-2", tone === "dark" ? "text-white" : "text-foreground");
  return (
    <div className="space-y-1.5 text-left">
      <label htmlFor={id} className={cn("flex items-start gap-3 text-sm leading-snug", tone === "dark" ? "text-[#eceef5]/90" : "text-foreground")}>
        <input
          id={id}
          name="agree"
          type="checkbox"
          required
          checked={ctx ? ctx.agreed : undefined}
          onChange={ctx ? (e) => ctx.setAgreed(e.target.checked) : undefined}
          className="mt-0.5 size-5 shrink-0 accent-[#f59e0b]"
        />
        <span>
          {t("legal.checkboxBefore")}{" "}
          <Link href={`/terms${q}`} className={link}>
            {t("legal.termsOfUse")}
          </Link>{" "}
          {t("legal.and")}{" "}
          <Link href={`/privacy${q}`} className={link}>
            {t("legal.privacyPolicy")}
          </Link>
          .
        </span>
      </label>
      {ctx && !ctx.agreed && (
        <p className={cn("pl-8 text-xs", tone === "dark" ? "text-[#eceef5]/60" : "text-muted-foreground")}>{t("legal.tickFirst")}</p>
      )}
    </div>
  );
}
