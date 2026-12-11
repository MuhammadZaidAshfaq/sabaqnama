import { describe, it, expect, beforeAll } from "vitest";
import { call, PNG } from "./helpers.js";
import * as register from "@/app/api/auth/register/route.js";
import * as me from "@/app/api/auth/me/route.js";
import * as profile from "@/app/api/profile/route.js";
import * as courses from "@/app/api/courses/route.js";
import * as syllabus from "@/app/api/courses/[id]/syllabus/route.js";
import * as paperRoute from "@/app/api/papers/[id]/route.js";
import * as library from "@/app/api/library/route.js";
import * as libPaper from "@/app/api/library/[id]/route.js";
import * as libFile from "@/app/api/library/[id]/file/route.js";
import * as report from "@/app/api/library/[id]/report/route.js";
import * as add from "@/app/api/library/[id]/add/route.js";

const YEAR = new Date().getFullYear() - 1;

function libForm(meta, files) {
  const form = new FormData();
  for (const [k, v] of Object.entries(meta)) if (v !== undefined && v !== null) form.set(k, String(v));
  for (const f of files ?? [new File([PNG], "page1.png", { type: "image/png" })]) form.append("files", f);
  return form;
}

const physics12 = {
  level: "inter",
  classGrade: 12,
  subjectId: "physics",
  boardId: "lahore",
  year: YEAR,
  session: "annual",
  paperCode: "Group I",
};

const signUp = async (name, email) =>
  (await call(register.POST, { method: "POST", body: { name, email, password: "password123" } })).cookie;
const credits = async (cookie) => (await call(me.GET, { cookie })).data.credits.used;
const upload = (cookie, meta, files) =>
  call(library.POST, { method: "POST", cookie, form: libForm(meta, files) });

let A, B, C, D, sharedId, privateId;

beforeAll(async () => {
  A = await signUp("Ayesha", "ayesha@lib.pk");
  B = await signUp("Bilal", "bilal@lib.pk");
  C = await signUp("Chand", "chand@lib.pk");
  D = await signUp("Danish", "danish@lib.pk");
});

describe("Past-paper library", () => {
  it("TC-47 adds a board paper to the shared library (1 credit) and copies out its questions", async () => {
    const before = await credits(A);
    const res = await upload(A, physics12);
    expect(res.status).toBe(201);
    expect(res.data.count).toBeGreaterThan(0);
    expect(res.data.paper.visibility).toBe("shared");
    expect(res.data.paper.label).toBe(`Physics · Class 12 · BISE Lahore · Annual ${YEAR} · Group I`);
    expect(await credits(A)).toBe(before + 1);
    sharedId = res.data.paper.id;
  });

  it("TC-48 rejects slots the catalog doesn't allow, before any AI call", async () => {
    const before = await credits(A);
    const cases = [
      [{ ...physics12, subjectId: "biology", classGrade: 13 }, /class/i],
      [{ ...physics12, boardId: "nowhere" }, /board/i],
      [{ ...physics12, boardId: "bsek" }, /doesn't set Intermediate/],
      [{ ...physics12, subjectId: "sindhi" }, /doesn't offer/],
      [{ ...physics12, year: 2020 }, /cancelled across Pakistan in 2020/],
      [{ ...physics12, subjectId: "english", year: 2021 }, /elective subjects only/],
      [{ ...physics12, year: YEAR - 15 }, /last 10 years/],
      [{ level: "olevel", subjectId: "physics", year: 2020, session: "june" }, /May\/June 2020/],
      [{ level: "olevel", subjectId: "physics", year: YEAR, session: "annual" }, /session/],
      [{ ...physics12, paperCode: "<b>" }, /Paper \/ group/],
    ];
    for (const [meta, message] of cases) {
      const res = await upload(A, meta);
      expect(res.status, JSON.stringify(meta)).toBe(400);
      expect(res.data.error).toMatch(message);
    }
    expect(await credits(A)).toBe(before);
  });

  it("TC-49 allows the partially held 2020 Punjab Class 10 papers and Sindhi for Sindh boards", async () => {
    const punjab10 = await upload(A, {
      level: "matric",
      classGrade: 10,
      subjectId: "chemistry",
      boardId: "multan",
      year: 2020,
      session: "annual",
    });
    expect(punjab10.status).toBe(201);
    const sindhi = await upload(A, {
      level: "matric",
      classGrade: 9,
      subjectId: "sindhi",
      boardId: "hyderabad",
      year: YEAR,
      session: "annual",
    });
    expect(sindhi.status).toBe(201);
  });

  it("TC-50 the same slot can't be added twice, but Group II is a different paper", async () => {
    const dup = await upload(B, { ...physics12, paperCode: "group i" });
    expect(dup.status).toBe(409);
    expect(dup.data.paperId).toBe(sharedId);
    const group2 = await upload(B, { ...physics12, paperCode: "Group II" });
    expect(group2.status).toBe(201);
  });

  it("TC-51 a non-paper photo is rejected and nothing is kept", async () => {
    const selfie = new File([Buffer.concat([PNG, Buffer.from("NOT_A_PAPER")])], "selfie.png", {
      type: "image/png",
    });
    const res = await upload(A, { ...physics12, year: YEAR - 1 }, [selfie]);
    expect(res.status).toBe(422);
    const grid = await call(library.GET, {
      cookie: A,
      path: `/api/library?level=inter&classGrade=12&boardId=lahore&subjectId=physics`,
    });
    const row = grid.data.grid.rows.find((r) => r.year === YEAR - 1);
    expect(row.cells[0].papers).toHaveLength(0);
  });

  it("TC-52 every student can browse shared papers: subject counts, grid with notes, paper and pages", async () => {
    const summary = await call(library.GET, {
      cookie: B,
      path: "/api/library?level=inter&classGrade=12&boardId=lahore",
    });
    expect(summary.status).toBe(200);
    const phy = summary.data.subjects.find((s) => s.id === "physics");
    expect(phy.paperCount).toBe(2);
    expect(summary.data.subjects.some((s) => s.id === "sindhi")).toBe(false); // not a Punjab subject

    const grid = await call(library.GET, {
      cookie: B,
      path: "/api/library?level=inter&classGrade=12&boardId=lahore&subjectId=physics",
    });
    expect(grid.data.grid.rows).toHaveLength(10);
    const row = grid.data.grid.rows.find((r) => r.year === YEAR);
    expect(row.cells[0].papers.map((p) => p.paperCode)).toEqual(["Group I", "Group II"]);
    const covid = grid.data.grid.rows.find((r) => r.year === 2020);
    if (covid) expect(covid.cells[0].status).toBe("none");

    const view = await call(libPaper.GET, { cookie: B, params: { id: sharedId } });
    expect(view.status).toBe(200);
    expect(view.data.paper.mine).toBe(false);
    expect(view.data.board.website).toBe("https://www.biselahore.com");
    expect(view.data.questions.length).toBeGreaterThan(0);
    expect(JSON.stringify(view.data)).not.toMatch(/uploader|ayesha@lib\.pk|"key"/);
    const page = await call(libFile.GET, {
      cookie: B,
      params: { id: sharedId },
      path: "/api/library/x/file?i=0",
    });
    expect(page.status).toBe(200);
  });

  it("TC-53 O/A Level papers stay private to the student who added them", async () => {
    const res = await upload(A, {
      level: "alevel",
      subjectId: "mathematics",
      year: YEAR,
      session: "november",
      paperCode: "12",
    });
    expect(res.status).toBe(201);
    expect(res.data.paper.visibility).toBe("private");
    privateId = res.data.paper.id;
    expect((await call(libPaper.GET, { cookie: B, params: { id: privateId } })).status).toBe(404);
    expect(
      (await call(libFile.GET, { cookie: B, params: { id: privateId }, path: "/api/library/x/file?i=0" }))
        .status,
    ).toBe(404);
    const theirs = await call(library.GET, {
      cookie: B,
      path: "/api/library?level=alevel&subjectId=mathematics",
    });
    expect(theirs.data.grid.filled).toBe(0);
    const mine = await call(library.GET, {
      cookie: A,
      path: "/api/library?level=alevel&subjectId=mathematics",
    });
    expect(mine.data.grid.filled).toBe(1);
    // the same Cambridge paper can be added by another student for themselves
    const again = await upload(B, {
      level: "alevel",
      subjectId: "mathematics",
      year: YEAR,
      session: "november",
      paperCode: "12",
    });
    expect(again.status).toBe(201);
  });

  it("TC-54 only the uploader can delete; others get 403", async () => {
    expect((await call(libPaper.DELETE, { cookie: B, params: { id: sharedId } })).status).toBe(403);
    const mine = await upload(C, { ...physics12, session: "supplementary" });
    expect((await call(libPaper.DELETE, { cookie: C, params: { id: mine.data.paper.id } })).status).toBe(200);
    expect((await call(libPaper.GET, { cookie: C, params: { id: mine.data.paper.id } })).status).toBe(404);
  });

  it("TC-55 practise a library paper in a new course; questions copied, library files untouched", async () => {
    const res = await call(add.POST, { method: "POST", cookie: B, params: { id: sharedId }, body: {} });
    expect(res.status).toBe(201);
    expect(res.data.tagged).toBe(false); // the new course has no syllabus yet
    expect(res.data.note).toMatch(/syllabus/);
    const copy = await call(paperRoute.GET, { cookie: B, params: { id: res.data.paperId } });
    expect(copy.data.paper.term).toBe("Annual");
    expect(copy.data.paper.university).toBe("BISE Lahore");
    expect(copy.data.questions.length).toBe(res.data.questionCount);
    const list = await call(courses.GET, { cookie: B });
    expect(list.data.courses.find((c) => c.id === res.data.courseId).code).toBe("PHY-12");

    const again = await call(add.POST, { method: "POST", cookie: B, params: { id: sharedId }, body: {} });
    expect(again.status).toBe(409);

    // deleting the copy doesn't touch the shared paper
    expect((await call(paperRoute.DELETE, { cookie: B, params: { id: res.data.paperId } })).status).toBe(200);
    expect(
      (await call(libFile.GET, { cookie: A, params: { id: sharedId }, path: "/api/library/x/file?i=0" }))
        .status,
    ).toBe(200);
  });

  it("TC-56 practise in a course with a syllabus: questions are tagged (1 credit)", async () => {
    const courseId = (
      await call(courses.POST, {
        method: "POST",
        cookie: B,
        body: { code: "PHY-XII", title: "FSc Physics", examType: "final" },
      })
    ).data.course.id;
    await call(syllabus.POST, {
      method: "POST",
      cookie: B,
      params: { id: courseId },
      body: {
        outline:
          "Physics XII outline\nElectrostatics and electric field\nCurrent electricity and circuits\nElectromagnetism and induction\nModern physics and nuclear physics",
      },
    });
    const before = await credits(B);
    const res = await call(add.POST, {
      method: "POST",
      cookie: B,
      params: { id: sharedId },
      body: { courseId },
    });
    expect(res.status).toBe(201);
    expect(res.data.tagged).toBe(true);
    expect(await credits(B)).toBe(before + 1);
    // someone else's course id is rejected
    const foreign = await call(add.POST, {
      method: "POST",
      cookie: A,
      params: { id: sharedId },
      body: { courseId },
    });
    expect(foreign.status).toBe(404);
  });

  it("TC-57 reports: one per student, not your own, hidden after three", async () => {
    expect(
      (
        await call(report.POST, {
          method: "POST",
          cookie: A,
          params: { id: sharedId },
          body: { reason: "unreadable" },
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call(report.POST, {
          method: "POST",
          cookie: B,
          params: { id: sharedId },
          body: { reason: "nope" },
        })
      ).status,
    ).toBe(400);
    const first = await call(report.POST, {
      method: "POST",
      cookie: B,
      params: { id: sharedId },
      body: { reason: "unreadable" },
    });
    expect(first.status).toBe(201);
    expect(first.data.hidden).toBe(false);
    expect(
      (
        await call(report.POST, {
          method: "POST",
          cookie: B,
          params: { id: sharedId },
          body: { reason: "duplicate" },
        })
      ).status,
    ).toBe(409);
    await call(report.POST, {
      method: "POST",
      cookie: C,
      params: { id: sharedId },
      body: { reason: "wrong-details" },
    });
    const third = await call(report.POST, {
      method: "POST",
      cookie: D,
      params: { id: sharedId },
      body: { reason: "not-a-paper" },
    });
    expect(third.data.hidden).toBe(true);
    expect((await call(libPaper.GET, { cookie: D, params: { id: sharedId } })).status).toBe(404);
    // the uploader still sees it, marked hidden
    const own = await call(libPaper.GET, { cookie: A, params: { id: sharedId } });
    expect(own.data.paper.hidden).toBe(true);
  });

  it("TC-58 deleting an account removes private papers but keeps shared ones", async () => {
    const shared = await upload(D, { ...physics12, subjectId: "chemistry" });
    const priv = await upload(D, {
      level: "olevel",
      subjectId: "physics",
      year: YEAR,
      session: "june",
      paperCode: "22",
    });
    expect((await call(profile.DELETE, { method: "DELETE", cookie: D })).status).toBe(200);
    expect((await call(libPaper.GET, { cookie: A, params: { id: shared.data.paper.id } })).status).toBe(200);
    const view = await call(libPaper.GET, { cookie: A, params: { id: shared.data.paper.id } });
    expect(view.data.paper.mine).toBe(false);
    // private one is gone for everyone (nobody else could see it anyway; check it no longer counts)
    expect(priv.status).toBe(201);
    const grid = await call(library.GET, { cookie: A, path: "/api/library?level=olevel&subjectId=physics" });
    expect(grid.data.grid.filled).toBe(0);
  });

  it("TC-59 browsing requires a session and a class + board for board levels", async () => {
    expect(
      (await call(library.GET, { path: "/api/library?level=inter&classGrade=12&boardId=lahore" })).status,
    ).toBe(401);
    expect((await call(library.GET, { cookie: A, path: "/api/library?level=inter" })).status).toBe(400);
    expect((await call(libPaper.GET, { cookie: A, params: { id: "not-a-uuid" } })).status).toBe(404);
  });
});
