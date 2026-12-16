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

describe("other LaTeX delimiters and model tidy-up", () => {
  it("TC-81 reads \\(…\\) as inline and \\[…\\] as display maths", async () => {
    const { splitMath } = await import("@/lib/math-text");
    expect(splitMath("class \\(A\\) and \\[H = -\\sum p\\log p\\]")).toEqual([
      { type: "text", value: "class " },
      { type: "math", value: "A", display: false },
      { type: "text", value: " and " },
      { type: "math", value: "H = -\\sum p\\log p", display: true },
    ]);
  });

  it("TC-82 drops a copied (type, marks) label and line-end backslashes", async () => {
    const { tidyModelText } = await import("@/lib/math-text");
    expect(tidyModelText("(numerical, 5 marks) Ten examples.\\\n(a) Find H.\\\n(b) Gain.")).toBe(
      "Ten examples.\n(a) Find H.\n(b) Gain.",
    );
    expect(tidyModelText("Explain (with an example, 2 marks) here.")).toBe(
      "Explain (with an example, 2 marks) here.",
    );
    expect(tidyModelText("Money: $5 and \\\\ stays")).toBe("Money: $5 and \\\\ stays");
    const matrix = "$$\\begin{matrix}1 \\\\\n2\\end{matrix}$$";
    expect(tidyModelText(matrix)).toBe(matrix);
  });
});

describe("numbers in dollar signs", () => {
  it("TC-83 $0.971$ is maths, but money stays text", async () => {
    const { splitMath } = await import("@/lib/math-text");
    expect(splitMath("entropy $0.971$ bits")[1]).toEqual({ type: "math", value: "0.971", display: false });
    expect(splitMath("costs $5 and $10 later").every((p) => p.type === "text")).toBe(true);
    expect(splitMath("fee $5$ each").filter((p) => p.type === "math")).toHaveLength(1);
  });
});
