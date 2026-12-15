"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, useRef, useState } from "react";
import { useScene3D } from "@/components/three/useScene3D";

const HeroCanvas = dynamic(() => import("@/components/three/HeroCanvas"), { ssr: false });

/**
 * Wraps the hero artwork. `children` (the flat CSS cards) are what everyone sees first and what
 * stays on phones, on devices without WebGL and on slow connections. On a desktop the 3D scene
 * downloads after the first mouse move or scroll, then fades in over the cards.
 */
export function Hero3D({ children, modelUrl, className = "" }) {
  const box = useRef(null);
  const scene = useScene3D();
  const [visible, setVisible] = useState(false);
  const [idle, setIdle] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    // Phones and tablets keep the flat cards: they look the same, load instantly and save battery.
    if (!window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches) return undefined;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    // Download the scene after the visitor first moves or scrolls (or after 4 s), so it never
    // competes with the first paint.
    const events = ["pointermove", "scroll", "keydown", "touchstart"];
    let timer = 0;
    const start = () => {
      events.forEach((ev) => window.removeEventListener(ev, start));
      window.clearTimeout(timer);
      setIdle(true);
    };
    events.forEach((ev) => window.addEventListener(ev, start, { once: true, passive: true }));
    timer = window.setTimeout(start, 4000);
    return () => {
      io.disconnect();
      events.forEach((ev) => window.removeEventListener(ev, start));
      window.clearTimeout(timer);
    };
  }, []);

  const load = scene.ok && idle;
  return (
    <div ref={box} className={`relative ${className}`}>
      <div className={`h-full w-full transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}>
        {children}
      </div>
      {load && (
        <div
          className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
        >
          <Suspense fallback={null}>
            <HeroCanvas
              active={visible}
              low={scene.low}
              reduced={scene.reduced}
              modelUrl={modelUrl}
              onReady={() => setReady(true)}
            />
          </Suspense>
        </div>
      )}
    </div>
  );
}
