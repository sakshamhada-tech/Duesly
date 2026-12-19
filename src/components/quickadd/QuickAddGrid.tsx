"use client";

import { useAccountId } from "@/components/account/AccountContext";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { commitImport } from "@/app/(app)/settings/import/actions";
import { MAX_IMPORT_ROWS, planImport, type ImportRowResult } from "@/domain/importer";
import { isBlankRow, toImportInput, type QuickRow } from "@/domain/quickAdd";
import type { Plan } from "@/domain/types";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

const START_ROWS = 5;
const COLS = 4;
const cell =
  "block min-h-11 w-full min-w-0 rounded-xl border border-input bg-card px-3 text-base outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring";

type Props = { plans: Plan[]; existingPhones: string[]; today: string };

export function QuickAddGrid({ plans, existingPhones, today }: Props) {
  const t = useT();
  const account = useAccountId();
  const blank = (): QuickRow => ({ name: "", phone: "", planId: plans[0]?.id ?? "", lastPaid: today });
  const [rows, setRows] = useState<QuickRow[]>(() => Array.from({ length: START_ROWS }, blank));
  const [phones, setPhones] = useState(existingPhones);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const focusNext = useRef<string | null>(null);

  // Preview every typed row with the same rules the server uses.
  const results = useMemo(() => {
    const kept = rows.map((r, i) => ({ r, i })).filter(({ r }) => !isBlankRow(r));
    const input = toImportInput(kept.map(({ r }) => r));
    const out = planImport(input.rows, { ...input, plans, existingPhones: new Set(phones), today });
    const byRow = new Map<number, ImportRowResult>();
    out.forEach((res, k) => byRow.set(kept[k].i, res));
    return byRow;
  }, [rows, plans, phones, today]);
  const okRows = rows.filter((_, i) => results.get(i)?.ok);

  useEffect(() => {
    if (!focusNext.current) return;
    document.querySelector<HTMLElement>(`[data-cell="${focusNext.current}"]`)?.focus();
    focusNext.current = null;
  });

  function update(i: number, patch: Partial<QuickRow>) {
    setSaved(null);
    setRows((prev) => {
      const next = prev.map((r, k) => (k === i ? { ...r, ...patch } : r));
      // A new empty row appears once the last row has something in it.
      if (!isBlankRow(next[next.length - 1]) && next.length < MAX_IMPORT_ROWS) next.push(blank());
      return next;
    });
  }

  function onKeyDown(e: React.KeyboardEvent, row: number, col: number) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const [r, c] = col + 1 < COLS ? [row, col + 1] : [row + 1, 0];
    if (r >= rows.length && rows.length < MAX_IMPORT_ROWS) setRows((prev) => [...prev, blank()]);
    focusNext.current = `${r}-${c}`;
    document.querySelector<HTMLElement>(`[data-cell="${r}-${c}"]`)?.focus();
  }

  async function save() {
    const toSave = rows.filter((_, i) => results.get(i)?.ok);
    if (toSave.length === 0) return;
    setSaving(true);
    setError(null);
    const out = await commitImport({ ...toImportInput(toSave), account: account ?? undefined });
    setSaving(false);
    if (!out.ok) return setError(out.error);
    const failed = new Set(out.failures.map((f) => f.rowIndex));
    const savedRows = new Set(toSave.filter((_, k) => !failed.has(k)));
    setPhones((p) => [...p, ...[...savedRows].map((r) => results.get(rows.indexOf(r))?.member?.phoneE164 ?? "")]);
    const left = rows.filter((r) => !savedRows.has(r) && !isBlankRow(r));
    setRows([...left, ...Array.from({ length: Math.max(1, START_ROWS - left.length) }, blank)]);
    setSaved(out.created);
  }

  const problem = (i: number) => {
    const p = results.get(i)?.errors[0];
    return p ? t(`importer.problem.${p.code}`, p.vars) : null;
  };

  return (
    <div className="space-y-4">
      <div className="hidden gap-2 px-1 text-sm font-medium text-muted-foreground lg:grid lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <span>{t("quickAdd.name")}</span>
        <span>{t("quickAdd.phone")}</span>
        <span>{t("quickAdd.plan")}</span>
        <span>{t("quickAdd.lastPaid")}</span>
      </div>
      <ol className="space-y-3">
        {rows.map((r, i) => {
          const msg = problem(i);
          const n = i + 1;
          return (
            <li key={i} className="space-y-1 border-b pb-3 last:border-0 lg:border-0 lg:pb-0">
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
                <input
                  data-cell={`${i}-0`}
                  aria-label={t("quickAdd.nameLabel", { row: n })}
                  placeholder={t("quickAdd.name")}
                  value={r.name}
                  maxLength={200}
                  autoComplete="off"
                  onChange={(e) => update(i, { name: e.target.value })}
                  onKeyDown={(e) => onKeyDown(e, i, 0)}
                  className={cn(cell, "col-span-2 lg:col-span-1", msg && "border-destructive")}
                />
                <input
                  data-cell={`${i}-1`}
                  aria-label={t("quickAdd.phoneLabel", { row: n })}
                  placeholder={t("quickAdd.phone")}
                  value={r.phone}
                  maxLength={20}
                  inputMode="tel"
                  autoComplete="off"
                  onChange={(e) => update(i, { phone: e.target.value })}
                  onKeyDown={(e) => onKeyDown(e, i, 1)}
                  className={cn(cell, "col-span-2 lg:col-span-1", msg && "border-destructive")}
                />
                <select
                  data-cell={`${i}-2`}
                  aria-label={t("quickAdd.planLabel", { row: n })}
                  value={r.planId}
                  onChange={(e) => update(i, { planId: e.target.value })}
                  onKeyDown={(e) => onKeyDown(e, i, 2)}
                  className={cell}
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                  <option value="">{t("quickAdd.noPlan")}</option>
                </select>
                <input
                  data-cell={`${i}-3`}
                  type="date"
                  max={today}
                  aria-label={t("quickAdd.lastPaidLabel", { row: n })}
                  value={r.lastPaid}
                  onChange={(e) => update(i, { lastPaid: e.target.value })}
                  onKeyDown={(e) => onKeyDown(e, i, 3)}
                  className={cell}
                />
              </div>
              {msg && <p className="px-1 text-sm text-destructive">{msg}</p>}
            </li>
          );
        })}
      </ol>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {saved !== null && (
        <p role="status" className="rounded-xl bg-accent p-3 text-sm text-accent-text">
          {t("quickAdd.saved", { count: saved })}{" "}
          {rows.some((r) => !isBlankRow(r)) && t("quickAdd.stillHere")}{" "}
          <Link href="/members" className="font-semibold underline">
            {t("quickAdd.seeMembers")}
          </Link>
        </p>
      )}

      <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] pr-[4.5rem] lg:bottom-6">
        <button
          type="button"
          onClick={save}
          disabled={saving || okRows.length === 0}
          className="min-h-12 w-full rounded-xl bg-primary px-4 font-semibold text-primary-foreground shadow-lg disabled:bg-muted disabled:text-muted-foreground"
        >
          {saving ? t("quickAdd.saving") : t("quickAdd.save", { count: okRows.length })}
        </button>
      </div>
    </div>
  );
}
