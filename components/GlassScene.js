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
    let animatingUntil = 0;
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
      // -1 marks "inside a tick": anything this tick sets off (Lenis's scroll event, say) only
      // pushes the deadline back, and the tick schedules the next frame itself, exactly once.
      // Without it each frame queued two ticks, then four, and the page froze while scrolling.
      frame = -1;
      if (disposed) return;
      if (lastTick && !force && intervals.length < 30) {
        intervals.push(time - lastTick);
        if (tooSlow(intervals)) return handOver();
      }
      lastTick = time;
      // Lenis eases by the time since its last tick. After the loop has slept, that gap is
      // seconds long and the first wheel notch would land in one jump, so cap it to one frame.
      if (lenis && (!lenis.time || time - lenis.time > 34)) lenis.time = time - 1000 / 60;
      let moving = false;
      try {
        lenis?.raf(time);
        moving = scene.frame({ animating: performance.now() < animatingUntil });
      } finally {
        if (disposed) frame = 0;
        else if (moving || lenis?.isScrolling || performance.now() < awakeUntil)
          frame = requestAnimationFrame(tick);
        else {
          frame = 0;
          lastTick = 0; // sleeping is not a slow frame
        }
      }
    };
    const wake = (ms = 400) => {
      awakeUntil = Math.max(awakeUntil, performance.now() + ms);
      if (!frame) frame = requestAnimationFrame(tick);
    };

    // Both wallpapers load up front, so switching day and night swaps instantly, in step with
    // the CSS wallpaper. The first frame is drawn before the page hands its panes over to the
    // canvas, so the glass never flashes during the switch.
    const show = (key) =>
      scene
        .load(key, WALLPAPER[key])
        .then(() => {
          if (disposed) return;
          scene.use(key);
          scene.invalidate();
          scene.frame({ animating: true });
          root.classList.add("gl-glass");
          wake(1600);
        })
        .catch(() => {});
    show(themeNow()).then(() => {
      const other = themeNow() === "night" ? "day" : "night";
      if (!disposed) scene.load(other, WALLPAPER[other]).catch(() => {});
    });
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
    const onMove = (e) => {
      scene.setLight(e.clientX, e.clientY);
      wake(500);
    };
    // Pressing a pane gives only a faint shimmer through the glass.
    const onDown = (e) => {
      const pane = paneAt(e.target);
      if (pane) scene.addRipple(pane, e.clientX, e.clientY, 0.16);
      wake(600);
    };
    // Animations and transitions move panes: follow them every frame, opacity included.
    const onActivity = () => {
      animatingUntil = performance.now() + 1200;
      wake(1400);
    };
    // The page changed: re-find the panes, and follow whatever moves next.
    const onMutate = (records) => {
      if (records.some((r) => r.type === "childList")) scene.refreshPanes();
      // While a pop-up is open the page behind it holds still; the pop-up scrolls natively.
      if (lenis) {
        const modal = !!document.querySelector("dialog[open]");
        if (modal && !lenis.isStopped) lenis.stop();
        else if (!modal && lenis.isStopped) lenis.start();
      }
      onActivity();
    };
    const onLayout = () => wake(400);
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
    const mutations = new MutationObserver(onMutate);
    mutations.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "open", "hidden", "aria-expanded"],
    });
    // Size changes with no DOM change (fonts arriving, images loading) also move panes.
    const sizes = new ResizeObserver(onLayout);
    sizes.observe(document.body);
    document.fonts?.ready.then(onLayout);

    return () => {
      disposed = true;
      if (frame > 0) cancelAnimationFrame(frame);
      stopTheme?.();
      lenis?.destroy();
      mutations.disconnect();
      sizes.disconnect();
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
