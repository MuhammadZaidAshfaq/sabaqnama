import { describe, it, expect } from "vitest";
import { parseTint, blurToLod, liveRipples, isSoftwareRenderer, tooSlow } from "@/lib/glass-gl";

describe("GPU glass helpers", () => {
  it("reads a pane's tint from its CSS custom property", () => {
    expect(parseTint("rgb(255 255 255 / 0.5)")).toEqual([1, 1, 1, 0.5]);
    expect(parseTint("rgba(12, 48, 35, 0.86)").map((v) => +v.toFixed(3))).toEqual([
      0.047, 0.188, 0.137, 0.86,
    ]);
    expect(parseTint("rgb(10 20 30)")[3]).toBe(1);
    expect(parseTint("")).toEqual([1, 1, 1, 0.5]); // a safe default
    // The CSS minifier writes colours as hex.
    expect(parseTint("#e2f6ec80").map((v) => +v.toFixed(3))).toEqual([0.886, 0.965, 0.925, 0.502]);
    expect(parseTint("#fff")).toEqual([1, 1, 1, 1]);
    expect(parseTint(" #0c3023db").map((v) => +v.toFixed(2))).toEqual([0.05, 0.19, 0.14, 0.86]);
  });

  it("turns a blur radius into a mip level that grows with it", () => {
    expect(blurToLod(0)).toBe(0);
    expect(blurToLod(4)).toBeLessThan(blurToLod(12));
    expect(blurToLod(12, 2)).toBeGreaterThan(blurToLod(12, 1)); // a bigger texture needs more
  });

  it("keeps at most three ripples, and only living ones", () => {
    const r = (t) => ({ t, lx: 0, ly: 0, amp: 1 });
    expect(liveRipples([r(0), r(1), r(2), r(3)], 3)).toEqual([r(1), r(2), r(3)]);
    expect(liveRipples([r(0), r(5)], 5)).toEqual([r(5)]); // the first has faded
    expect(liveRipples([r(9)], 5)).toEqual([r(9)]); // a delayed ripple waits its turn
  });
});

describe("GPU glass safety", () => {
  it("recognises GPUs that are emulated on the CPU", () => {
    expect(
      isSoftwareRenderer("ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)"),
    ).toBe(true);
    expect(isSoftwareRenderer("llvmpipe (LLVM 15.0.7, 256 bits)")).toBe(true);
    expect(
      isSoftwareRenderer("ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)"),
    ).toBe(false);
    expect(isSoftwareRenderer("Apple M2")).toBe(false);
  });

  it("hands over to CSS glass only on a sustained run of slow frames", () => {
    expect(tooSlow(Array(20).fill(80))).toBe(false); // not enough evidence yet
    expect(tooSlow(Array(30).fill(16.7))).toBe(false); // 60 fps
    expect(tooSlow([...Array(22).fill(16.7), ...Array(8).fill(120)])).toBe(false); // a hiccup
    expect(tooSlow(Array(30).fill(55))).toBe(true); // 18 fps
  });
});
