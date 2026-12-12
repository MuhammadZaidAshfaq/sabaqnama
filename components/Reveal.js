"use client";

import { useEffect, useRef } from "react";

/** Fades and lifts its children in the first time they scroll into view.
 *  The hidden state is pure CSS (`.reveal` in globals.css, and only when scripting is on),
 *  so all this does is add `.is-visible` once and stop watching. `delay` staggers siblings. */
export function Reveal({ as: Tag = "div", delay = 0, className = "", children, ...props }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.classList.add("is-visible");
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.add("is-visible");
        observer.disconnect();
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag ref={ref} className={`reveal ${className}`} style={{ "--d": `${delay}ms` }} {...props}>
      {children}
    </Tag>
  );
}
