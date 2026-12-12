import { describe, expect, it } from "vitest";
import { APP_NAME } from "@/lib/brand";

describe("brand", () => {
  it("exposes the product name", () => {
    expect(APP_NAME).toBe("LekkaLoop");
  });
});
