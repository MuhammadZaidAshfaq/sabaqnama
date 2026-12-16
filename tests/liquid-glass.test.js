import { describe, it, expect } from "vitest";
import { bevelAt } from "@/lib/liquid-glass";

// A 200 × 100 pane with 20 px corners and a 16 px bevel.
const at = (x, y) => bevelAt(x, y, 200, 100, 20, 16);

describe("liquid glass bevel", () => {
  it("leaves the flat middle of the pane untouched", () => {
    expect(at(100, 50)).toEqual({ dx: 0, dy: 0, height: 1 });
    expect(at(40, 30)).toEqual({ dx: 0, dy: 0, height: 1 });
  });

  it("bends light inward at each edge, most at the rim", () => {
    const left = at(0.5, 50);
    const right = at(199.5, 50);
    const top = at(100, 0.5);
    const bottom = at(100, 99.5);
    expect(left.dx).toBeGreaterThan(0.9);
    expect(right.dx).toBeLessThan(-0.9);
    expect(top.dy).toBeGreaterThan(0.9);
    expect(bottom.dy).toBeLessThan(-0.9);
    expect(left.dy).toBe(0);
    expect(at(8, 50).dx).toBeLessThan(left.dx); // eases off inward
    expect(at(8, 50).dx).toBeGreaterThan(0);
  });

  it("follows the rounded corner, bending along the diagonal", () => {
    // On the corner arc, 45° from the corner's centre (20, 20): the bend points back to it.
    const c = 20 - 20 * Math.SQRT1_2 + 0.5;
    const b = at(c, c);
    expect(b.dx).toBeGreaterThan(0.5);
    expect(b.dy).toBeCloseTo(b.dx, 1);
  });

  it("gives the bevel a height that rises from the edge to the flat top", () => {
    expect(at(0.2, 50).height).toBeLessThan(0.2);
    expect(at(8, 50).height).toBeGreaterThan(0.6);
    expect(at(8, 50).height).toBeLessThan(1);
  });
});

describe("smoothness guard", () => {
  it("treats a device as slow only on a sustained run of slow frames", async () => {
    const { isSlowDevice } = await import("@/lib/liquid-glass");
    expect(isSlowDevice([16, 17, 16])).toBe(false); // too few frames to judge
    expect(isSlowDevice(Array(20).fill(16.7))).toBe(false); // 60 fps
    expect(isSlowDevice([...Array(14).fill(16.7), ...Array(6).fill(90)])).toBe(false); // a hiccup
    expect(isSlowDevice(Array(20).fill(40))).toBe(true); // 25 fps
  });
});
