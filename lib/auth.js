import "server-only";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ApiError } from "@/lib/http";

export const SESSION_COOKIE = "sabaqnama_session";
const SESSION_DAYS = 7;
const BCRYPT_COST = 12;

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 32) return new TextEncoder().encode(secret);
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be set to at least 32 characters in production.");
  }
  return new TextEncoder().encode("dev-only-secret-change-me-dev-only-secret");
}

export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_COST);
export const verifyPassword = (password, hash) => bcrypt.compare(password, hash);

export async function createSessionToken(userId) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

/** Attaches the session cookie to a NextResponse. */
export async function setSessionCookie(response, userId) {
  response.cookies.set(SESSION_COOKIE, await createSessionToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return response;
}

export function clearSessionCookie(response) {
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}

const publicFields = {
  id: schema.users.id,
  name: schema.users.name,
  email: schema.users.email,
  studyLevel: schema.users.studyLevel,
  university: schema.users.university,
  program: schema.users.program,
  boardId: schema.users.boardId,
  classGrade: schema.users.classGrade,
  groupId: schema.users.groupId,
  feedbackLanguage: schema.users.feedbackLanguage,
  createdAt: schema.users.createdAt,
};

async function userFromToken(token) {
  if (!token) return null;
  let userId;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    userId = payload.sub;
  } catch {
    return null; // expired, tampered or signed with an old secret
  }
  const db = await getDb();
  const [user] = await db.select(publicFields).from(schema.users).where(eq(schema.users.id, userId));
  return user ?? null;
}

/** For pages and layouts (Server Components). */
export async function getSessionUser() {
  const store = await cookies();
  return userFromToken(store.get(SESSION_COOKIE)?.value);
}

/** For API route handlers: returns the user or throws 401. */
export async function requireUser(req) {
  const user = await userFromToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!user) throw new ApiError(401, "Please log in to continue.");
  return user;
}
