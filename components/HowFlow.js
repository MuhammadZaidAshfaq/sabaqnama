"use client";

import { useState } from "react";

const STEPS = [
  { title: "Snap past papers", body: "Photograph a paper. Every question is read and saved." },
  { title: "AI Exam Radar", body: "See which topics keep coming back, ranked by how likely they are." },
  {
    title: "Mock and honest marking",
    body: "Sit a timed paper, then get marking that shows where marks were lost.",
  },
];

/** The mini picture for each step; `key` remounts it so its animation replays when you switch. */
function StepArt({ step }) {
  if (step === 0)
    return (
      <div className="relative h-24 w-20 overflow-hidden rounded-md border border-ink/15 bg-card shadow-card">
        <div className="space-y-1.5 p-2.5">
          {[100, 80, 90, 60, 85].map((w, i) => (
            <div key={i} className="h-1.5 rounded bg-ink/20" style={{ width: `${w}%` }} />
          ))}
        </div>
        <div className="scan-line absolute inset-x-0 top-0 h-0.5 bg-brand/70" />
      </div>
    );
  if (step === 1)
    return (
      <div className="flex h-24 items-end gap-2">
        {[
          ["bg-pen", 92],
          ["bg-pen", 74],
          ["bg-warm", 52],
          ["bg-brand", 30],
        ].map(([color, h], i) => (
          <div key={i} className="flex h-full w-5 items-end rounded bg-ink/10">
            <div
              className={`bar-y w-full rounded ${color}`}
              style={{ height: `${h}%`, transformOrigin: "bottom", animationDelay: `${i * 90}ms` }}
            />
          </div>
        ))}
      </div>
    );
  return (
    <div className="rounded-lg border border-ink/15 bg-card px-4 py-3 shadow-card">
      <div className="font-mono text-[12px] text-ink-3">Q2 · [10]</div>
      <div className="mt-0.5 font-display text-[28px] leading-none text-brand">7/10</div>
      <div className="mt-1 text-[12px] text-ink-2">Lost: no worked example</div>
    </div>
  );
}

/** A compact 1 → 2 → 3 story under the hero: pick a step to see what it looks like. */
export function HowFlow() {
  const [active, setActive] = useState(0);
  return (
    <section aria-labelledby="flow-title" className="mx-auto max-w-6xl px-4 py-14">
      <h2 id="flow-title" className="font-display text-[28px] leading-tight sm:text-[34px]">
        Three steps, one study plan
      </h2>
      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch">
        {STEPS.map((s, i) => (
          <div key={s.title} className="contents">
            <button
              type="button"
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              aria-pressed={active === i}
              className={`press rounded-xl p-5 text-left transition-[background-color,box-shadow,transform] duration-300 ${
                active === i ? "surface-anchor md:-translate-y-1" : "glass hover:bg-white"
              }`}
            >
              <span className={`font-mono text-[13px] ${active === i ? "text-marker" : "text-ink-3"}`}>
                {i + 1}
              </span>
              <span className="mt-1 block font-display text-[22px] leading-tight">{s.title}</span>
              <span className={`mt-1 block text-[14.5px] ${active === i ? "text-white/80" : "text-ink-2"}`}>
                {s.body}
              </span>
            </button>
            {i < STEPS.length - 1 && (
              <span aria-hidden="true" className="hidden items-center text-ink-3 md:flex">
                →
              </span>
            )}
          </div>
        ))}
      </div>
      <div
        key={active}
        className="page-enter glass mt-4 flex min-h-[148px] items-center justify-center rounded-xl p-6"
        aria-live="polite"
      >
        <StepArt step={active} />
      </div>
    </section>
  );
}
