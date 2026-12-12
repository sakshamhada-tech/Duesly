"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "./useTheme";
import { useT } from "@/i18n/client";

const noopSubscribe = () => () => {};

/** Sun/moon switch. The circle reveal starts from the centre of this button. */
export function ThemeToggle() {
  const t = useT();
  const { resolved, setChoice } = useTheme();
  // Until mounted the knob must not animate from the server's guess to the real theme.
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const dark = resolved === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={t("common.theme.darkTheme")}
      data-ready={ready || undefined}
      className="theme-switch"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setChoice(dark ? "light" : "dark", { x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
    >
      <span className="theme-switch-track" aria-hidden>
        <span className="theme-switch-star" style={{ top: 7, left: 10 }} />
        <span className="theme-switch-star theme-switch-star-sm" style={{ top: 17, left: 18 }} />
        <span className="theme-switch-star theme-switch-star-sm" style={{ top: 9, left: 24 }} />
        <span className="theme-switch-knob">
          <span className="theme-switch-crater" style={{ width: 5, height: 5, top: 6, left: 12 }} />
          <span className="theme-switch-crater" style={{ width: 3, height: 3, top: 14, left: 7 }} />
        </span>
      </span>
    </button>
  );
}
