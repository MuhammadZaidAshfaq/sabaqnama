import "server-only";

const words = (s) => new Set(s.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);

/** Jaccard similarity of two texts' word sets (0 = nothing shared, 1 = same words). */
export function similarity(a, b) {
  const A = words(a);
  const B = words(b);
  if (!A.size || !B.size) return 0;
  let shared = 0;
  for (const w of A) if (B.has(w)) shared += 1;
  return shared / (A.size + B.size - shared);
}

export const roundHalf = (x) => Math.round(x * 2) / 2;

export function median(values) {
  const v = values.filter((x) => typeof x === "number" && x > 0).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

/** Makes the marking guide add up exactly to the target total (models sometimes miscount). */
export function normaliseGuide(guide, total) {
  const sum = guide.reduce((s, p) => s + p.marks, 0);
  if (Math.abs(sum - total) < 0.01) return guide.map((p) => ({ point: p.point.trim(), marks: p.marks }));
  const scaled = guide.map((p) => ({
    point: p.point.trim(),
    marks: Math.max(0.5, roundHalf((p.marks / sum) * total)),
  }));
  const diff = roundHalf(total - scaled.reduce((s, p) => s + p.marks, 0));
  const last = scaled[scaled.length - 1];
  last.marks = Math.max(0.5, roundHalf(last.marks + diff));
  return scaled;
}

/** Clamp every awarded mark to [0, max] in 0.5 steps; the total is computed here, not by the AI. */
export function scoreAttempt(guide, grade) {
  const byIndex = new Map(grade.points.map((p) => [p.index, p]));
  const points = guide.map((g, i) => {
    const p = byIndex.get(i);
    const awarded = p ? Math.min(g.marks, Math.max(0, roundHalf(p.awarded))) : 0;
    return { point: g.point, max: g.marks, awarded, comment: p?.comment?.trim() || "Not addressed." };
  });
  return { points, score: points.reduce((s, p) => s + p.awarded, 0) };
}
