"use client";

import { useState, useSyncExternalStore } from "react";
import { useT } from "@/i18n/client";

import { inputClass } from "@/lib/ui";
export { inputClass };
export const primaryBtn = "flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-50";
export const secondaryBtn = "flex min-h-12 w-full items-center justify-center rounded-xl border bg-card shadow-card px-4 text-base font-medium disabled:opacity-50";

type ContactPick = { name?: string[]; tel?: string[] };
type ContactsApi = { select: (props: string[], opts: { multiple: boolean }) => Promise<ContactPick[]> };

/** The Contact Picker API exists only on some Android browsers. */
function contactsSupported(): boolean {
  return typeof navigator !== "undefined" && "contacts" in navigator && "ContactsManager" in window;
}

export function SourceStep({
  onText,
  onContacts,
}: {
  onText: (text: string) => void;
  onContacts: (rows: string[][]) => void;
}) {
  const t = useT();
  const [paste, setPaste] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Decided after mount so server and client markup match.
  const canPick = useSyncExternalStore(() => () => {}, contactsSupported, () => false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      onText(await file.text());
    } catch {
      setError(t("importer.source.fileError"));
    }
  }

  async function pick() {
    setError(null);
    try {
      const contacts = await (navigator as unknown as { contacts: ContactsApi }).contacts.select(["name", "tel"], {
        multiple: true,
      });
      const rows = contacts
        .map((c) => [(c.name?.[0] ?? "").trim(), (c.tel?.[0] ?? "").trim()])
        .filter((r) => r[0] || r[1]);
      if (rows.length === 0) return setError(t("importer.source.noContacts"));
      onContacts(rows);
    } catch {
      setError(t("importer.source.contactsError"));
    }
  }

  return (
    <section className="space-y-5">
      <h1 className="text-xl font-semibold tracking-tight">{t("importer.source.title")}</h1>
      <label className="block text-sm font-medium">
        {t("importer.source.fileLabel")}
        <input type="file" accept=".csv,text/csv" onChange={onFile} className={inputClass + " py-2"} />
      </label>
      <label className="block text-sm font-medium">
        {t("importer.source.pasteLabel")}
        <textarea
          className={inputClass + " min-h-32 py-2 font-mono text-sm"}
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder={t("importer.source.pastePlaceholder")}
        />
      </label>
      <button type="button" className={secondaryBtn} disabled={!paste.trim()} onClick={() => onText(paste)}>
        {t("importer.source.usePasted")}
      </button>
      {canPick && (
        <button type="button" className={secondaryBtn} onClick={pick}>
          {t("importer.source.pickContacts")}
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
