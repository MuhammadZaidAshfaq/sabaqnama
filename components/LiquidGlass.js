"use client";

import { useEffect } from "react";
import { startLiquidGlass } from "@/lib/liquid-glass";

/** Mounts the liquid-glass refraction and pointer sheen once for the whole app. Renders nothing. */
export function LiquidGlass() {
  useEffect(() => startLiquidGlass(), []);
  return null;
}
