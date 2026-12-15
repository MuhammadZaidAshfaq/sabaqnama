import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, asc, desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ApiError } from "@/lib/http";

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no 0/o, 1/l/i: easy to read aloud

/** A short, unguessable share code, e.g. "k7m2xq9r". */
export function newChallengeCode() {
  return [...randomBytes(8)].map((b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** "Zaid Ashfaq" → "Zaid A." — how a name is shown to other people on a challenge. */
export function publicName(name) {
  const [first, ...rest] = String(name ?? "")
    .trim()
    .split(/\s+/);
  return rest.length ? `${first} ${rest.at(-1)[0].toUpperCase()}.` : first || "A student";
}

export async function getChallengeByCode(code) {
  if (!/^[a-z2-9]{8}$/.test(code ?? "")) throw new ApiError(404, "This challenge link is not valid.");
  const db = await getDb();
  const [row] = await db
    .select({ challenge: schema.challenges, ownerName: schema.users.name })
    .from(schema.challenges)
    .innerJoin(schema.users, eq(schema.challenges.ownerId, schema.users.id))
    .where(eq(schema.challenges.code, code));
  if (!row) throw new ApiError(404, "This challenge link is not valid.");
  return { ...row.challenge, ownerName: publicName(row.ownerName) };
}

/** Scores so far, best first (ties: who finished first). Only names and totals are shared. */
export async function leaderboard(challengeId, userId) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.challengeEntries)
    .where(eq(schema.challengeEntries.challengeId, challengeId))
    .orderBy(desc(schema.challengeEntries.score), asc(schema.challengeEntries.createdAt));
  return rows.map((r) => ({ name: r.name, score: r.score, total: r.total, isMe: r.userId === userId }));
}

export async function myEntry(challengeId, userId) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(schema.challengeEntries)
    .where(
      and(eq(schema.challengeEntries.challengeId, challengeId), eq(schema.challengeEntries.userId, userId)),
    );
  return row ?? null;
}
