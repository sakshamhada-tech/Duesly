"use client";

import { useState, useSyncExternalStore } from "react";

export const inputClass = "mt-1 block min-h-11 w-full rounded-lg border bg-background px-3 text-base";
export const primaryBtn = "flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-4 text-base font-medium text-primary-foreground disabled:opacity-50";
export const secondaryBtn = "flex min-h-12 w-full items-center justify-center rounded-xl border px-4 text-base font-medium disabled:opacity-50";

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
      setError("We could not read that file. Please try another one.");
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
      if (rows.length === 0) return setError("No contacts were picked.");
      onContacts(rows);
    } catch {
      setError("We could not open your contacts. You can upload or paste a list instead.");
    }
  }

  return (
    <section className="space-y-5">
      <h1 className="text-xl font-semibold tracking-tight">Where are your members?</h1>
      <label className="block text-sm font-medium">
        Choose a CSV file
        <input type="file" accept=".csv,text/csv" onChange={onFile} className={inputClass + " py-2"} />
      </label>
      <label className="block text-sm font-medium">
        Or paste rows from a spreadsheet
        <textarea
          className={inputClass + " min-h-32 py-2 font-mono text-sm"}
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder={"Name\tPhone\nPriya Sharma\t98765 43210"}
        />
      </label>
      <button type="button" className={secondaryBtn} disabled={!paste.trim()} onClick={() => onText(paste)}>
        Use pasted rows
      </button>
      {canPick && (
        <button type="button" className={secondaryBtn} onClick={pick}>
          Pick from contacts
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
