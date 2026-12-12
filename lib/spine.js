// Colours that make the grids scannable: one hue per school subject, and a stable fallback
// (picked from the course code) for subjects that have none, such as university courses.
export const SUBJECT_HUES = {
  physics: "#5b4fb0", // indigo
  chemistry: "#14827a", // teal
  mathematics: "#2f5fa8", // cobalt
  biology: "#5f8f6a", // sage
  urdu: "#8a8a2a", // emerald-gold
  english: "#c2603f", // terracotta
  islamiat: "#c98a12", // amber
};

const FALLBACK = ["#0d5c46", "#4f5d95", "#6f8f72", "#c2603f", "#8a6d3b", "#2f7d8a"];

export function spineColor(code = "", subjectId = null) {
  if (subjectId && SUBJECT_HUES[subjectId]) return SUBJECT_HUES[subjectId];
  let hash = 0;
  for (const ch of code) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return FALLBACK[hash % FALLBACK.length];
}
