"use client";

import { useActionState } from "react";
import { agreeToTerms } from "./actions";
import { AgreeCheckbox } from "@/components/legal/AgreeCheckbox";
import { useT } from "@/i18n/client";

export function AgreeForm({ next }: { next: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(agreeToTerms, null);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      <AgreeCheckbox from="agree" />
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 w-full rounded-2xl bg-primary px-4 font-semibold text-primary-foreground shadow-card disabled:opacity-60"
      >
        {t("legal.agree.submit")}
      </button>
    </form>
  );
}
