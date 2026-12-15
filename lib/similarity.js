// Content-level duplicate check for the shared library: the same paper uploaded again under a
// different year, session or paper code. Each paper becomes a set of 3-word phrases from its
// questions; two papers whose sets overlap heavily (Jaccard similarity) are the same paper.

const words = (text) =>
  String(text ?? "")
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);

/** All 3-word phrases across a paper's question texts. */
export function shingles(texts) {
  const set = new Set();
  for (const t of texts) {
    const w = words(t);
    for (let i = 0; i + 2 < w.length; i += 1) set.add(`${w[i]} ${w[i + 1]} ${w[i + 2]}`);
  }
  return set;
}

export function jaccard(a, b) {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const x of a) if (b.has(x)) shared += 1;
  return shared / (a.size + b.size - shared);
}

/**
 * newTexts: the new paper's question texts. candidates: [{ id, texts }].
 * Returns { id, similarity } of the closest candidate at or above `threshold`, or null.
 */
export function findContentDuplicate(newTexts, candidates, threshold = 0.6) {
  const mine = shingles(newTexts);
  if (mine.size < 12) return null; // too little text to judge
  let best = null;
  for (const c of candidates) {
    const similarity = jaccard(mine, shingles(c.texts));
    if (similarity >= threshold && (!best || similarity > best.similarity)) best = { id: c.id, similarity };
  }
  return best;
}
