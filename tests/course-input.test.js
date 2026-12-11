import { describe, it, expect } from "vitest";
import { CourseInput } from "@/lib/validators";

const base = { code: "PHY-9", title: "Physics", instructor: "", examType: "final", examDate: "" };

describe("CourseInput catalog validation", () => {
  it("accepts a freehand course with no catalog link (back-compat)", () => {
    expect(CourseInput.safeParse(base).success).toBe(true);
  });

  it("accepts a matric course that matches the catalog", () => {
    const r = CourseInput.safeParse({
      ...base,
      level: "matric",
      classGrade: 9,
      groupId: "science-biology",
      boardId: "lahore",
      subjectId: "physics",
    });
    expect(r.success).toBe(true);
  });

  it("rejects a class that doesn't belong to the level", () => {
    const r = CourseInput.safeParse({
      ...base,
      level: "matric",
      classGrade: 11, // matric is only 9–10
      groupId: "science-biology",
      boardId: "lahore",
      subjectId: "physics",
    });
    expect(r.success).toBe(false);
  });

  it("rejects a subject the chosen board/group doesn't offer", () => {
    const r = CourseInput.safeParse({
      ...base,
      level: "matric",
      classGrade: 9,
      groupId: "science-biology",
      boardId: "lahore",
      subjectId: "computer-science", // only in science-computer
    });
    expect(r.success).toBe(false);
  });

  it("accepts an O Level course with a Cambridge subject and no class/board", () => {
    const r = CourseInput.safeParse({
      ...base,
      code: "OL 5054",
      level: "olevel",
      subjectId: "physics",
    });
    expect(r.success).toBe(true);
  });

  it("rejects a Cambridge level course carrying a class or board", () => {
    const r = CourseInput.safeParse({
      ...base,
      level: "olevel",
      classGrade: 9,
      subjectId: "physics",
    });
    expect(r.success).toBe(false);
  });

  it("accepts a university course with a university and degree", () => {
    const r = CourseInput.safeParse({
      ...base,
      code: "ROBO-1",
      title: "Linear Algebra",
      level: "university",
      university: "University of Lahore",
      degree: "BS Robotics and Artificial Intelligence",
    });
    expect(r.success).toBe(true);
  });
});
