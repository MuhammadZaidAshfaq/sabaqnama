"use client";

import { useEffect, useRef, useState } from "react";

/* Three small "proof" decks so the hero can show, in one glance, that Sabaqnama covers
 * university, O-Level and FSc papers alike. AI-101 is the user's real course on this
 * account; Physics and Biology are clearly-labelled sample decks, invented for the demo
 * in the same spirit as the AI-101 sample course already shown elsewhere in the app —
 * no real board or Cambridge paper text is reproduced. */
const DECKS = {
  "ai-101": {
    tab: "AI-101 · Uni",
    examLabel: "Final examination · Fall 2024",
    title: "AI-101 Introduction to AI",
    marks: "Marks: 50",
    rows: [
      { n: "Q1", t: "Compare BFS and DFS in terms of completeness and complexity.", m: 8 },
      { n: "Q2", t: "Trace A* search from S to G using the heuristic table.", m: 10, hot: true },
      { n: "Q3", t: "Apply alpha-beta pruning to the given game tree.", m: 10, warm: true },
      { n: "Q4", t: "Model map-colouring of five districts as a CSP.", m: 8 },
    ],
    radarCount: "5 papers",
    radar: [
      ["Informed Search and A*", 100, "bg-pen", "5/5"],
      ["Adversarial Search", 100, "bg-pen", "5/5"],
      ["Constraint Satisfaction", 83, "bg-warm", "4/5"],
      ["Machine Learning Basics", 50, "bg-warm", "2/5"],
    ],
    tag: "asked in 5 of 5 papers",
  },
  "physics-o": {
    tab: "Physics · O-Level",
    examLabel: "Specimen paper (sample)",
    title: "Physics 5054 — Paper 2",
    marks: "Marks: 40",
    rows: [
      { n: "Q1", t: "Define moment of a force and state the principle of moments.", m: 6 },
      {
        n: "Q2",
        t: "Find the resultant of two forces acting at right angles, using a vector diagram.",
        m: 8,
        hot: true,
      },
      { n: "Q3", t: "Distinguish between speed and velocity with a worked example.", m: 6, warm: true },
      { n: "Q4", t: "Describe an experiment to find the specific heat capacity of a solid.", m: 10 },
    ],
    radarCount: "6 papers",
    radar: [
      ["Forces and Motion", 100, "bg-pen", "6/6"],
      ["Energy, Work and Power", 83, "bg-warm", "5/6"],
      ["Waves", 67, "bg-warm", "4/6"],
      ["Electricity", 50, "bg-warm", "3/6"],
    ],
    tag: "asked in 6 of 6 papers",
  },
  "biology-fsc": {
    tab: "Biology · FSc",
    examLabel: "Board pattern (sample)",
    title: "Biology — FSc Part II",
    marks: "Marks: 60",
    rows: [
      { n: "Q1", t: "Differentiate between mitosis and meiosis with one labelled diagram.", m: 8 },
      {
        n: "Q2",
        t: "Explain the mechanism of enzyme action using the lock-and-key model.",
        m: 10,
        hot: true,
      },
      { n: "Q3", t: "Describe the structure and function of the human nephron.", m: 10, warm: true },
      { n: "Q4", t: "State the role of ATP in cellular respiration.", m: 6 },
    ],
    radarCount: "4 papers",
    radar: [
      ["Cell Structure and Division", 100, "bg-pen", "4/4"],
      ["Enzymes", 100, "bg-pen", "4/4"],
      ["Human Physiology", 75, "bg-warm", "3/4"],
      ["Biotechnology", 25, "bg-warm", "1/4"],
    ],
    tag: "asked in 4 of 4 papers",
  },
};

/** The hot row's red-pen oval, hand-drawn with a stroke-draw animation on mount.
 *  It's scoped to its own text column (not the full row) so it never reaches the
 *  marks bracket at the end of the line. */
function RedPenOval() {
  return (
    <svg
      className="pointer-events-none absolute -left-2 -top-2 h-[calc(100%+16px)] w-[calc(100%+16px)] overflow-visible"
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M10 6C36 1 82 1 95 9c7 9-3 25-45 28C17 39 2 33 3 21 4 12 14 7 26 5"
        fill="none"
        stroke="#ff5a36"
        strokeWidth="1.3"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        pathLength="1"
        className="stroke-draw"
      />
    </svg>
  );
}

function RadarBar({ name, pct, color, fraction, index }) {
  return (
    <div className="flex items-center gap-2 text-[13.5px]">
      <span className="w-40 shrink-0 truncate sm:w-44">{name}</span>
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
        <span
          className={`bar-grow block h-full rounded-full ${color}`}
          style={{ width: `${pct}%`, animationDelay: `${index * 90}ms` }}
        />
      </span>
      <span className="w-8 text-right font-mono text-[12px] text-ink-3">{fraction}</span>
    </div>
  );
}

/** Everything below the exam header. Mounted fresh (via `key={active}` in the parent) on every
 *  tab switch, so the highlighter sweep, the red-pen oval and the radar bars all replay from
 *  zero. The animations are plain CSS keyframes, so there is no state to reset. */
function DeckContent({ deck }) {
  return (
    <>
      <ol className="mt-3 space-y-3">
        {deck.rows.map((r) => (
          <li key={r.n} className="flex gap-3 text-[15px] leading-snug">
            <span className="w-7 shrink-0 font-mono text-[13px] text-ink-3">{r.n}</span>
            <span className="relative flex-1">
              <span className={r.hot ? "marked marked-sweep" : ""}>{r.t}</span>
              {r.hot && <RedPenOval />}
            </span>
            <span className="shrink-0 font-mono text-[13px] text-ink-3">[{r.m}]</span>
          </li>
        ))}
      </ol>
      <div className="mt-5 space-y-2 rounded-xl bg-paper/80 p-3.5">
        <div className="flex items-center justify-between text-[13px] font-medium text-ink-2">
          <span>Exam Radar</span>
          <span className="font-mono text-ink-3">{deck.radarCount}</span>
        </div>
        {deck.radar.map(([name, pct, color, fraction], i) => (
          <RadarBar key={name} name={name} pct={pct} color={color} fraction={fraction} index={i} />
        ))}
      </div>
    </>
  );
}

export default function PaperVisual() {
  const [active, setActive] = useState("ai-101");
  const sceneRef = useRef(null);
  const deck = DECKS[active];

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    // Pointer tilt for a mouse only: touch screens and reduced-motion readers keep the resting angle.
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    function onMove(e) {
      if (e.pointerType !== "mouse") return;
      const r = scene.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5; // -0.5..0.5 across the deck
      const py = (e.clientY - r.top) / r.height - 0.5;
      scene.style.setProperty("--tilt-x", `${px * 15}deg`); // ±7.5deg
      scene.style.setProperty("--tilt-y", `${-py * 15}deg`);
      scene.style.setProperty("--mx", `${(px + 0.5) * 100}%`);
      scene.style.setProperty("--my", `${(py + 0.5) * 100}%`);
    }
    function onLeave() {
      scene.style.setProperty("--tilt-x", "0deg");
      scene.style.setProperty("--tilt-y", "0deg");
    }
    scene.addEventListener("pointermove", onMove);
    scene.addEventListener("pointerleave", onLeave);
    return () => {
      scene.removeEventListener("pointermove", onMove);
      scene.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-[460px]">
      {/* Frosted segmented control. It scrolls sideways inside itself rather than overflowing the
          page when the three pills are wider than a 360px screen. */}
      <div
        role="group"
        aria-label="Example course"
        className="mb-6 flex w-fit max-w-full overflow-x-auto rounded-full border border-ink/10 bg-white/60 p-1 text-[12.5px] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-md [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {Object.entries(DECKS).map(([key, d]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActive(key)}
            aria-pressed={active === key}
            className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 font-medium transition-colors ${
              active === key ? "bg-brand text-white shadow-card" : "text-ink-2 hover:text-ink"
            }`}
          >
            {d.tab}
          </button>
        ))}
      </div>

      <div ref={sceneRef} className="deck-scene relative" data-gl-skip="">
        <div className="deck-card relative">
          {/* Two echo sheets stepped back in depth, each with its own soft shadow. The tilt and the
              step-back share one `transform` value; a separate rotate-[] class would overwrite it. */}
          <div className="absolute inset-0 rounded-2xl border border-ink/10 bg-card/60 shadow-[0_26px_44px_-18px_rgba(10,34,26,0.35)] [transform:translateZ(-40px)_rotate(3deg)]" />
          <div className="absolute inset-0 rounded-2xl border border-ink/10 bg-card/80 shadow-[0_20px_36px_-16px_rgba(10,34,26,0.3)] [transform:translateZ(-20px)_rotate(1.5deg)]" />
          <div className="paper-grain relative overflow-hidden rounded-2xl border border-ink/10 bg-card p-5 shadow-lift sm:p-6">
            <div className="deck-sheen pointer-events-none absolute inset-0 z-[2] rounded-2xl" />
            <div className="flex items-center justify-between border-b border-dashed border-line-2 pb-3">
              <div>
                <div className="font-mono text-[12px] uppercase tracking-wider text-ink-3">
                  {deck.examLabel}
                </div>
                <div className="font-display text-[22px] leading-tight">{deck.title}</div>
              </div>
              <div className="font-mono text-[12px] text-ink-3">{deck.marks}</div>
            </div>
            <DeckContent key={active} deck={deck} />
          </div>
          <div className="absolute -left-2 -top-3 rounded-md bg-pen-dark px-2 py-1 font-mono text-[12px] font-medium text-white shadow-card [transform:translateZ(26px)_rotate(-4deg)] sm:-left-6">
            {deck.tag}
          </div>
        </div>
      </div>
    </div>
  );
}
