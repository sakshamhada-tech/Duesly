import JSZip from "jszip";
import { requireBusiness } from "@/data/business";
import { fetchAllPages } from "@/lib/paging";
import { createServerSupabase } from "@/lib/supabase/server";
import { toCsv, withRupeeColumns } from "@/domain/csv";
import { todayIST } from "@/domain/dates";
import { getT } from "@/i18n/server";

type Row = Record<string, string | number | null>;

const TABLES = {
  plans: ["id", "name", "kind", "price_paise", "duration_value", "duration_unit", "class_count", "archived_at", "created_at"],
  members: ["id", "name", "phone_e164", "notes", "joined_on", "archived_at", "created_at"],
  subscriptions: ["id", "member_id", "plan_id", "plan_name", "kind", "price_paise", "classes_total", "classes_used", "start_date", "end_date", "exhausted_on", "cancelled_at", "cancel_reason", "created_at"],
  payments: ["id", "member_id", "subscription_id", "amount_paise", "method", "paid_on", "note", "voided_at", "void_reason", "created_at"],
  attendance: ["id", "member_id", "subscription_id", "attended_on", "created_at"],
} as const;

export async function GET(): Promise<Response> {
  await requireBusiness();
  const supabase = await createServerSupabase();
  const zip = new JSZip();
  try {
    for (const [table, cols] of Object.entries(TABLES)) {
      const rows = await fetchAllPages<Row>((from, to) =>
        supabase
          .from(table as keyof typeof TABLES)
          .select(cols.join(","))
          .order("id", { ascending: true })
          .range(from, to)
          .overrideTypes<Row[], { merge: false }>(),
      );
      const out = withRupeeColumns(cols, rows);
      zip.file(`${table}.csv`, toCsv(out.header, out.rows));
    }
  } catch {
    const { t } = await getT();
    return new Response(t("settings.errors.exportFailed"), { status: 500, headers: { "Cache-Control": "no-store" } });
  }
  const bytes = await zip.generateAsync({ type: "uint8array" });
  return new Response(new Blob([bytes as BlobPart], { type: "application/zip" }), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="lekkaloop-export-${todayIST()}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
