import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { json } from "@/lib/http";
import { aiProvider, aiConfigured } from "@/lib/ai";

export async function GET() {
  try {
    const db = await getDb();
    await db.execute(sql`select 1`);
    return json({
      ok: true,
      database: "up",
      ai: aiProvider() === "mock" ? "mock" : aiConfigured() ? `configured (${aiProvider()})` : "missing",
    });
  } catch (err) {
    console.error("[health]", err);
    return json({ ok: false, database: "down" }, 503);
  }
}
