import { describe, expect, it } from "vitest";
import { queueState } from "@/domain/sendAll";

describe("queueState", () => {
  it("starts at the first member", () => {
    expect(queueState(["a", "b", "c"], [])).toEqual({ current: "a", position: 1, total: 3 });
  });
  it("moves past members already sent or skipped", () => {
    expect(queueState(["a", "b", "c"], ["a"])).toEqual({ current: "b", position: 2, total: 3 });
  });
  it("keeps the count after a reload drops already-sent members from the list", () => {
    // After WhatsApp, the page reloads and "a" (logged as sent) is no longer due.
    expect(queueState(["b", "c"], ["a"])).toEqual({ current: "b", position: 2, total: 3 });
  });
  it("is finished when everyone is done", () => {
    expect(queueState(["c"], ["a", "b", "c"])).toEqual({ current: null, position: 3, total: 3 });
  });
});
