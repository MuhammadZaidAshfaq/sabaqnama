"use client";

import { useEffect, useState } from "react";
import "katex/dist/katex.min.css";
import { splitMath, tidyModelText } from "@/lib/math-text";

let katexLoad;
const loadKatex = () => (katexLoad ??= import("katex").then((m) => m.default));

/**
 * Text that may contain maths written as LaTeX between $ signs. Plain text renders as is; KaTeX
 * is only downloaded when the text really contains maths. Until it arrives the LaTeX shows raw.
 */
export function MathText({ text: raw }) {
  const text = tidyModelText(raw);
  const parts = splitMath(text);
  const needsMath = parts.some((p) => p.type === "math");
  const [katex, setKatex] = useState(null);

  useEffect(() => {
    if (!needsMath || katex) return undefined;
    let live = true;
    loadKatex().then((k) => live && setKatex(() => k));
    return () => {
      live = false;
    };
  }, [needsMath, katex]);

  if (!needsMath) return text ?? null;
  return parts.map((p, i) => {
    if (p.type === "text") return <span key={i}>{p.value}</span>;
    if (!katex) return <code key={i}>{p.value}</code>;
    const html = katex.renderToString(p.value, {
      displayMode: p.display,
      throwOnError: false,
      strict: "ignore",
    });
    return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
  });
}
