"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { SceneSkeleton, useScene3D } from "@/components/three/useScene3D";

const StreakScene = dynamic(() => import("@/components/three/StreakScene"), {
  ssr: false,
  loading: () => <SceneSkeleton className="h-full w-full" label="Loading your medal" />,
});

/** Flat medal for devices without WebGL. */
function FlatMedal() {
  return (
    <div className="flex h-full items-center justify-center" aria-hidden="true">
      <div className="flex h-40 w-40 items-center justify-center rounded-full bg-gradient-to-br from-[#ffd978] to-[#d99a1a] shadow-xl ring-8 ring-[#ffe9a8]/60">
        <span className="font-display text-7xl text-pen">★</span>
      </div>
    </div>
  );
}

/**
 * Reward pop-up for a study streak: a spinning gold medal you can drag to rotate, confetti, and a
 * WhatsApp share button.
 *   <StreakReward3D open={open} onClose={() => setOpen(false)} streak={5} />
 * `modelUrl` swaps the procedural medal for your own .glb in /public/models.
 */
export function StreakReward3D({ open, onClose, streak, modelUrl }) {
  const scene = useScene3D();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const text = `I'm on a ${streak}-day study streak on Sabaqnama! It reads my past papers and shows which topics keep coming back. https://sabaqnama.vercel.app`;
  const share = `https://wa.me/?text=${encodeURIComponent(text)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-deep/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Streak reward"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-3xl bg-paper shadow-2xl"
      >
        <div className="h-[340px] bg-gradient-to-b from-deep to-brand">
          {scene.ready &&
            (scene.ok ? (
              <StreakScene low={scene.low} reduced={scene.reduced} modelUrl={modelUrl} />
            ) : (
              <FlatMedal />
            ))}
        </div>
        <div className="p-6 text-center">
          <div className="font-display text-[34px] leading-tight">{streak}-day streak!</div>
          <p className="mx-auto mt-2 max-w-xs text-[15px] text-ink-2">
            You studied {streak} days in a row. Drag the medal to spin it.
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <a
              href={share}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center rounded-full bg-[#25d366] px-6 text-[15px] font-semibold text-deep hover:brightness-95"
            >
              Share to WhatsApp
            </a>
            <button
              onClick={onClose}
              className="inline-flex h-11 items-center justify-center rounded-full border border-ink/15 px-6 text-[15px] font-medium hover:bg-ink/5"
            >
              Keep studying
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
