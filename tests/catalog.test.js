import { describe, it, expect } from "vitest";
import {
  BOARDS,
  BOARD_BY_ID,
  REGIONS,
  LEVELS,
  boardsFor,
  subjectsFor,
  slotStatus,
  validateSlot,
  libraryYears,
  slotLabel,
  courseFor,
  subjectLabelFor,
  CAMBRIDGE_SUBJECTS,
} from "@/lib/catalog";

const now = new Date("2026-12-11T00:00:00Z");

describe("Catalog", () => {
  it("lists all 29 SSC/HSSC boards by region, each with a unique id and an https/http website", () => {
    expect(BOARDS).toHaveLength(29);
    const byRegion = Object.fromEntries(
      REGIONS.map((r) => [r.id, BOARDS.filter((b) => b.region === r.id).length]),
    );
    expect(byRegion).toEqual({ federal: 1, punjab: 9, kp: 8, sindh: 7, balochistan: 1, ajk: 1, private: 2 });
    expect(new Set(BOARDS.map((b) => b.id)).size).toBe(29);
    for (const b of BOARDS) expect(b.website).toMatch(/^https?:\/\/[a-z0-9.-]+\.[a-z]+/);
  });

  it("knows Karachi's split boards and the private boards", () => {
    expect(BOARD_BY_ID.bsek.levels).toEqual(["matric"]);
    expect(BOARD_BY_ID.biek.levels).toEqual(["inter"]);
    expect(boardsFor("matric").some((b) => b.id === "biek")).toBe(false);
    expect(boardsFor("inter")).toHaveLength(28);
    expect(BOARD_BY_ID.akueb.name).toBe("Aga Khan University Examination Board");
  });

  it("groups subjects by stream and only offers Sindhi on Sindh boards", () => {
    const ids = (lvl, opts) => subjectsFor(lvl, opts).map((s) => s.id);
    expect(ids("inter", { group: "pre-medical" })).toEqual(
      expect.arrayContaining(["biology", "chemistry", "physics"]),
    );
    expect(ids("inter", { group: "pre-medical" })).not.toContain("mathematics");
    expect(ids("inter", { group: "pre-engineering" })).toContain("mathematics");
    expect(ids("inter", { group: "ics" })).toEqual(
      expect.arrayContaining(["computer-science", "mathematics"]),
    );
    expect(ids("matric", { group: "science-computer", boardId: "lahore" })).not.toContain("sindhi");
    expect(ids("matric", { group: "science-biology", boardId: "sukkur" })).toContain("sindhi");
  });

  it("has Cambridge codes and the four levels", () => {
    expect(LEVELS.map((l) => l.id)).toEqual(["matric", "inter", "olevel", "alevel"]);
    const code = (lvl, id) => CAMBRIDGE_SUBJECTS[lvl].find((s) => s.id === id).code;
    expect(code("olevel", "physics")).toBe("5054");
    expect(code("olevel", "mathematics-d")).toBe("4024");
    expect(code("alevel", "computer-science")).toBe("9618");
    expect(code("alevel", "mathematics")).toBe("9709");
  });

  it("marks the 2020 and 2021 exceptions", () => {
    const base = {
      level: "inter",
      classGrade: 12,
      subjectId: "physics",
      boardId: "fbise",
      session: "annual",
    };
    expect(slotStatus({ ...base, year: 2020 }).status).toBe("none");
    expect(slotStatus({ ...base, year: 2020, session: "supplementary" }).status).toBe("open");
    expect(slotStatus({ ...base, year: 2021 }).status).toBe("open");
    expect(slotStatus({ ...base, subjectId: "english", year: 2021 }).status).toBe("none");
    expect(
      slotStatus({ ...base, level: "matric", classGrade: 10, boardId: "lahore", year: 2020 }).status,
    ).toBe("partial");
    expect(slotStatus({ level: "olevel", subjectId: "physics", year: 2020, session: "june" }).status).toBe(
      "none",
    );
    expect(
      slotStatus({ level: "olevel", subjectId: "physics", year: 2020, session: "november" }).status,
    ).toBe("open");
  });

  it("validates slots, years and labels", () => {
    expect(libraryYears(now)).toEqual([2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017]);
    const ok = {
      level: "matric",
      classGrade: 9,
      subjectId: "biology",
      boardId: "peshawar",
      year: 2024,
      session: "annual",
    };
    expect(validateSlot(ok, now)).toBeNull();
    expect(validateSlot({ ...ok, year: 2016 }, now)).toMatch(/last 10 years/);
    expect(validateSlot({ ...ok, classGrade: 11 }, now)).toMatch(/class/);
    expect(
      validateSlot(
        { level: "olevel", subjectId: "physics", classGrade: 9, year: 2024, session: "june" },
        now,
      ),
    ).toMatch(/no class/);
    expect(slotLabel({ ...ok, paperCode: "" })).toBe("Biology · Class 9 · BISE Peshawar · Annual 2024");
    expect(
      slotLabel({ level: "olevel", subjectId: "physics", year: 2024, session: "june", paperCode: "22" }),
    ).toBe("O Level Physics (5054) · May/June 2024 · Paper 22");
    expect(courseFor({ level: "inter", classGrade: 11, subjectId: "computer-science" })).toEqual({
      code: "CS-11",
      title: "Computer Science · Class 11",
    });
    expect(courseFor({ level: "olevel", subjectId: "physics" }).code).toBe("OL 5054");
  });

  it("describes a course in plain English for the AI to draft a syllabus from", () => {
    expect(
      subjectLabelFor({ level: "matric", classGrade: 9, boardId: "lahore", subjectId: "physics", title: "x" }),
    ).toBe("Physics — Class 9 (SSC Part I), BISE Lahore (Pakistan)");
    expect(subjectLabelFor({ level: "olevel", subjectId: "physics", title: "x" })).toBe(
      "Physics — Cambridge O Level",
    );
    expect(
      subjectLabelFor({
        level: "university",
        university: "University of Lahore",
        degree: "BS Robotics and Artificial Intelligence",
        title: "Linear Algebra",
      }),
    ).toBe("Linear Algebra, a course in BS Robotics and Artificial Intelligence at University of Lahore");
    expect(subjectLabelFor({ level: null, title: "My Old Course" })).toBe("My Old Course");
  });
});
