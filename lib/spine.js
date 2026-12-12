// Each course gets one stable binder-spine colour, picked from its code, so the same
// course looks the same on the dashboard and on the courses page.
const SPINES = ["#0d5c46", "#4f5d95", "#6f8f72", "#c2603f", "#8a6d3b", "#2f7d8a"];

export function spineColor(code = "") {
  let hash = 0;
  for (const ch of code) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return SPINES[hash % SPINES.length];
}
