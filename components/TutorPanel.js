"use client";

import { useState } from "react";
import { streamApi } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import { Button, Alert, Spinner } from "@/components/ui";
import { MathText } from "@/components/MathText";

/**
 * "Stuck? Get help": opens a tutor that reveals help one step at a time — three hints that
 * get stronger, then the full worked solution. The first open costs 1 AI credit; it is saved,
 * so opening it again is free.
 */
export function TutorPanel({ targetType, targetId, compact = false }) {
  const { refreshCredits } = useShell();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState({ loading: false, error: null, solution: null });
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [showCheck, setShowCheck] = useState(false);

  async function load() {
    setOpen(true);
    if (state.solution || state.loading) return;
    setState({ loading: true, error: null, solution: null, partial: null });
    try {
      const { solution } = await streamApi("/api/solve", {
        body: { targetType, targetId },
        onPartial: (partial) => setState((st) => ({ ...st, partial })),
      });
      setState({ loading: false, error: null, solution, partial: null });
    } catch (err) {
      setState({ loading: false, error: err.message, solution: null });
    } finally {
      refreshCredits();
    }
  }

  if (!open)
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={load}
        className="text-pen-dark hover:bg-pen-soft hover:text-pen-dark"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
        </svg>
        Stuck? Get help
      </Button>
    );

  const s = state.solution;
  return (
    <section
      className={`rounded-xl border border-line bg-paper ${compact ? "p-3.5" : "p-4 sm:p-5"}`}
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-display text-[20px] leading-tight">Step-by-step help</h4>
        <button onClick={() => setOpen(false)} className="text-[14px] text-ink-3 hover:text-ink">
          Hide
        </button>
      </div>

      {state.loading && !state.partial?.concept && (
        <p className="mt-3 flex items-center gap-2 text-sm text-ink-2">
          <Spinner className="h-4 w-4" /> Working through the question…
        </p>
      )}
      {state.loading && state.partial?.concept && (
        <div className="mt-3 space-y-2 text-[15.5px] leading-relaxed">
          <p className="text-ink-2">
            <span className="font-medium text-ink">What it tests: </span>
            <MathText text={state.partial.concept} />
            <span className="type-caret" aria-hidden="true" />
          </p>
          <p className="flex items-center gap-2 text-[13.5px] text-ink-3">
            <Spinner className="h-3.5 w-3.5" />
            Writing {state.partial.steps?.length ? `step ${state.partial.steps.length}` : "the hints"}…
          </p>
        </div>
      )}
      {state.error && (
        <div className="mt-3 space-y-2">
          <Alert>{state.error}</Alert>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setState({ loading: false, error: null, solution: null });
              load();
            }}
          >
            Try again
          </Button>
        </div>
      )}

      {s && (
        <div className="mt-3 space-y-4 text-[15.5px] leading-relaxed">
          <p className="text-ink-2">
            <span className="font-medium text-ink">What it tests: </span>
            <MathText text={s.concept} />
          </p>

          <ol className="space-y-2">
            {s.hints.slice(0, hints).map((h, i) => (
              <li key={i} className="flex gap-2.5 rounded-lg bg-card px-3 py-2.5">
                <span className="mt-0.5 shrink-0 font-mono text-[13px] text-pen-dark">Hint {i + 1}</span>
                <span>
                  <MathText text={h} />
                </span>
              </li>
            ))}
          </ol>

          {!showSolution && (
            <div className="flex flex-wrap gap-2">
              {hints < 3 && (
                <Button size="sm" variant="secondary" onClick={() => setHints((n) => n + 1)}>
                  {hints === 0 ? "Show a hint" : `Show hint ${hints + 1}`}
                </Button>
              )}
              <Button
                size="sm"
                variant={hints === 3 ? "primary" : "ghost"}
                onClick={() => setShowSolution(true)}
              >
                Show full solution
              </Button>
            </div>
          )}

          {showSolution && (
            <div className="space-y-4">
              <ol className="space-y-3">
                {s.steps.map((st, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink font-mono text-[13px] text-paper">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium">
                        <MathText text={st.title} />
                      </div>
                      <div className="whitespace-pre-line text-ink-2">
                        <MathText text={st.detail} />
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="rounded-lg border border-moss/25 bg-moss-soft px-3.5 py-2.5">
                <span className="font-medium text-moss">Answer: </span>
                <span className="whitespace-pre-line">
                  <MathText text={s.finalAnswer} />
                </span>
              </div>
              <div>
                <div className="text-[13px] font-medium uppercase tracking-wide text-pen-dark">
                  Common mistakes
                </div>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-ink-2">
                  {s.commonMistakes.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg bg-card px-3.5 py-3">
                <div className="font-medium">Check yourself</div>
                <p className="mt-0.5 text-ink-2">
                  <MathText text={s.checkYourself.question} />
                </p>
                {showCheck ? (
                  <p className="mt-1.5 text-ink">
                    <MathText text={s.checkYourself.answer} />
                  </p>
                ) : (
                  <button
                    onClick={() => setShowCheck(true)}
                    className="mt-1.5 text-[14px] font-medium text-pen-dark hover:text-ink"
                  >
                    Reveal answer
                  </button>
                )}
              </div>
            </div>
          )}
          <p className="text-[13px] text-ink-3">
            AI help can be wrong — check it against your notes or teacher.
          </p>
        </div>
      )}
    </section>
  );
}
