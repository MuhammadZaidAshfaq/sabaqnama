import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { call } from "./helpers.js";
import * as register from "@/app/api/auth/register/route.js";
import * as login from "@/app/api/auth/login/route.js";
import * as logout from "@/app/api/auth/logout/route.js";
import * as me from "@/app/api/auth/me/route.js";
import * as profile from "@/app/api/profile/route.js";
import * as password from "@/app/api/profile/password/route.js";
import { getDb, schema } from "@/db";

const ali = { name: "Ali Raza", email: "ali@example.com", password: "correct-horse-1" };

describe("Authentication", () => {
  let cookie;

  it("TC-01 registers with valid data and starts a session", async () => {
    const res = await call(register.POST, { method: "POST", body: ali });
    expect(res.status).toBe(201);
    expect(res.data.user.email).toBe(ali.email);
    expect(res.cookie).toBeTruthy();
    cookie = res.cookie;
  });

  it("TC-02 rejects an email that is already registered (case-insensitive)", async () => {
    const res = await call(register.POST, { method: "POST", body: { ...ali, email: "ALI@example.com " } });
    expect(res.status).toBe(409);
    expect(res.data.error).toMatch(/already exists/);
  });

  it("TC-03 validates register input on the server", async () => {
    const bad = await call(register.POST, { method: "POST", body: { ...ali, email: "not-an-email" } });
    expect(bad.status).toBe(400);
    expect(bad.data.error).toMatch(/valid email/);
    const short = await call(register.POST, {
      method: "POST",
      body: { ...ali, email: "x@y.com", password: "123" },
    });
    expect(short.status).toBe(400);
    expect(short.data.error).toMatch(/at least 8/);
    const junk = await call(register.POST, { method: "POST", body: "{not json" });
    expect(junk.status).toBe(400);
  });

  it("TC-09 stores only a bcrypt hash, never the password", async () => {
    const db = await getDb();
    const [row] = await db.select().from(schema.users).where(eq(schema.users.email, ali.email));
    expect(row.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(row.passwordHash).not.toContain(ali.password);
  });

  it("TC-04 logs in with the right password, rejects the wrong one with a generic message", async () => {
    const ok = await call(login.POST, { method: "POST", body: { email: ali.email, password: ali.password } });
    expect(ok.status).toBe(200);
    expect(ok.cookie).toBeTruthy();
    const wrong = await call(login.POST, {
      method: "POST",
      body: { email: ali.email, password: "nope-nope" },
    });
    expect(wrong.status).toBe(401);
    const ghost = await call(login.POST, {
      method: "POST",
      body: { email: "ghost@example.com", password: "nope-nope" },
    });
    expect(ghost.data.error).toBe(wrong.data.error);
  });

  it("TC-06 /api/auth/me needs a session and never returns the password hash", async () => {
    expect((await call(me.GET)).status).toBe(401);
    const res = await call(me.GET, { cookie });
    expect(res.status).toBe(200);
    expect(res.data.user.email).toBe(ali.email);
    expect(JSON.stringify(res.data)).not.toMatch(/passwordHash|\$2[aby]\$/);
    expect(res.data.credits).toEqual({ used: 0, limit: 30 });
  });

  it("TC-08 rejects a tampered session cookie", async () => {
    const tampered = cookie.slice(0, -3) + (cookie.endsWith("abc") ? "xyz" : "abc");
    expect((await call(me.GET, { cookie: tampered })).status).toBe(401);
  });

  it("TC-07 logout clears the cookie", async () => {
    const res = await call(logout.POST, { method: "POST", cookie });
    expect(res.status).toBe(200);
    expect(res.cookie).toBeNull();
  });

  it("TC-10 updates profile and changes password", async () => {
    const upd = await call(profile.PATCH, {
      method: "PATCH",
      cookie,
      body: {
        name: "Ali R.",
        university: "University of Lahore",
        program: "BS AI",
        feedbackLanguage: "roman-ur",
      },
    });
    expect(upd.status).toBe(200);
    expect(upd.data.user.feedbackLanguage).toBe("roman-ur");
    const bad = await call(profile.PATCH, {
      method: "PATCH",
      cookie,
      body: { name: "A", feedbackLanguage: "fr" },
    });
    expect(bad.status).toBe(400);

    const wrong = await call(password.PATCH, {
      method: "PATCH",
      cookie,
      body: { currentPassword: "wrong-one", newPassword: "brand-new-pass" },
    });
    expect(wrong.status).toBe(400);
    const right = await call(password.PATCH, {
      method: "PATCH",
      cookie,
      body: { currentPassword: ali.password, newPassword: "brand-new-pass" },
    });
    expect(right.status).toBe(200);
    const relog = await call(login.POST, {
      method: "POST",
      body: { email: ali.email, password: "brand-new-pass" },
    });
    expect(relog.status).toBe(200);
  });

  it("TC-05 locks login after 5 failed attempts in 15 minutes", async () => {
    await call(register.POST, { method: "POST", body: { ...ali, email: "sara@example.com" } });
    for (let i = 0; i < 5; i += 1) {
      await call(login.POST, { method: "POST", body: { email: "sara@example.com", password: "wrong-pass" } });
    }
    const locked = await call(login.POST, {
      method: "POST",
      body: { email: "sara@example.com", password: ali.password },
    });
    expect(locked.status).toBe(429);
  });

  it("TC-34 deleting the account removes the user and ends the session", async () => {
    const res = await call(profile.DELETE, { method: "DELETE", cookie });
    expect(res.status).toBe(200);
    expect((await call(me.GET, { cookie })).status).toBe(401);
  });
});
