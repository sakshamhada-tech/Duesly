/**
 * Where a "Send all" run stands. `ids` are the members due now (in page order); `done` are those
 * already sent or skipped in this run. Sent members drop off the page once logged, so the total
 * counts both.
 */
export function queueState(ids: string[], done: string[]): { current: string | null; position: number; total: number } {
  const doneSet = new Set(done);
  const total = new Set([...ids, ...done]).size;
  const current = ids.find((id) => !doneSet.has(id)) ?? null;
  return { current, position: current ? done.length + 1 : done.length, total };
}
