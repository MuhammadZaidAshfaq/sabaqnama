import { describe, it, expect } from "vitest";
import { call } from "./helpers.js";
import * as register from "@/app/api/auth/register/route.js";
import * as me from "@/app/api/auth/me/route.js";
import * as profile from "@/app/api/profile/route.js";
import { UNIVERSITIES, DEGREES, UNI_SHORT_NAMES } from "@/lib/education";

const reg = (body) =>
  call(register.POST, { method: "POST", body: { name: "Student", password: "password123", ...body } });

describe("Where a student studies", () => {
  it("TC-60 a university student: short name becomes the official HEC name; degree kept", async () => {
    const res = await reg({
      email: "uni@edu.pk",
      studyLevel: "university",
      university: "fast",
      program: "BS AI",
    });
    expect(res.status).toBe(201);
    const u = (await call(me.GET, { cookie: res.cookie })).data.user;
    expect(u.university).toBe("National University of Computer & Emerging Sciences");
    expect(u.program).toBe("BS AI");
    expect(u.boardId).toBeNull();
  });

  it("TC-61 a college student: board, class and group; degree dropped", async () => {
    const res = await reg({
      email: "fsc@edu.pk",
      studyLevel: "inter",
      boardId: "lahore",
      classGrade: 12,
      groupId: "pre-medical",
      program: "should be dropped",
    });
    expect(res.status).toBe(201);
    const u = (await call(me.GET, { cookie: res.cookie })).data.user;
    expect(u).toMatchObject({
      studyLevel: "inter",
      boardId: "lahore",
      classGrade: 12,
      groupId: "pre-medical",
      program: null,
    });
  });

  it("TC-62 rejects a board, class or group that doesn't fit the level", async () => {
    expect((await reg({ email: "a1@edu.pk", studyLevel: "matric", boardId: "biek" })).status).toBe(400);
    expect((await reg({ email: "a2@edu.pk", studyLevel: "matric", classGrade: 12 })).status).toBe(400);
    expect((await reg({ email: "a3@edu.pk", studyLevel: "inter", groupId: "science-biology" })).status).toBe(
      400,
    );
    expect((await reg({ email: "a4@edu.pk", studyLevel: "phd-school" })).status).toBe(400);
  });

  it("TC-63 settings can switch from school to O Level; board fields are cleared", async () => {
    const res = await reg({
      email: "sw@edu.pk",
      studyLevel: "matric",
      boardId: "fbise",
      classGrade: 10,
      groupId: "science-computer",
    });
    const upd = await call(profile.PATCH, {
      method: "PATCH",
      cookie: res.cookie,
      body: {
        name: "Student",
        feedbackLanguage: "en",
        studyLevel: "olevel",
        university: "Beaconhouse",
        boardId: "fbise",
      },
    });
    expect(upd.status).toBe(200);
    expect(upd.data.user).toMatchObject({
      studyLevel: "olevel",
      boardId: null,
      classGrade: null,
      university: "Beaconhouse",
    });
  });

  it("has the HEC list and degrees, with every short name pointing to a listed university", () => {
    expect(UNIVERSITIES.length).toBe(285);
    expect(new Set(UNIVERSITIES.map((u) => u.name)).size).toBe(285);
    expect(UNIVERSITIES.some((u) => u.name.startsWith("Global Institute, Lahore"))).toBe(false); // NOC suspended
    for (const full of Object.values(UNI_SHORT_NAMES))
      expect(UNIVERSITIES.some((u) => u.name === full)).toBe(true);
    expect(DEGREES).toEqual(
      expect.arrayContaining(["MBBS", "BS Computer Science", "BS Robotics and Artificial Intelligence"]),
    );
  });
});
