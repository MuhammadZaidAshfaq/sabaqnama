import Link from "next/link";
import { gte, sql, desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { summarizeStatus } from "@/lib/status";
import { aiProvider, aiSummary } from "@/lib/ai";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Status", description: "Is Sabaqnama's AI working right now?" };
export const revalidate = 60; // rebuilt at most once a minute

const DAY = 86_400_000;
const secs = (ms) => (ms == null ? "–" : `${(ms / 1000).toFixed(1)} s`);

async function load() {
  try {
    const db = await getDb();
    await db.execute(sql`select 1`);
    const since = new Date(Date.now() - 7 * DAY);
    const rows = await db
      .select({
        ok: schema.aiUsage.ok,
        model: schema.aiUsage.model,
        ms: schema.aiUsage.ms,
        createdAt: schema.aiUsage.createdAt,
      })
      .from(schema.aiUsage)
      .where(gte(schema.aiUsage.createdAt, since))
      .orderBy(desc(schema.aiUsage.createdAt))
      .limit(5000);
    const dayAgo = Date.now() - DAY;
    const days = Array.from({ length: 7 }, (_, i) => {
      const start = Date.now() - (7 - i) * DAY;
      const list = rows.filter((r) => {
        const t = new Date(r.createdAt).getTime();
        return t >= start && t < start + DAY;
      });
      return { i, calls: list.length, ok: list.filter((r) => r.ok).length };
    });
    return {
      database: true,
      today: summarizeStatus(rows.filter((r) => new Date(r.createdAt).getTime() >= dayAgo)),
      days,
    };
  } catch (err) {
    console.error("[status]", err);
    return { database: false, today: summarizeStatus([]), days: [] };
  }
}

function Tile({ label, value }) {
  return (
    <div className="glass rounded-xl p-4">
      <div className="text-[13px] text-ink-3">{label}</div>
      <div className="mt-1 font-display text-[34px] leading-none">{value}</div>
    </div>
  );
}

/** Public status page: database up, AI success rate and speed (aggregates only, no student data). */
export default async function StatusPage() {
  const { database, today, days } = await load();
  const providers = aiProvider() === "mock" ? { text: "mock", vision: "mock" } : aiSummary();
  const healthy = database && (today.successRate == null || today.successRate >= 90);
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <div className="flex items-center justify-between">
        <Logo />
        <Link href="/" className="text-[14px] text-ink-2 hover:text-ink">
          sabaqnama.vercel.app
        </Link>
      </div>
      <h1 className="mt-10 font-display text-[44px] leading-tight">Status</h1>
      <p
        className={`mt-2 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[15px] ${healthy ? "bg-marker-soft text-moss" : "bg-pen-soft text-pen-dark"}`}
      >
        <span className={`h-2 w-2 rounded-full ${healthy ? "bg-moss" : "bg-pen"}`} aria-hidden="true" />
        {!database
          ? "The database is not answering"
          : healthy
            ? "Everything is working"
            : "Some AI requests are failing"}
      </p>

      <h2 className="mt-9 font-display text-[24px]">AI in the last 24 hours</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Requests" value={today.calls} />
        <Tile label="Succeeded" value={today.successRate == null ? "–" : `${today.successRate}%`} />
        <Tile label="Typical time" value={secs(today.medianMs)} />
        <Tile label="Slowest 10%" value={secs(today.p90Ms)} />
      </div>

      {today.providers.length > 0 && (
        <table className="mt-5 w-full text-left text-[15px]">
          <thead className="text-[13px] text-ink-3">
            <tr>
              <th className="py-2 font-medium">Provider</th>
              <th className="py-2 font-medium">Requests answered</th>
              <th className="py-2 font-medium">Typical time</th>
            </tr>
          </thead>
          <tbody>
            {today.providers.map((p) => (
              <tr key={p.name} className="border-t border-line">
                <td className="py-2 font-mono">{p.name}</td>
                <td className="py-2">{p.calls}</td>
                <td className="py-2">{secs(p.medianMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {days.some((d) => d.calls > 0) && (
        <>
          <h2 className="mt-9 font-display text-[24px]">Last 7 days</h2>
          <div className="mt-3 flex h-24 items-end gap-2" aria-label="Successful AI requests per day">
            {days.map((d) => {
              const max = Math.max(1, ...days.map((x) => x.calls));
              return (
                <div key={d.i} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={`w-full rounded-t ${d.calls && d.ok / d.calls < 0.9 ? "bg-pen" : "bg-brand"}`}
                      style={{ height: `${(d.calls / max) * 100}%`, minHeight: d.calls ? 3 : 0 }}
                      title={`${d.ok} of ${d.calls} succeeded`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <p className="mt-9 text-[14px] text-ink-3">
        Text tasks are answered by{" "}
        {Array.isArray(providers.text) ? providers.text.join(" → ") : providers.text}; photos are read by{" "}
        {Array.isArray(providers.vision) ? providers.vision.join(" → ") : providers.vision}. If one provider
        fails or is slow, the next takes over. Updated every minute.
      </p>
    </main>
  );
}
