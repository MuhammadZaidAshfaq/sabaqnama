// Splits text into plain parts and LaTeX parts written between $…$ (inline) or $$…$$ (display).
// A dollar sign followed by a space or a digit is treated as money, not maths ("$ 5", "$5 fee").
const MATH = /\$\$([\s\S]+?)\$\$|\$(?![\s\d])([^$\n]+?)(?<!\s)\$(?!\d)/g;

export function splitMath(text) {
  const source = String(text ?? "");
  const parts = [];
  let last = 0;
  for (const m of source.matchAll(MATH)) {
    if (m.index > last) parts.push({ type: "text", value: source.slice(last, m.index) });
    parts.push({ type: "math", value: (m[1] ?? m[2]).trim(), display: m[1] != null });
    last = m.index + m[0].length;
  }
  if (last < source.length) parts.push({ type: "text", value: source.slice(last) });
  return parts;
}

export const hasMath = (text) => splitMath(text).some((p) => p.type === "math");
