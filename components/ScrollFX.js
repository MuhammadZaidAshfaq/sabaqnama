"use client";

import { useEffect, useRef } from "react";

/* Scroll-linked effects. Each one reads the scroll position once per animation frame and writes
   only transform / opacity, so nothing triggers layout. Every effect is skipped when the visitor
   prefers reduced motion (the page then shows its plain, fully readable layout), and the hidden
   starting states live in CSS behind `scripting: enabled`, so the text never depends on JS. */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Calls `frame` once now and then at most once per animation frame while scrolling or resizing. */
function onScrollFrame(frame) {
  if (reduced()) return () => {};
  let queued = false;
  const run = () => {
    queued = false;
    frame();
  };
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(run);
  };
  run();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  return () => {
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  };
}

/** A thin bar at the top of the screen that fills as the page is read. */
export function ScrollProgress() {
  const ref = useRef(null);
  useEffect(
    () =>
      onScrollFrame(() => {
        const el = ref.current;
        if (!el) return;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        el.style.transform = `scaleX(${max > 0 ? clamp(window.scrollY / max) : 0})`;
      }),
    [],
  );
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px]">
      <div ref={ref} className="h-full origin-left scale-x-0 bg-pen" />
    </div>
  );
}

/** Moves its children slower than the page, so they seem to sit further back. */
export function Parallax({ speed = 0.1, className = "", children }) {
  const ref = useRef(null);
  useEffect(
    () =>
      onScrollFrame(() => {
        const el = ref.current;
        if (!el) return;
        const y = Math.min(window.scrollY, 1400);
        el.style.transform = `translate3d(0, ${(-y * speed).toFixed(1)}px, 0)`;
      }),
    [speed],
  );
  return (
    <div ref={ref} className={className} style={{ willChange: "transform" }}>
      {children}
    </div>
  );
}

/** A paragraph whose words light up one by one as it scrolls through the screen. */
export function ScrollWords({ text, className = "" }) {
  const ref = useRef(null);
  const words = text.split(" ");
  useEffect(
    () =>
      onScrollFrame(() => {
        const el = ref.current;
        if (!el) return;
        const vh = window.innerHeight;
        const r = el.getBoundingClientRect();
        const p = clamp((vh * 0.88 - r.top) / (vh * 0.55 + r.height * 0.5));
        const spans = el.querySelectorAll(".sw-word");
        const n = spans.length;
        for (let i = 0; i < n; i++) {
          spans[i].style.opacity = String(0.16 + 0.84 * clamp(p * (n + 6) - i - 3, 0, 1));
        }
      }),
    [],
  );
  return (
    <p ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      {words.map((w, i) => (
        <span key={i} aria-hidden="true" className="sw-word">
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}

/** Rows of giant words that slide sideways, in opposite directions, as the page scrolls past. */
export function ScrollBand({ rows }) {
  const ref = useRef(null);
  useEffect(
    () =>
      onScrollFrame(() => {
        const el = ref.current;
        if (!el) return;
        const vh = window.innerHeight;
        const r = el.getBoundingClientRect();
        const p = clamp((vh - r.top) / (vh + r.height)); // 0 as it enters, 1 as it leaves
        const kids = el.children;
        for (let i = 0; i < kids.length; i++) {
          const dir = i % 2 === 0 ? -1 : 1;
          const shift = (p - 0.5) * 38 * dir; // percent of the row's own width
          kids[i].style.transform = `translate3d(${shift.toFixed(2)}%, 0, 0)`;
        }
      }),
    [],
  );
  return (
    <div ref={ref} aria-hidden="true" className="space-y-2 overflow-hidden py-10 sm:py-14">
      {rows.map((row, i) => (
        <div
          key={i}
          className={`whitespace-nowrap font-display text-[clamp(56px,13vw,190px)] leading-[0.9] tracking-[-0.035em] ${
            i % 2 === 0 ? "text-ink" : "text-outline [--stroke:#0d5c46]"
          }`}
          style={{ willChange: "transform" }}
        >
          {row}
        </div>
      ))}
    </div>
  );
}

/** A pinned story. The section stays on screen while you scroll; the step text and its
 *  illustration cross-fade, slide and scale as the scroll position moves between steps. */
export function ScrollStory({ steps }) {
  const wrap = useRef(null);
  const texts = useRef([]);
  const arts = useRef([]);
  const dots = useRef([]);
  const bar = useRef(null);
  const n = steps.length;

  useEffect(
    () =>
      onScrollFrame(() => {
        const el = wrap.current;
        if (!el) return;
        const vh = window.innerHeight;
        const r = el.getBoundingClientRect();
        const pinTop = 64;
        const range = r.height - (vh - pinTop);
        const p = range > 0 ? clamp((pinTop - r.top) / range) : 0;
        const t = p * (n - 1);
        for (let i = 0; i < n; i++) {
          const d = t - i; // negative before this step, positive after it
          const w = clamp(1 - Math.abs(d) * 1.7);
          const tx = texts.current[i];
          const ar = arts.current[i];
          if (tx) {
            tx.style.opacity = String(w);
            tx.style.transform = `translate3d(0, ${(-d * 46).toFixed(1)}px, 0)`;
            tx.style.visibility = w > 0.01 ? "visible" : "hidden";
          }
          if (ar) {
            ar.style.opacity = String(w);
            ar.style.transform = `translate3d(0, ${(-d * 38).toFixed(1)}px, 0) scale(${(0.86 + 0.14 * w).toFixed(3)}) rotate(${(d * -3).toFixed(2)}deg)`;
            ar.style.visibility = w > 0.01 ? "visible" : "hidden";
          }
          const dot = dots.current[i];
          if (dot) dot.dataset.on = w > 0.5 ? "1" : "0";
        }
        if (bar.current) bar.current.style.transform = `scaleY(${p.toFixed(3)})`;
      }),
    [n],
  );

  return (
    <div ref={wrap} className="story" style={{ "--n": n }}>
      <div className="story-pin">
        <div className="story-grid">
          <div className="story-stack story-text-col">
            {steps.map((s, i) => (
              <div key={s.k} ref={(el) => (texts.current[i] = el)} className="story-item">
                <div className="story-num font-display">{s.k}</div>
                <h3 className="mt-3 font-display text-[clamp(30px,4.4vw,56px)] leading-[1.02] tracking-[-0.02em]">
                  {s.title}
                </h3>
                <p className="mt-4 max-w-md text-[17px] leading-relaxed text-ink-2">{s.body}</p>
              </div>
            ))}
          </div>
          <div className="story-stack story-art-col">
            {steps.map((s, i) => (
              <div key={s.k} ref={(el) => (arts.current[i] = el)} className="story-item story-art-item">
                {s.art}
              </div>
            ))}
          </div>
        </div>
        <div className="story-rail" aria-hidden="true">
          <span className="story-rail-track">
            <span ref={bar} className="story-rail-fill" />
          </span>
          {steps.map((s, i) => (
            <span
              key={s.k}
              ref={(el) => (dots.current[i] = el)}
              data-on={i === 0 ? "1" : "0"}
              className="story-dot"
            >
              {s.k}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
