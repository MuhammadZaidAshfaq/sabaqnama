"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * A drop of clear glass that sits under the active item of a bar (nav, tabs) and slides to the
 * next one, stretching sideways as it travels and settling with a small wobble, like liquid.
 * Place it inside a `relative` container, next to the items; give the items `relative z-10`.
 *
 * `getTarget()` returns the active element. Position is written straight to the element's style
 * (the `translate` property), and the stretch runs on `scale`, so the two never fight and a
 * change costs no React re-render.
 */
export function GlassLens({ getTarget, deps, className = "", inset = 0 }) {
  const ref = useRef(null);
  const placed = useRef(false);

  useLayoutEffect(() => {
    const lens = ref.current;
    if (!lens) return;
    const place = (animate) => {
      const el = getTarget();
      if (!el) {
        lens.style.opacity = "0";
        return;
      }
      const x = el.offsetLeft + inset;
      const y = el.offsetTop + inset;
      const w = el.offsetWidth - inset * 2;
      const h = el.offsetHeight - inset * 2;
      const from = lens.style.translate;
      if (!animate) lens.style.transition = "none";
      lens.style.width = `${w}px`;
      lens.style.height = `${h}px`;
      lens.style.translate = `${x}px ${y}px`;
      lens.style.opacity = "1";
      if (!animate) {
        void lens.offsetWidth; // apply the jump before turning transitions back on
        lens.style.transition = "";
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (animate && !reduce && from && from !== lens.style.translate && lens.animate) {
        lens.animate(
          [
            { scale: "1 1" },
            { scale: "1.16 0.84", offset: 0.35 },
            { scale: "0.97 1.04", offset: 0.7 },
            { scale: "1 1" },
          ],
          {
            duration: 520,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          },
        );
      }
    };
    place(placed.current);
    placed.current = true;
    // Fonts and wrapping can move items after the first paint; follow them.
    const ro = new ResizeObserver(() => place(false));
    if (lens.parentElement) ro.observe(lens.parentElement);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`glass lens pointer-events-none absolute left-0 top-0 ${className}`}
    />
  );
}
