"use client";

import { useEffect, useRef } from "react";
import { canDrawGlass, GlassScene as Scene, tooSlow } from "@/lib/glass-gl";
import { onThemeChange } from "@/lib/theme";

const WALLPAPER = { day: "/art/study-day.webp", night: "/art/study-night.webp" };
const themeNow = () => (document.documentElement.dataset.theme === "night" ? "night" : "day");

/**
 * Mounts the GPU glass behind the whole app (see lib/glass-gl.js) and drives it.
 *
 * One animation loop runs both the smooth scroll (Lenis) and the glass, scroll first, so the
 * glass is always drawn exactly where the panes are on that frame and never trails behind them.
 * The loop only runs while something moves (scrolling, a ripple, the light, an animation) and
 * sleeps otherwise. Without WebGL2, or with reduced transparency, nothing mounts and the CSS
 * glass is used instead.
 */
export function GlassScene() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const force = new URLSearchParams(location.search).get("glass") === "force";
    if (!force && sessionStorage.getItem("sabaqnama:glass") === "css") return;
    if (!canvas || !canDrawGlass({ force })) return;
    const root = document.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scene;
    try {
      scene = new Scene(canvas, { reducedMotion });
    } catch {
      return; // no WebGL2 after all: the CSS glass stays
    }

    let lenis = null;
    let frame = 0;
    let awakeUntil = 0;
    let disposed = false;

    // If this device cannot keep the glass above ~25 fps, it hands over to the CSS glass for the
    // rest of the session: once, so nothing flickers between the two.
    const intervals = [];
    let lastTick = 0;
    const handOver = () => {
      disposed = true;
      sessionStorage.setItem("sabaqnama:glass", "css");
      root.classList.remove("gl-glass");
      canvas.style.display = "none";
      lenis?.destroy();
    };

    const tick = (time) => {
      frame = 0;
      if (disposed) return;
      if (lastTick && !force && intervals.length < 30) {
        intervals.push(time - lastTick);
        if (tooSlow(intervals)) return handOver();
      }
      lastTick = time;
      lenis?.raf(time);
      const moving = scene.frame();
      if (moving || lenis?.isScrolling || performance.now() < awakeUntil) frame = requestAnimationFrame(tick);
      else lastTick = 0; // sleeping is not a slow frame
    };
    const wake = (ms = 400) => {
      awakeUntil = Math.max(awakeUntil, performance.now() + ms);
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const show = (key) =>
      scene
        .load(key, WALLPAPER[key])
        .then(() => {
          if (disposed) return;
          scene.use(key);
          scene.invalidate();
          root.classList.add("gl-glass");
          wake(1600);
        })
        .catch(() => {});
    show(themeNow());
    const stopTheme = onThemeChange(() => show(themeNow()));

    // Smooth, synced scrolling for mouse and trackpad. Touch keeps the phone's own scrolling.
    if (!reducedMotion && window.matchMedia("(pointer: fine)").matches) {
      import("lenis").then(({ default: Lenis }) => {
        if (disposed) return;
        lenis = new Lenis({ lerp: 0.11, autoRaf: false, allowNestedScroll: true, anchors: true });
        // Lenis takes over the wheel and moves the page only when ticked, so any wheel or
        // keyboard input must wake the loop, not just the scroll it causes.
        lenis.on("virtual-scroll", () => wake(300));
        lenis.on("scroll", () => wake(200));
      });
    }

    const paneAt = (target) => (target instanceof Element ? target.closest("[data-gl]") : null);
    let hovered = null;
    const onMove = (e) => {
      scene.setLight(e.clientX, e.clientY);
      const pane = paneAt(e.target);
      if (pane !== hovered) {
        if (pane) scene.addRipple(pane, e.clientX, e.clientY, 0.28);
        hovered = pane;
      }
      wake(500);
    };
    const onDown = (e) => {
      const pane = paneAt(e.target);
      if (pane) scene.addRipple(pane, e.clientX, e.clientY, 1.25);
      wake(600);
    };
    const onActivity = () => wake(1400);
    const onScroll = () => wake(300);
    const onResize = () => {
      scene.invalidate();
      wake(600);
    };
    const onVisible = () => document.visibilityState === "visible" && wake(800);
    const onLost = (e) => {
      e.preventDefault();
      root.classList.remove("gl-glass");
      disposed = true;
    };

    const onWheel = () => wake(300);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("animationstart", onActivity, true);
    document.addEventListener("transitionrun", onActivity, true);
    document.addEventListener("visibilitychange", onVisible);
    canvas.addEventListener("webglcontextlost", onLost);
    const mutations = new MutationObserver(onActivity);
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      stopTheme?.();
      lenis?.destroy();
      mutations.disconnect();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("animationstart", onActivity, true);
      document.removeEventListener("transitionrun", onActivity, true);
      document.removeEventListener("visibilitychange", onVisible);
      canvas.removeEventListener("webglcontextlost", onLost);
      root.classList.remove("gl-glass");
      scene.destroy();
    };
  }, []);

  return <canvas ref={canvasRef} className="glass-canvas" aria-hidden="true" />;
}
