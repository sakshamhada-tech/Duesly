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
        <span className="theme-switch-star top-[7px] left-[10px]" />
        <span className="theme-switch-star theme-switch-star-sm top-[17px] left-[18px]" />
        <span className="theme-switch-star theme-switch-star-sm top-[9px] left-[24px]" />
        <span className="theme-switch-knob">
          <span className="theme-switch-crater size-[5px] top-[6px] left-[12px]" />
          <span className="theme-switch-crater size-[3px] top-[14px] left-[7px]" />
        </span>
      </span>
    </button>
  );
}
