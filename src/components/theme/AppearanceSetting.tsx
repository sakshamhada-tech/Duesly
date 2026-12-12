"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ThemeChoice } from "@/lib/theme";
import { useTheme } from "./useTheme";
import { useT } from "@/i18n/client";

const OPTIONS: { value: ThemeChoice; label: string; Icon: typeof Sun }[] = [
  { value: "system", label: "common.theme.system", Icon: Monitor },
  { value: "light", label: "common.theme.light", Icon: Sun },
  { value: "dark", label: "common.theme.dark", Icon: Moon },
];

/** Settings › Appearance: lets the owner go back to following the device after using the toggle. */
export function AppearanceSetting() {
  const t = useT();
  const { choice, setChoice } = useTheme();
  return (
    <div className="rounded-2xl bg-card p-4 shadow-card">
      <p id="appearance-label" className="mb-3 font-medium">
        {t("common.appearance")}
      </p>
      <div role="radiogroup" aria-labelledby="appearance-label" className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {OPTIONS.map(({ value, label, Icon }) => {
          const on = choice === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setChoice(value, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
              }}
              className={cn(
                "flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-medium text-muted-foreground transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                on && "bg-card text-foreground shadow-card",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {t(label)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
