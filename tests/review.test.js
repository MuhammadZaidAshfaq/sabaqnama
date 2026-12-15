import { describe, it, expect } from "vitest";
import { nextReview, pkDate } from "@/lib/review";

const now = new Date("2026-12-16T10:00:00Z"); // 15:00 in Pakistan

describe("nextReview", () => {
  it("brings a missed question back tomorrow", () => {
    expect(nextReview(null, 3, 5, now)).toEqual({ step: 0, dueOn: "2026-12-17" });
  });

  it("does not schedule a question answered perfectly the first time", () => {
    expect(nextReview(null, 5, 5, now)).toBeNull();
  });

  it("climbs 1 → 3 → 7 days and then retires", () => {
    expect(nextReview({ step: 0 }, 5, 5, now)).toEqual({ step: 1, dueOn: "2026-12-19" });
    expect(nextReview({ step: 1 }, 5, 5, now)).toEqual({ step: 2, dueOn: "2026-12-23" });
    expect(nextReview({ step: 2 }, 5, 5, now)).toBeNull();
  });

  it("starts again after a miss at any step", () => {
    expect(nextReview({ step: 2 }, 4, 5, now)).toEqual({ step: 0, dueOn: "2026-12-17" });
  });

  it("uses the Pakistan date near midnight", () => {
    expect(pkDate(new Date("2026-12-16T19:30:00Z"))).toBe("2026-12-17");
  });
});
