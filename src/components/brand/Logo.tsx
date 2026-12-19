import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/brand";
import {
  BUBBLE_D,
  BUBBLE_TICK,
  BUBBLE_TICK_WIDTH,
  WORDMARK_D_TRANSFORM,
  WORDMARK_LETTERS,
  WORDMARK_SHIFT,
  WORDMARK_VIEWBOX,
} from "./paths";

/**
 * Colour sets. "auto" follows the app's light/dark theme; "onDark" is for surfaces that are
 * always midnight (the sign-in hero). On light backgrounds the D is midnight with a saffron tick,
 * because saffron alone is too faint on white; on dark it is saffron with a midnight tick.
 */
const TONES = {
  auto: {
    d: "fill-[#1E2A4A] dark:fill-[#FBBF24]",
    tick: "stroke-[#FBBF24] dark:stroke-[#1E2A4A]",
    letters: "fill-[#1E2A4A] dark:fill-[#FAF7F2]",
  },
  onDark: { d: "fill-[#FBBF24]", tick: "stroke-[#1E2A4A]", letters: "fill-[#FAF7F2]" },
} as const;

type Tone = keyof typeof TONES;

function Bubble({ tone }: { tone: Tone }) {
  return (
    <>
      <path d={BUBBLE_D} className={TONES[tone].d} />
      <path
        d={BUBBLE_TICK}
        fill="none"
        strokeWidth={BUBBLE_TICK_WIDTH}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={TONES[tone].tick}
      />
    </>
  );
}

/** The Duesly wordmark (bubble D + "uesly"). Its height sets its size; the name is announced once. */
export function Wordmark({ tone = "auto", className }: { tone?: Tone; className?: string }) {
  return (
    <span className={cn("inline-flex", className)}>
      <svg viewBox={WORDMARK_VIEWBOX} aria-hidden className="h-full w-auto">
        <g transform={WORDMARK_SHIFT}>
          <g transform={WORDMARK_D_TRANSFORM}>
            <Bubble tone={tone} />
          </g>
          <path d={WORDMARK_LETTERS} className={TONES[tone].letters} />
        </g>
      </svg>
      <span className="sr-only">{APP_NAME}</span>
    </span>
  );
}

