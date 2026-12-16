import { describe, it, expect, beforeAll } from "vitest";
import { call } from "./helpers.js";
import * as register from "@/app/api/auth/register/route.js";
import * as overview from "@/app/api/admin/overview/route.js";
import * as users from "@/app/api/admin/users/route.js";
import * as library from "@/app/api/admin/library/route.js";
import * as libraryPaper from "@/app/api/admin/library/[id]/route.js";
import { getDb, schema } from "@/db";
import { isAdmin, adminEmails } from "@/lib/admin";

const admin = { name: "Site Admin", email: "admin@sabaqnama.app", password: "admin-pass-2026" };
const student = { name: "Sana Malik", email: "sana@example.com", password: "student-pass-1" };

describe("Admin panel", () => {
  let adminCookie, studentCookie, paperId;

  beforeAll(async () => {
    adminCookie = (await call(register.POST, { method: "POST", body: admin })).cookie;
    studentCookie = (await call(register.POST, { method: "POST", body: student })).cookie;
    const db = await getDb();
    const [p] = await db
      .insert(schema.libraryPapers)
      .values({
        level: "matric",
        classGrade: 10,
        subjectId: "physics",
        boardId: "bise-lahore",
        year: 2024,
        session: "annual",
        visibility: "shared",
        status: "ready",
        reportCount: 1,
      })
      .returning({ id: schema.libraryPapers.id });
    paperId = p.id;
  });

  it("TC-84 admin accounts come from ADMIN_EMAILS, case-insensitive", () => {
    expect(adminEmails()).toContain("admin@sabaqnama.app");
    expect(isAdmin({ email: "Admin@Sabaqnama.app" })).toBe(true);
    expect(isAdmin({ email: "sana@example.com" })).toBe(false);
    expect(isAdmin(null)).toBe(false);
  });

  it("TC-85 a student or a logged-out visitor cannot reach any admin endpoint", async () => {
    for (const h of [overview.GET, users.GET, library.GET]) {
      expect((await call(h)).status).toBe(401);
      expect((await call(h, { cookie: studentCookie })).status).toBe(404);
    }
    const res = await call(libraryPaper.PATCH, {
      method: "PATCH",
      cookie: studentCookie,
      params: { id: paperId },
      body: { hidden: true },
    });
    expect(res.status).toBe(404);
  });

  it("TC-86 the admin sees site-wide numbers and can search students", async () => {
    const o = await call(overview.GET, { cookie: adminCookie });
    expect(o.status).toBe(200);
    expect(o.data.users).toBeGreaterThanOrEqual(2);
    expect(o.data.library.reported).toBe(1);
    const all = await call(users.GET, { cookie: adminCookie, path: "/api/admin/users?page=1" });
    expect(all.data.total).toBeGreaterThanOrEqual(2);
    expect(all.data.users[0]).not.toHaveProperty("passwordHash");
    const one = await call(users.GET, { cookie: adminCookie, path: "/api/admin/users?q=sana" });
    expect(one.data.users.map((u) => u.email)).toEqual(["sana@example.com"]);
    const bad = await call(users.GET, { cookie: adminCookie, path: "/api/admin/users?page=0" });
    expect(bad.status).toBe(400);
  });

  it("TC-87 the admin can hide a reported shared paper and restore it", async () => {
    const q = await call(library.GET, { cookie: adminCookie });
    expect(q.data.papers.map((p) => p.id)).toContain(paperId);
    const hide = await call(libraryPaper.PATCH, {
      method: "PATCH",
      cookie: adminCookie,
      params: { id: paperId },
      body: { hidden: true },
    });
    expect(hide.status).toBe(200);
    expect(hide.data.hidden).toBe(true);
    const back = await call(libraryPaper.PATCH, {
      method: "PATCH",
      cookie: adminCookie,
      params: { id: paperId },
      body: { hidden: false },
    });
    expect(back.data.hidden).toBe(false);
    const junk = await call(libraryPaper.PATCH, {
      method: "PATCH",
      cookie: adminCookie,
      params: { id: paperId },
      body: { hidden: "yes" },
    });
    expect(junk.status).toBe(400);
  });
});
