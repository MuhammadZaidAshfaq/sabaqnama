"use client";

import { useEffect } from "react";

const KEY = "sabaqnama:scroll";

function read() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

/**
 * Back and Forward return to where you were on a page. The router leaves the page near the top
 * when it comes back, so we remember each address's position and put it back once the page is
 * tall enough again (its data may arrive a moment after it renders).
 */
export function ScrollMemory() {
  // Remember the position of the page being shown. Only scrolling the person does counts (the
  // router also moves the page while the address still shows the old page, and that position
  // must not overwrite the one they left), plus the position at the moment they click a link.
  useEffect(() => {
    let frame = 0;
    let userUntil = 0;
    const save = () => {
      frame = 0;
      const saved = read();
      saved[location.pathname + location.search] = Math.round(window.scrollY);
      try {
        sessionStorage.setItem(KEY, JSON.stringify(saved));
      } catch {
        // storage full or blocked: Back simply starts at the top
      }
    };
    const onInput = () => {
      userUntil = performance.now() + 1500; // smooth scrolling keeps moving after the input
    };
    const onPointer = (e) => {
      if (e.target === document.documentElement) onInput(); // dragging the page's scrollbar
    };
    const onScroll = () => {
      if (performance.now() < userUntil && !frame) frame = requestAnimationFrame(save);
    };
    const onClick = (e) => {
      if (e.target instanceof Element && e.target.closest("a[href]")) save();
    };
    window.addEventListener("wheel", onInput, { passive: true });
    window.addEventListener("touchmove", onInput, { passive: true });
    window.addEventListener("keydown", onInput);
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("wheel", onInput);
      window.removeEventListener("touchmove", onInput);
      window.removeEventListener("keydown", onInput);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, true);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Back and Forward: put the page back where it was. Started from the history event itself
  // (the router may already have rendered the page by the time an effect would run).
  useEffect(() => {
    let frame = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const onPop = () => {
      stop();
      const target = read()[location.pathname + location.search];
      if (!target) return;
      const started = performance.now();
      let settled = 0;
      const step = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (Math.abs(window.scrollY - target) > 2 && max >= target - 2) window.scrollTo(0, target);
        settled = Math.abs(window.scrollY - target) <= 2 ? settled + 1 : 0;
        // Keep at it for a short while: the page grows as its data loads, and the router may
        // still move the page once after it renders.
        frame = performance.now() - started < 1500 && settled < 12 ? requestAnimationFrame(step) : 0;
      };
      frame = requestAnimationFrame(step);
    };
    window.addEventListener("popstate", onPop);
    // Any scrolling of their own takes over at once.
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", stop);
    return () => {
      stop();
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
    };
  }, []);

  return null;
}
