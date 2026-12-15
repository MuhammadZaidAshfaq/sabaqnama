// The public /status page: how the AI has been doing, from the ai_usage log. Aggregates only
// (counts, success rates, response times); nothing about any student is shown.

const median = (xs) => {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
const p90 = (xs) =>
  xs.length ? [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * 0.9))] : null;

/** rows: [{ ok, model, ms, createdAt }] from the last day(s). */
export function summarizeStatus(rows) {
  const ok = rows.filter((r) => r.ok);
  const providers = new Map();
  for (const r of ok) {
    if (!r.model) continue;
    for (const m of r.model.split(", ")) {
      const name = m.split(":")[0];
      const p = providers.get(name) ?? { name, calls: 0, times: [] };
      p.calls += 1;
      if (r.ms != null) p.times.push(r.ms);
      providers.set(name, p);
    }
  }
  return {
    calls: rows.length,
    successRate: rows.length ? Math.round((1000 * ok.length) / rows.length) / 10 : null,
    medianMs: median(ok.map((r) => r.ms).filter((x) => x != null)),
    p90Ms: p90(ok.map((r) => r.ms).filter((x) => x != null)),
    providers: [...providers.values()]
      .map((p) => ({ name: p.name, calls: p.calls, medianMs: median(p.times) }))
      .sort((a, b) => b.calls - a.calls),
  };
}
