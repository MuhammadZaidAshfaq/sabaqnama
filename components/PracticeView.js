"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useApi, api, typeLabel, reviewWhen, compressImage } from "@/lib/client";
import { celebrate } from "@/lib/feel";
import { offlineDrafts, clearDraft } from "@/lib/offline";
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
  CountUp,
  Burst,
} from "@/components/ui";
import { ArrowLeftIcon } from "@/components/icons";
import { TutorPanel } from "@/components/TutorPanel";
import { MathText } from "@/components/MathText";
import { useT } from "@/components/I18n";

function ScoreRing({ score, total }) {
  const pct = total ? Math.min(1, score / total) : 0;
  const r = 30;
  const c = 2 * Math.PI * r;
  const color = pct >= 0.7 ? "#2e6e4f" : pct >= 0.4 ? "#e0794f" : "#ff5a36";
  return (
    <div className="relative h-20 w-20 shrink-0" role="img" aria-label={`Score ${score} out of ${total}`}>
      <svg viewBox="0 0 72 72" className="h-20 w-20 -rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" stroke="#e9e2d2" strokeWidth="7" />
        <circle
          className="ring-fill"
          style={{ "--ring-from": c }}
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
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <CountUp
          value={score}
          decimals={Number.isInteger(score) ? 0 : 1}
          className="font-display text-[22px] leading-none"
        />
        <span className="font-mono text-[11.5px] text-ink-3">/ {total}</span>
      </div>
    </div>
  );
}

/** A teacher's red-pen mark, drawn stroke by stroke: tick, half tick or cross. */
function PenMark({ awarded, max }) {
  const kind = awarded >= max ? "full" : awarded > 0 ? "part" : "miss";
  const color = { full: "text-moss", part: "text-amber", miss: "text-pen" }[kind];
  const paths = {
    full: ["M4 12.5l5 5L20 6"],
    part: ["M4 12.5l5 5L14 11", "M16 18h5"],
    miss: ["M6 6l12 12", "M18 6L6 18"],
  }[kind];
  return (
    <svg
      viewBox="0 0 24 24"
      className={`pen-mark mt-0.5 h-6 w-6 shrink-0 ${color}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths.map((d, i) => (
        <path
          key={d}
          d={d}
          pathLength="1"
          style={i ? { animationDelay: "calc(var(--d) + 180ms)" } : undefined}
        />
      ))}
    </svg>
  );
}

function Feedback({ attempt, fresh, review }) {
  const t = useT();
  const f = attempt.feedback;
  const full = attempt.score >= attempt.totalMarks;
  useEffect(() => {
    if (fresh && full) celebrate();
  }, [fresh, full]);
  return (
    <Card className="p-5">
      <div className="flex items-center gap-4">
        <div className="relative">
          <ScoreRing score={attempt.score} total={attempt.totalMarks} />
          {fresh && full && <Burst />}
        </div>
        <div>
          <div className="font-display text-xl">
            <CountUp value={Math.round((attempt.score / attempt.totalMarks) * 100)} />%
          </div>
          {f.summary && <p className="mt-0.5 text-sm text-ink-2">{f.summary}</p>}
          {review && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-marker-soft px-2.5 py-0.5 text-[13px] text-moss">
              Back for review {reviewWhen(review.dueOn)}, to lock it in
            </p>
          )}
        </div>
      </div>
      <ul className="mt-5 divide-y divide-line rounded-lg border border-line">
        {f.points.map((p, i) => (
          <li key={i} className="mark-row flex gap-3 px-3.5 py-3" style={{ "--d": `${350 + i * 260}ms` }}>
            <PenMark awarded={p.awarded} max={p.max} />
            <span
              className={`mt-0.5 shrink-0 self-start rounded px-1.5 py-0.5 font-mono text-[13px] font-medium ${p.awarded >= p.max ? "bg-moss-soft text-moss" : p.awarded > 0 ? "bg-warm-soft text-pen-dark" : "bg-pen-soft text-pen-dark"}`}
            >
              {p.awarded}/{p.max}
            </span>
            <div className="min-w-0 text-sm">
              <div className="font-medium">
                <MathText text={p.point} />
              </div>
              <div className="text-ink-2">
                <MathText text={p.comment} />
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {f.strengths?.length > 0 && (
          <div>
            <div className="text-[13px] font-medium uppercase tracking-wide text-moss">
              {t("What worked")}
            </div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-ink-2">
              {f.strengths.map((s, i) => (
                <li key={i}>
                  <MathText text={s} />
                </li>
              ))}
            </ul>
          </div>
        )}
        {f.improvements?.length > 0 && (
          <div>
            <div className="text-[13px] font-medium uppercase tracking-wide text-pen-dark">
              {t("To get full marks")}
            </div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-ink-2">
              {f.improvements.map((s, i) => (
                <li key={i}>
                  <MathText text={s} />
                </li>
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

/**
 * "Photo of my written answer": the student answers on paper, takes a photo, and the AI copies
 * their handwriting into the answer box. They check the text, then submit it for marking as usual.
 * The photo is read once and not stored.
 */
function AnswerPhoto({ practiceId, disabled, hasText, onRead }) {
  const t = useT();
  const { refreshCredits } = useShell();
  const input = useRef(null);
  const [state, setState] = useState({ busy: false, error: null, note: null });

  async function pick(e) {
    const raw = e.target.files?.[0];
    e.target.value = "";
    if (!raw) return;
    setState({ busy: true, error: null, note: null });
    try {
      const form = new FormData();
      form.append("photo", await compressImage(raw));
      const res = await api(`/api/practice/${practiceId}/read-answer`, { method: "POST", form });
      onRead(res.text);
      setState({
        busy: false,
        error: null,
        note: "Copied from your photo. Check it matches what you wrote, then submit.",
      });
    } catch (err) {
      setState({ busy: false, error: err.message, note: null });
    } finally {
      refreshCredits();
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={pick}
        tabIndex={-1}
        aria-hidden="true"
      />
      <Button
        type="button"
        variant="secondary"
        size="sm"
        loading={state.busy}
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        {!state.busy && (
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
            <circle cx="12" cy="13" r="3.5" />
          </svg>
        )}
        {state.busy ? t("Reading your handwriting…") : t("Answered on paper? Add a photo")}
      </Button>
      {state.note && hasText && <p className="text-[13px] text-moss">{state.note}</p>}
      {state.error && <Alert>{state.error}</Alert>}
    </div>
  );
}

const noSubscribe = () => () => {};

export function PracticeView({ id }) {
  const t = useT();
  const router = useRouter();
  const { refreshCredits } = useShell();
  const { data, error, loading, reload, setData } = useApi(`/api/practice/${id}`);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [selected, setSelected] = useState(0);
  const [showModel, setShowModel] = useState(false);
  const [freshId, setFreshId] = useState(null);
  // An answer written on the offline page for this question, waiting to be marked.
  const draft = useSyncExternalStore(
    noSubscribe,
    () => offlineDrafts()[id]?.text ?? null,
    () => null,
  );

  if (loading && !data) return <LoadingBlock label="Opening question…" />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;

  const { item, course, topic, attempts } = data;
  const guide = item.markingGuide;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setSubmitError(null);
    try {
      const { attempt, review } = await api(`/api/practice/${id}/attempts`, {
        method: "POST",
        body: { answer },
      });
      setData((d) => ({ ...d, attempts: [attempt, ...d.attempts], review }));
      setFreshId(attempt.id);
      clearDraft(id);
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

      <h1 className="sr-only">Practice question{topic ? ` on ${topic.name}` : ""}</h1>
      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-4">
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-1.5">
              {topic && <Badge tone="ink">{topic.name}</Badge>}
              <Badge tone="outline">{typeLabel[item.questionType]}</Badge>
              <span className="ml-auto font-mono text-[14px] text-ink-3">[{item.totalMarks} marks]</span>
            </div>
            <p className="mt-4 whitespace-pre-line font-display text-[19px] leading-relaxed">
              <MathText text={item.question} />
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
                {t("Your answer")}
              </label>
              {draft && !answer && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-marker-soft px-3.5 py-2.5 text-[14px] text-moss">
                  <span>You wrote an answer to this while offline.</span>
                  <Button type="button" size="sm" variant="secondary" onClick={() => setAnswer(draft)}>
                    Use it
                  </Button>
                </div>
              )}
              <Textarea
                id="answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                rows={10}
                maxLength={6000}
                placeholder="Answer as you would in the exam. Show your steps."
                disabled={busy}
              />
              <AnswerPhoto
                practiceId={id}
                disabled={busy}
                hasText={answer.trim().length > 0}
                onRead={(text) => setAnswer(text)}
              />
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[13px] text-ink-3">{answer.trim().length}/6000 · min 20</span>
                <Button type="submit" loading={busy} disabled={answer.trim().length < 20}>
                  {busy ? t("Marking…") : t("Submit for marking")}
                </Button>
              </div>
              <SlowHint active={busy} />
              {submitError && <Alert>{submitError}</Alert>}
              <p className="text-[13px] text-ink-3">
                Reading a photo and marking each use 1 AI credit. Feedback language can be changed in
                Settings.
              </p>
            </form>
          </Card>
        </div>

        <div className="space-y-4">
          {attempts.length === 0 ? (
            <Card className="p-5">
              <h3 className="font-display text-[22px] leading-tight">{t("How it’s marked")}</h3>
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
              <Feedback
                key={attempts[selected].id}
                attempt={attempts[selected]}
                fresh={attempts[selected].id === freshId}
                review={selected === 0 ? data.review : null}
              />
              <Card className="p-5">
                <button
                  onClick={() => setShowModel((s) => !s)}
                  className="flex w-full items-center justify-between text-left font-display text-[22px] leading-tight"
                >
                  {t("Marking guide & model answer")}
                  <span className="text-sm font-normal text-ink-3">{showModel ? "Hide" : "Show"}</span>
                </button>
                {showModel && (
                  <div className="mt-3 space-y-3 text-sm">
                    <ul className="space-y-1.5">
                      {guide.points.map((p, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="font-mono text-[13px] text-ink-3">[{p.marks}]</span>
                          <span>
                            <MathText text={p.point} />
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="rounded-lg bg-paper p-3 text-ink-2">
                      <MathText text={guide.modelAnswer} />
                    </div>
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
