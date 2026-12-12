"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * A 2px bar under the header. It starts when the person clicks an in-app link and finishes
 * when the new path has rendered, so every page change gives instant feedback.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const [state, setState] = useState("idle"); // idle | loading | done

  useEffect(() => {
    function onClick(e) {
      const a = e.target.closest?.("a[href]");
      if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey) return;
      const url = new URL(a.href, location.href);
      if (url.origin === location.origin && url.pathname !== location.pathname) setState("loading");
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // A new pathname means the page has arrived: finish the bar, then hide it.
  useEffect(() => {
    setState((s) => (s === "loading" ? "done" : s)); // eslint-disable-line react-hooks/set-state-in-effect
    const t = setTimeout(() => setState("idle"), 400);
    return () => clearTimeout(t);
  }, [pathname]);

  const scale = state === "loading" ? 0.7 : state === "done" ? 1 : 0;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px]">
      <div
        className="route-bar h-full bg-pen motion-reduce:transition-none"
        style={{ transform: `scaleX(${scale})`, opacity: state === "idle" ? 0 : 1 }}
      />
    </div>
  );
}
