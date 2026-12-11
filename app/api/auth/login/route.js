import { and, eq, gte, count } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, readJson, json, ApiError } from "@/lib/http";
import { LoginInput } from "@/lib/validators";
import { verifyPassword, setSessionCookie } from "@/lib/auth";

const MAX_FAILURES = 5;
const WINDOW_MINUTES = 15;

export const POST = route(async (req) => {
  const { email, password } = await readJson(req, LoginInput);
  const db = await getDb();

  // Rate limit: 5 wrong passwords for one email in 15 minutes locks it for a while.
  const since = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000);
  const [{ failures }] = await db
    .select({ failures: count() })
    .from(schema.authAttempts)
    .where(
      and(
        eq(schema.authAttempts.email, email),
        eq(schema.authAttempts.succeeded, false),
        gte(schema.authAttempts.createdAt, since),
      ),
    );
  if (failures >= MAX_FAILURES) {
    throw new ApiError(429, `Too many failed attempts. Try again in ${WINDOW_MINUTES} minutes.`);
  }

  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email));
  const ok = user ? await verifyPassword(password, user.passwordHash) : false;
  await db.insert(schema.authAttempts).values({ email, succeeded: ok });
  // Same message for "no such email" and "wrong password", so emails can't be probed.
  if (!ok) throw new ApiError(401, "Email or password is incorrect.");

  return setSessionCookie(json({ user: { id: user.id, name: user.name, email: user.email } }), user.id);
});
