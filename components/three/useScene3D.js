"use client";

import { useEffect, useState } from "react";

/**
 * What the visitor's device can handle, decided once on the client:
 *  ok: WebGL works and the connection is not a data-saver / 2G one
 *  low: weak phone or tablet, so use a cheaper render (fewer nodes, no antialias, dpr 1)
 *  reduced: the visitor asked for less motion, so draw one still frame
 */
export function useScene3D() {
  const [state, setState] = useState({ ready: false, ok: false, low: false, reduced: false });
  useEffect(() => {
    let webgl = false;
    try {
      const c = document.createElement("canvas");
      webgl = Boolean(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
    const conn = navigator.connection;
    const slow = Boolean(conn?.saveData) || /(^|-)2g$/.test(conn?.effectiveType ?? "");
    const low =
      (navigator.deviceMemory ?? 8) <= 3 ||
      (navigator.hardwareConcurrency ?? 8) <= 4 ||
      window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser capabilities are only known on the client
    setState({ ready: true, ok: webgl && !slow, low, reduced });
  }, []);
  return state;
}

/** Canvas settings shared by every scene: capped pixel ratio, low-power GPU hint. */
export function canvasProps(low) {
  return {
    dpr: low ? 1 : [1, 1.5],
    gl: { antialias: !low, powerPreference: "low-power", alpha: true },
    camera: { position: [0, 0.4, 6], fov: 38 },
  };
}

/** Pulsing placeholder shown while a 3D scene downloads. */
export function SceneSkeleton({ className = "", label = "Loading 3D view" }) {
  return (
    <div
      role="status"
      aria-label={label}
      className={`flex items-center justify-center rounded-3xl bg-gradient-to-br from-marker/40 via-paper to-warm/40 ${className}`}
    >
      <div className="h-24 w-24 animate-pulse rounded-full bg-brand/20" />
    </div>
  );
}
