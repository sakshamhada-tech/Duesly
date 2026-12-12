import { fetchAllPages } from "@/lib/paging";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireBusiness } from "@/data/business";
import { todayIST } from "@/domain/dates";

/** First day of the IST calendar month containing `today`, and of the following month. */
export function monthBounds(today: string): { from: string; to: string } {
  const [y, m] = today.split("-").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  const next = m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 };
  return { from: `${y}-${pad(m)}-01`, to: `${next.y}-${pad(next.m)}-01` };
}

/** Total of non-voided payments with `paid_on` in the current IST calendar month. */
export async function sumPaymentsThisMonth(): Promise<{ paise: number; count: number }> {
  await requireBusiness();
  const supabase = await createServerSupabase();
  const { from, to } = monthBounds(todayIST());
  const rows = await fetchAllPages<{ id: string; amount_paise: number }>((a, b) =>
    supabase
      .from("payments")
      .select("id, amount_paise")
      .is("voided_at", null)
      .gte("paid_on", from)
      .lt("paid_on", to)
      .order("id", { ascending: true })
      .range(a, b),
  );
  return { paise: rows.reduce((sum, r) => sum + r.amount_paise, 0), count: rows.length };
}
