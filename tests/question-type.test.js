import { describe, it, expect } from "vitest";
import { toQuestionType } from "@/lib/ai";

describe("toQuestionType", () => {
  it("keeps known types and maps free text to the nearest one", () => {
    expect(toQuestionType("short")).toBe("short");
    expect(toQuestionType("Essay")).toBe("theory");
    expect(toQuestionType("short answer")).toBe("short");
    expect(toQuestionType("Multiple choice")).toBe("mcq");
    expect(toQuestionType("numerical problem")).toBe("numerical");
    expect(toQuestionType(undefined)).toBe("theory");
  });
});
