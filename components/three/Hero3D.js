"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, useRef, useState } from "react";
import { useScene3D } from "@/components/three/useScene3D";

const HeroCanvas = dynamic(() => import("@/components/three/HeroCanvas"), { ssr: false });

/**
 * Wraps the hero artwork. `children` (the flat CSS cards) are what everyone sees first and what
 * stays for devices without WebGL or on a slow connection. The 3D scene downloads only once the
 * page is idle and the hero is on screen, then fades in over the cards.
 */
export function Hero3D({ children, modelUrl, className = "" }) {
  const box = useRef(null);
  const scene = useScene3D();
  const [visible, setVisible] = useState(false);
  const [idle, setIdle] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    const start = () => setIdle(true);
    const id =
      "requestIdleCallback" in window
        ? window.requestIdleCallback(start, { timeout: 2500 })
        : window.setTimeout(start, 1500);
    return () => {
      io.disconnect();
      if ("cancelIdleCallback" in window) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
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
