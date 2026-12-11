"use client";

import { LogoMark } from "@/components/Logo";

export default function Error({ reset }) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center px-4 text-center">
      <LogoMark className="h-12 w-12" />
      <h1 className="mt-5 font-display text-[28px]">Something went wrong</h1>
      <p className="mt-2 text-ink-2">Please try again. If it keeps happening, refresh the page.</p>
      <button onClick={reset} className="mt-6 rounded-lg bg-ink px-5 py-2.5 text-sm font-medium text-paper">
        Try again
      </button>
    </div>
  );
}
