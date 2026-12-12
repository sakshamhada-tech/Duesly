"use client";

/** Plain-English fallback for a failed page load, with a retry button. */
export function RouteError({ retry }: { retry: () => void }) {
  return (
    <section role="alert" className="mx-auto w-full max-w-md space-y-4 px-5 py-10 text-center">
      <h2 className="text-xl font-semibold">Something went wrong. Try again.</h2>
      <p className="text-sm text-muted-foreground">Your data is safe. Check your connection and try once more.</p>
      <button type="button" onClick={() => retry()} className="min-h-12 w-full rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground">
        Try again
      </button>
    </section>
  );
}
