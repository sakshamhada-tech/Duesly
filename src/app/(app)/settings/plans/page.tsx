import Link from "next/link";
import { requireBusiness } from "@/data/business";
import { describePlan, listPlans } from "@/data/plans";
import { formatINR } from "@/domain/money";
import { archivePlan } from "./actions";

export const metadata = { title: "Plans" };

export default async function PlansPage() {
  await requireBusiness();
  const plans = await listPlans();
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Plans</h2>
        <Link href="/settings/plans/new" className="flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground">
          Add plan
        </Link>
      </div>
      {plans.length === 0 ? (
        <p className="text-muted-foreground">No plans yet. Add your first plan to start signing members up.</p>
      ) : (
        <ul className="space-y-3">
          {plans.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl border p-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{p.name}</p>
                <p className="text-sm text-muted-foreground">
                  {formatINR(p.pricePaise)} · {describePlan(p)}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Link href={`/settings/plans/${p.id}`} className="flex min-h-11 items-center rounded-lg border px-3 text-sm">
                  Edit
                </Link>
                <form action={archivePlan}>
                  <input type="hidden" name="id" value={p.id} />
                  <button type="submit" className="min-h-11 rounded-lg border px-3 text-sm" aria-label={`Archive ${p.name}`}>
                    Archive
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
