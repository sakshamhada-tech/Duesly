"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { eraseMember } from "@/app/(app)/members/[id]/erase/actions";
import { useT } from "@/i18n/client";

export function EraseMemberDialog({ memberId, name }: { memberId: string; name: string }) {
  const t = useT();
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await eraseMember({ memberId, typedName: typed });
      if (r.ok) {
        router.push("/members/archived");
        return;
      }
      setError(r.error);
    } catch {
      setError(t("members.errors.network"));
    }
    setBusy(false);
  }

  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="min-h-11 w-full rounded-xl border bg-card shadow-card px-4 text-sm font-medium text-destructive">
        {t("members.erase.button")}
      </button>
      <dialog ref={ref} aria-label={t("members.erase.dialogLabel")} className="m-auto w-[min(92vw,26rem)] rounded-2xl border bg-card p-5 text-foreground shadow-2xl backdrop:bg-black/40">
        <div className="space-y-4">
          <h4 className="font-semibold">{t("members.erase.title", { name })}</h4>
          <p className="text-sm text-muted-foreground">
            {t("members.erase.body")}
          </p>
          <label className="block text-sm font-medium">
            {t("members.erase.typeName")}
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="mt-1 block min-h-11 w-full rounded-xl border border-input bg-card px-3 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring text-base" />
          </label>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={submit} disabled={busy || typed.trim() !== name.trim()} className="min-h-11 rounded-xl bg-destructive px-3 text-sm font-semibold text-destructive-foreground disabled:opacity-50">
              {t("members.erase.confirm")}
            </button>
            <button type="button" onClick={() => ref.current?.close()} className="min-h-11 rounded-xl border bg-card shadow-card px-3 text-sm">
              {t("members.erase.keep")}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
