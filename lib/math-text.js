// Splits text into plain parts and LaTeX parts. Display maths: $$…$$ or \[…\]. Inline maths:
// \(…\) or $…$, where a dollar sign followed by a space or a digit is money, not maths ("$ 5").
// A bare number between two dollar signs with no space ("$0.971$") is maths too; money never
// closes with a dollar sign.
const MATH =
  /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$(?![\s\d])([^$\n]+?)(?<!\s)\$(?!\d)|\$(\d[\d.,]*)\$(?![\d\w])/g;

export function splitMath(text) {
  const source = String(text ?? "");
  const parts = [];
  let last = 0;
  for (const m of source.matchAll(MATH)) {
    if (m.index > last) parts.push({ type: "text", value: source.slice(last, m.index) });
    const display = m[1] ?? m[2];
    parts.push({ type: "math", value: (display ?? m[3] ?? m[4] ?? m[5]).trim(), display: display != null });
    last = m.index + m[0].length;
  }
  if (last < source.length) parts.push({ type: "text", value: source.slice(last) });
  return parts;
}

export const hasMath = (text) => splitMath(text).some((p) => p.type === "math");

// What a model sometimes adds around a question: a "(numerical, 5 marks)" label copied from the
// examples it was shown, and a backslash before a line break (a Markdown hard break).
const LABEL =
  /^\s*\((?:theory|numerical|derivation|design|code|mcq|short|[a-z -]{3,20}),\s*\d+(?:\.\d+)?\s*marks?\)\s*/i;

export function tidyModelText(text) {
  if (typeof text !== "string") return text;
  return text
    .replace(LABEL, "")
    .replace(/(?<!\\)\\\r?\n/g, "\n")
    .replace(/(?<!\\)\\$/, "")
    .trim();
}
