"use client";

import { useEffect } from "react";

/** Registers /sw.js once, so browsers treat Sabaqnama as an installable app. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
  }, []);
  return null;
}
