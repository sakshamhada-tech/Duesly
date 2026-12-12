type ViewTransitionDoc = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void> };
};

/**
 * Runs `apply` (which switches the theme) with the circular reveal from `origin`.
 * Reduced motion: instant. No View Transitions support: instant, with a short colour fade.
 */
export function runThemeTransition(apply: () => void, origin?: { x: number; y: number }): void {
  const root = document.documentElement;
  const doc = document as ViewTransitionDoc;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply();
    return;
  }
  if (!doc.startViewTransition) {
    root.classList.add("theme-fade");
    apply();
    window.setTimeout(() => root.classList.remove("theme-fade"), 250);
    return;
  }
  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? 0;
  const transition = doc.startViewTransition(apply);
  transition.ready
    .then(() => {
      const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 500, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => {});
}
