import { describe, it, expect } from "vitest";
import { translate, isRtl } from "@/lib/i18n";

describe("translate", () => {
  it("returns Urdu for known strings and fills placeholders", () => {
    expect(translate("ur", "Dashboard")).toBe("ڈیش بورڈ");
    expect(translate("ur", "Welcome back, {name}", { name: "Zaid" })).toBe("خوش آمدید، Zaid");
  });
  it("falls back to English", () => {
    expect(translate("ur", "Some new string")).toBe("Some new string");
    expect(translate("en", "Welcome back, {name}", { name: "Zaid" })).toBe("Welcome back, Zaid");
    expect(isRtl("ur")).toBe(true);
    expect(isRtl("en")).toBe(false);
  });
});
