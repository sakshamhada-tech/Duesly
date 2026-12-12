import { UUID_RE } from "@/lib/uuid";
import { createServerSupabase } from "@/lib/supabase/server";
import type { DurationUnit, Plan, PlanKind } from "@/domain/types";

type PlanRow = {
  id: string;
  name: string;
  kind: string;
  price_paise: number;
  duration_value: number;
  duration_unit: string;
  class_count: number | null;
  archived_at: string | null;
};

export function toPlan(r: PlanRow): Plan {
  return {
    id: r.id,
    name: r.name,
    kind: r.kind as PlanKind,
    pricePaise: r.price_paise,
    durationValue: r.duration_value,
    durationUnit: r.duration_unit as DurationUnit,
    classCount: r.class_count,
    archivedAt: r.archived_at,
  };
}

/** Plans for the signed-in user's business (RLS-scoped), oldest first. */
export async function listPlans(includeArchived = false): Promise<Plan[]> {
  const supabase = await createServerSupabase();
  let q = supabase.from("plans").select("*").order("created_at", { ascending: true });
  if (!includeArchived) q = q.is("archived_at", null);
  const { data, error } = await q;
  if (error) throw new Error("Could not load plans");
  return (data ?? []).map(toPlan);
}

export async function getPlan(id: string): Promise<Plan | null> {
  if (!UUID_RE.test(id)) return null;
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("plans").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load plan");
  return data ? toPlan(data) : null;
}

export function describePlan(p: Plan): string {
  if (p.kind === "class_pack") return `${p.classCount} classes, valid ${p.durationValue} ${unitLabel(p.durationUnit, p.durationValue)}`;
  return `${p.durationValue} ${unitLabel(p.durationUnit, p.durationValue)}`;
}

function unitLabel(unit: DurationUnit, n: number): string {
  return n === 1 ? unit : `${unit}s`;
}
