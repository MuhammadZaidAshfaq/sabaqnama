import { describe, it, expect } from "vitest";
import { splitMath, hasMath } from "@/lib/math-text";

describe("splitMath", () => {
  it("finds inline and display maths", () => {
    expect(splitMath("Solve $x^2 = 4$ then $$\\int_0^1 x\\,dx$$.")).toEqual([
      { type: "text", value: "Solve " },
      { type: "math", value: "x^2 = 4", display: false },
      { type: "text", value: " then " },
      { type: "math", value: "\\int_0^1 x\\,dx", display: true },
      { type: "text", value: "." },
    ]);
  });

  it("leaves money and plain text alone", () => {
    expect(hasMath("It costs $5 and $10 to enter.")).toBe(false);
    expect(hasMath("No maths here")).toBe(false);
    expect(splitMath("")).toEqual([]);
  });
});
