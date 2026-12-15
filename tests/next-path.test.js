import { describe, it, expect } from "vitest";
import { safeNext } from "@/lib/next-path";

describe("safeNext", () => {
  it("keeps paths on this site", () => {
    expect(safeNext("/challenges/k7m2xq9r")).toBe("/challenges/k7m2xq9r");
  });
  it("refuses other sites and odd values", () => {
    for (const bad of [
      "//evil.com",
      "https://evil.com",
      "/\\evil.com",
      "javascript:alert(1)",
      "",
      null,
      42,
    ]) {
      expect(safeNext(bad)).toBe("/dashboard");
    }
  });
});
