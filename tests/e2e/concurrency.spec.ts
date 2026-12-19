import { test, expect } from "@playwright/test";
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

// Same person, several tabs or devices, pressing at the same moment. Runs against the local stack.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const sql = (q: string) => execSync(`npx supabase db query "${q}"`, { encoding: "utf8" });

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "database-level; one run is enough");
});

test("two demo resets at the same moment: one wins, the visitor keeps exactly one owned demo", async () => {
  const client = createClient(URL, KEY, { auth: { persistSession: false } });
  const { data: auth, error } = await client.auth.signInAnonymously();
  expect(error).toBeNull();
  const uid = auth.user!.id;
  const { error: createErr } = await client.rpc("create_demo_business");
  expect(createErr).toBeNull();
  sql(`update public.businesses set created_at = now() - interval '1 minute' where id in (select business_id from public.business_users where user_id = '${uid}')`);

  const results = await Promise.all(Array.from({ length: 4 }, () => client.rpc("reset_demo_business")));
  const ok = results.filter((r) => !r.error).length;
  expect(ok).toBe(1); // the 30-second limit holds even when presses arrive together
  for (const r of results.filter((r) => r.error)) expect(r.error!.code).toBe("P0001");

  const owned = sql(`select count(*) as n from public.business_users where user_id = '${uid}'`);
  expect(owned).toMatch(/"n": 1/);
  const orphans = sql(`select count(*) as n from public.businesses b where b.is_demo and not exists (select 1 from public.business_users bu where bu.business_id = b.id)`);
  expect(orphans).toMatch(/"n": 0/);
});

test("two demo starts at the same moment give the visitor one demo", async () => {
  const client = createClient(URL, KEY, { auth: { persistSession: false } });
  const { data: auth } = await client.auth.signInAnonymously();
  const uid = auth.user!.id;
  const results = await Promise.all(Array.from({ length: 4 }, () => client.rpc("create_demo_business")));
  const ids = new Set(results.filter((r) => !r.error).map((r) => r.data));
  expect(ids.size).toBe(1); // every press that succeeds lands on the same demo
  expect(sql(`select count(*) as n from public.business_users where user_id = '${uid}'`)).toMatch(/"n": 1/);
});
