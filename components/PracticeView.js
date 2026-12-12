"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApi, api, typeLabel } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import {
  Badge,
  Button,
  Card,
  Textarea,
  Alert,
  SlowHint,
  ErrorBlock,
  LoadingBlock,
  ConfirmButton,
} from "@/components/ui";
import { ArrowLeftIcon } from "@/components/icons";
import { TutorPanel } from "@/components/TutorPanel";

function ScoreRing({ score, total }) {
  const pct = total ? score / total : 0;
  const r = 30;
  const c = 2 * Math.PI * r;
  const color = pct >= 0.7 ? "#2e6e4f" : pct >= 0.4 ? "#e0794f" : "#ff5a36";
  return (
    <div className="relative h-20 w-20 shrink-0" role="img" aria-label={`Score ${score} out of ${total}`}>
      <svg viewBox="0 0 72 72" className="h-20 w-20 -rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" stroke="#e9e2d2" strokeWidth="7" />
        <circle
          cx="36"
          cy="36"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[22px] leading-tight leading-none">{score}</span>
        <span className="font-mono text-[11.5px] text-ink-3">/ {total}</span>
      </div>
    </div>
  );
}

function Feedback({ attempt }) {
  const f = attempt.feedback;
  return (
    <Card className="p-5">
      <div className="flex items-center gap-4">
        <ScoreRing score={attempt.score} total={attempt.totalMarks} />
        <div>
          <div className="font-display text-xl">
            {Math.round((attempt.score / attempt.totalMarks) * 100)}%
          </div>
          {f.summary && <p className="mt-0.5 text-sm text-ink-2">{f.summary}</p>}
        </div>
      </div>
      <ul className="mt-5 divide-y divide-line rounded-lg border border-line">
        {f.points.map((p, i) => (
          <li key={i} className="flex gap-3 px-3.5 py-3">
            <span
              className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[13px] font-medium ${p.awarded >= p.max ? "bg-moss-soft text-moss" : p.awarded > 0 ? "bg-warm-soft text-pen-dark" : "bg-pen-soft text-pen-dark"}`}
            >
              {p.awarded}/{p.max}
            </span>
            <div className="min-w-0 text-sm">
              <div className="font-medium">{p.point}</div>
              <div className="text-ink-2">{p.comment}</div>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {f.strengths?.length > 0 && (
          <div>
            <div className="text-[13px] font-medium uppercase tracking-wide text-moss">What worked</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-ink-2">
              {f.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        )}
        {f.improvements?.length > 0 && (
          <div>
            <div className="text-[13px] font-medium uppercase tracking-wide text-pen-dark">
              To get full marks
            </div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-ink-2">
              {f.improvements.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="mt-4 text-[13px] text-ink-3">
        AI marking is a study guide. Your examiner’s marking may differ.
      </p>
    </Card>
  );
}

export function PracticeView({ id }) {
  const router = useRouter();
  const { refreshCredits } = useShell();
  const { data, error, loading, reload, setData } = useApi(`/api/practice/${id}`);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [selected, setSelected] = useState(0);
  const [showModel, setShowModel] = useState(false);

  if (loading && !data) return <LoadingBlock label="Opening question…" />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;

  const { item, course, topic, attempts } = data;
  const guide = item.markingGuide;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setSubmitError(null);
    try {
      const { attempt } = await api(`/api/practice/${id}/attempts`, { method: "POST", body: { answer } });
      setData((d) => ({ ...d, attempts: [attempt, ...d.attempts] }));
      setSelected(0);
      setAnswer("");
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setBusy(false);
      refreshCredits();
    }
  }

  return (
    <>
      <Link
        href={`/courses/${course.id}?tab=practice`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink"
      >
        <ArrowLeftIcon className="h-4 w-4" /> {course.code} practice
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-4">
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-1.5">
              {topic && <Badge tone="ink">{topic.name}</Badge>}
              <Badge tone="outline">{typeLabel[item.questionType]}</Badge>
              <span className="ml-auto font-mono text-[14px] text-ink-3">[{item.totalMarks} marks]</span>
            </div>
            <p className="mt-4 whitespace-pre-line font-display text-[19px] leading-relaxed">
              {item.question}
            </p>
            <p className="mt-4 text-[13px] text-ink-3">
              Written by AI in the style of {item.sourceQuestionIds.length || "your"} past question
              {item.sourceQuestionIds.length === 1 ? "" : "s"} on this topic.
            </p>
            <div className="mt-3">
              <TutorPanel targetType="practice" targetId={item.id} />
            </div>
          </Card>

          <Card className="p-5">
            <form onSubmit={submit} className="space-y-3">
              <label htmlFor="answer" className="font-display text-[22px] leading-tight">
                Your answer
              </label>
              <Textarea
                id="answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                rows={10}
                maxLength={6000}
                placeholder="Answer as you would in the exam. Show your steps."
                disabled={busy}
              />
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[13px] text-ink-3">{answer.trim().length}/6000 · min 20</span>
                <Button type="submit" loading={busy} disabled={answer.trim().length < 20}>
                  {busy ? "Marking…" : "Submit for marking"}
                </Button>
              </div>
              <SlowHint active={busy} />
              {submitError && <Alert>{submitError}</Alert>}
              <p className="text-[13px] text-ink-3">
                Uses 1 AI credit. Feedback language can be changed in Settings.
              </p>
            </form>
          </Card>
        </div>

        <div className="space-y-4">
          {attempts.length === 0 ? (
            <Card className="p-5">
              <h3 className="font-display text-[22px] leading-tight">How it’s marked</h3>
              <p className="mt-1 text-sm text-ink-2">
                Your answer is checked against {guide.points.length} marking points. The marking guide and a
                model answer are shown after your first attempt — no peeking.
              </p>
            </Card>
          ) : (
            <>
              {attempts.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {attempts.map((a, i) => (
                    <button
                      key={a.id}
                      onClick={() => setSelected(i)}
                      className={`rounded-full border px-2.5 py-1 font-mono text-[13px] ${selected === i ? "border-ink bg-ink text-paper" : "border-line-2 bg-card text-ink-2"}`}
                    >
                      #{attempts.length - i} · {a.score}/{a.totalMarks}
                    </button>
                  ))}
                </div>
              )}
              <Feedback attempt={attempts[selected]} />
              <Card className="p-5">
                <button
                  onClick={() => setShowModel((s) => !s)}
                  className="flex w-full items-center justify-between text-left font-display text-[22px] leading-tight"
                >
                  Marking guide & model answer
                  <span className="text-sm font-normal text-ink-3">{showModel ? "Hide" : "Show"}</span>
                </button>
                {showModel && (
                  <div className="mt-3 space-y-3 text-sm">
                    <ul className="space-y-1.5">
                      {guide.points.map((p, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="font-mono text-[13px] text-ink-3">[{p.marks}]</span>
                          <span>{p.point}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="rounded-lg bg-paper p-3 text-ink-2">{guide.modelAnswer}</div>
                  </div>
                )}
              </Card>
            </>
          )}
          <div className="flex justify-end">
            <ConfirmButton
              label="Delete this question"
              onConfirm={async () => {
                await api(`/api/practice/${id}`, { method: "DELETE" });
                router.replace(`/courses/${course.id}?tab=practice`);
              }}
            />
          </div>
        </div>
      </div>
    </>
  );
}
