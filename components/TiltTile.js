"use client";

import { useRef } from "react";

/** A card that tilts a few degrees toward the pointer and lights up under it.
 *  This file only measures the pointer and writes four CSS custom properties; the
 *  look (perspective, lift, spotlight) lives in `.interactive-tile` in globals.css.
 *  Touch screens and reduced-motion users never get the tilt: it only reacts to a mouse
 *  on a device that can hover, and CSS drops the lift and glow for everyone else. */
export function TiltTile({ as: Tag = "div", max = 5, className = "", children, ...props }) {
  const ref = useRef(null);

  function onPointerMove(e) {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width; // 0..1 across the tile
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--tile-rx", `${(px - 0.5) * 2 * max}deg`);
    el.style.setProperty("--tile-ry", `${-(py - 0.5) * 2 * max}deg`);
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
  }

  function onPointerLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tile-rx", "0deg");
    el.style.setProperty("--tile-ry", "0deg");
  }

  return (
    <Tag
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={`interactive-tile ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
