import "server-only";
import { and, eq, gte, count } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ApiError } from "@/lib/http";
import { takeAiCalls } from "@/lib/ai-trace";

// Cost of each AI action in "credits". A paper scan makes two model calls.
// Only successful calls are counted, so a provider outage never eats a student's credits.
export const AI_COST = {
  paper: 2,
  syllabus: 1,
  draftSyllabus: 1,
  retag: 1,
  practice: 1,
  grade: 1,
  mock: 3,
  mockGuides: 2,
  mockGrade: 3,
  solve: 1,
  readAnswer: 1, // one vision call: copy a handwritten answer from a photo
  challenge: 3, // marks three answers
  library: 1, // one vision call: copy out a library paper's questions
};

export function dailyLimit() {
  return Number(process.env.AI_DAILY_LIMIT) || 30;
}

/** Start of today in Pakistan time (UTC+5, no daylight saving). */
export function startOfToday(now = new Date()) {
  const offsetMs = (Number(process.env.APP_UTC_OFFSET_MINUTES) || 300) * 60 * 1000;
  const local = new Date(now.getTime() + offsetMs);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - offsetMs);
}

export async function creditsUsedToday(userId) {
  const db = await getDb();
  const rows = await db
    .select({ kind: schema.aiUsage.kind, n: count() })
    .from(schema.aiUsage)
    .where(
      and(
        eq(schema.aiUsage.userId, userId),
        eq(schema.aiUsage.ok, true),
        gte(schema.aiUsage.createdAt, startOfToday()),
      ),
    )
    .groupBy(schema.aiUsage.kind);
  return rows.reduce((sum, r) => sum + (AI_COST[r.kind] ?? 1) * Number(r.n), 0);
}

/** Throws 429 before we spend money on a model call the user is not allowed to make. */
export async function assertCredits(userId, kind) {
  const used = await creditsUsedToday(userId);
  const limit = dailyLimit();
  if (used + AI_COST[kind] > limit) {
    throw new ApiError(
      429,
      `You've used today's ${limit} AI credits. They reset at midnight (Pakistan time).`,
      { creditsUsed: used, creditsLimit: limit },
    );
  }
}

/** Records one AI action. For a success, the model(s) used and the time taken are stored too. */
export async function recordUsage(userId, kind, ok) {
  const db = await getDb();
  const call = takeAiCalls();
  await db
    .insert(schema.aiUsage)
    .values({ userId, kind, ok, model: ok ? (call.model ?? null) : null, ms: ok ? (call.ms ?? null) : null });
}
