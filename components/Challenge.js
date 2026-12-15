"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useApi, api, typeLabel } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import {
  Alert,
  Badge,
  Button,
  Card,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  Textarea,
  Burst,
  CountUp,
} from "@/components/ui";
import { MathText } from "@/components/MathText";
import { celebrate } from "@/lib/feel";

const SIZE = 3;

/** Pick three of your practice questions and get a link to send to friends. */
export function ChallengeCreate({ courseId }) {
  const { data, error, loading, reload } = useApi(courseId ? `/api/practice?courseId=${courseId}` : null);
  const course = useApi(courseId ? `/api/courses/${courseId}` : null);
  const [picked, setPicked] = useState(null);
  const [state, setState] = useState({ busy: false, error: null, code: null });
  const items = useMemo(() => data?.items ?? [], [data]);
  const chosen = picked ?? items.slice(0, SIZE).map((i) => i.id);

  if (!courseId) return <ErrorBlock error="Open a course first, then choose “Challenge a friend”." />;
  if ((loading && !data) || (course.loading && !course.data)) return <LoadingBlock />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;

  const toggle = (id) =>
    setPicked(
      chosen.includes(id) ? chosen.filter((x) => x !== id) : chosen.length < SIZE ? [...chosen, id] : chosen,
    );

  async function create() {
    setState({ busy: true, error: null, code: null });
    try {
      const { code } = await api("/api/challenges", {
        method: "POST",
        body: { courseId, practiceIds: chosen },
      });
      setState({ busy: false, error: null, code });
    } catch (err) {
      setState({ busy: false, error: err.message, code: null });
    }
  }

  const title = course.data?.course?.title?.replace(/\s*\(sample\)\s*$/i, "");
  if (state.code) {
    const link = `${window.location.origin}/c/${state.code}`;
    const text = `I challenge you: 3 exam questions on ${title}. Beat my score on Sabaqnama: ${link}`;
    return (
      <>
        <PageHeader title="Challenge ready">
          Send the link. Anyone who opens it answers the same three questions.
        </PageHeader>
        <Card className="relative max-w-xl space-y-4 p-6">
          <Burst />
          <div className="break-all rounded-lg bg-paper-2 px-4 py-3 font-mono text-[15px]">{link}</div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(text)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-dark"
            >
              Send on WhatsApp
            </a>
            <Button variant="secondary" onClick={() => navigator.clipboard?.writeText(link)}>
              Copy link
            </Button>
            <Link
              href={`/challenges/${state.code}`}
              className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-ink-2 hover:bg-paper-2"
            >
              Take it yourself
            </Link>
          </div>
          <p className="text-[13.5px] text-ink-3">
            Friends see your first name and score, never your answers. Marking their three answers uses 3 of
            their AI credits.
          </p>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Challenge a friend">
        Pick {SIZE} of your practice questions{title ? ` from ${title}` : ""}. Friends answer them and the AI
        marks everyone the same way.
      </PageHeader>
      {items.length < SIZE ? (
        <Alert tone="info">
          You need at least {SIZE} practice questions in this course. Make a few in the Practice tab first.
        </Alert>
      ) : (
        <div className="space-y-4">
          <ul className="grid gap-3 md:grid-cols-2">
            {items.map((it) => {
              const on = chosen.includes(it.id);
              return (
                <li key={it.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(it.id)}
                    className={`glass block h-full w-full rounded-xl p-4 text-left transition-[box-shadow,transform] ${on ? "ring-2 ring-pen" : "hover:-translate-y-0.5"}`}
                  >
                    <div className="flex items-center gap-1.5 text-[13px]">
                      {it.topicName && <Badge tone="ink">{it.topicName}</Badge>}
                      <span className="ml-auto font-mono text-ink-3">[{it.totalMarks}]</span>
                    </div>
                    <p className="mt-2 line-clamp-3 text-[15px] leading-snug">
                      <MathText text={it.question} />
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="flex items-center gap-3">
            <Button onClick={create} loading={state.busy} disabled={chosen.length !== SIZE}>
              Create challenge
            </Button>
            <span className="text-[14px] text-ink-3">
              {chosen.length}/{SIZE} picked
            </span>
          </div>
          {state.error && <Alert>{state.error}</Alert>}
        </div>
      )}
    </>
  );
}

function Scoreboard({ rows }) {
  return (
    <ol className="divide-y divide-line">
      {rows.map((r, i) => (
        <li
          key={`${r.name}-${i}`}
          className={`mark-row flex items-center gap-3 py-2.5 ${r.isMe ? "font-medium" : ""}`}
          style={{ "--d": `${i * 90}ms` }}
        >
          <span className="w-6 font-display text-[22px] text-ink-3">{i + 1}</span>
          <span className="flex-1">
            {r.name}
            {r.isMe && <span className="ml-1.5 text-[13px] text-pen-dark">you</span>}
          </span>
          <span className="font-mono text-[15px]">
            {r.score}/{r.total}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Taking a challenge: three answers, marked together, then the scoreboard. */
export function ChallengeView({ code }) {
  const { refreshCredits } = useShell();
  const { data, error, loading, reload, setData } = useApi(`/api/challenges/${code}`);
  const [answers, setAnswers] = useState(["", "", ""]);
  const [state, setState] = useState({ busy: false, error: null, fresh: false });

  if (loading && !data) return <LoadingBlock label="Opening challenge…" />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;
  const { challenge, entry, leaderboard } = data;

  async function submit(e) {
    e.preventDefault();
    setState({ busy: true, error: null, fresh: false });
    try {
      const res = await api(`/api/challenges/${code}/entries`, { method: "POST", body: { answers } });
      setState({ busy: false, error: null, fresh: true });
      if (res.entry.score >= res.entry.total * 0.7) celebrate();
      reload();
      setData((d) => ({ ...d, entry: res.entry, leaderboard: res.leaderboard }));
    } catch (err) {
      setState({ busy: false, error: err.message, fresh: false });
    } finally {
      refreshCredits();
    }
  }

  return (
    <>
      <PageHeader
        eyebrow={challenge.courseTitle}
        title={challenge.isOwner ? "Your challenge" : `${challenge.ownerName} challenged you`}
      >
        Three exam questions, marked by the same AI examiner for everyone.
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <form onSubmit={submit} className="space-y-4">
          {challenge.questions.map((q, i) => (
            <Card key={i} className="p-5">
              <div className="flex items-center gap-2 text-[13.5px]">
                <span className="font-mono font-medium">Q{i + 1}</span>
                <Badge tone="outline">{typeLabel[q.questionType] ?? q.questionType}</Badge>
                <span className="ml-auto font-mono text-ink-3">[{q.totalMarks} marks]</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-[16px] leading-relaxed">
                <MathText text={q.question} />
              </p>
              {entry ? (
                <div className="mt-3 rounded-lg bg-paper-2 px-3.5 py-2.5 text-[14.5px]">
                  <span className="font-mono font-medium">
                    {entry.results[i].score}/{entry.results[i].total}
                  </span>{" "}
                  · <MathText text={entry.results[i].summary} />
                  {q.markingGuide?.modelAnswer && (
                    <details className="mt-2 text-ink-2">
                      <summary className="cursor-pointer text-[13.5px] text-ink-3">Model answer</summary>
                      <div className="mt-1.5">
                        <MathText text={q.markingGuide.modelAnswer} />
                      </div>
                    </details>
                  )}
                </div>
              ) : (
                <Textarea
                  className="mt-3"
                  rows={5}
                  maxLength={4000}
                  aria-label={`Answer to question ${i + 1}`}
                  placeholder="Write your answer. Show your working."
                  value={answers[i]}
                  disabled={state.busy}
                  onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
                />
              )}
            </Card>
          ))}
          {!entry && (
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" loading={state.busy}>
                {state.busy ? "Marking all three…" : "Submit my answers"}
              </Button>
              <span className="text-[13.5px] text-ink-3">Uses 3 AI credits. You get one try.</span>
            </div>
          )}
          {state.error && <Alert>{state.error}</Alert>}
        </form>
        <aside className="space-y-4">
          <Card className="relative p-5">
            {state.fresh && <Burst />}
            {entry && (
              <div className="mb-4">
                <div className="text-[13px] font-medium uppercase tracking-wide text-moss">Your score</div>
                <div className="font-display text-[56px] leading-none">
                  <CountUp value={entry.score} decimals={Number.isInteger(entry.score) ? 0 : 1} />
                  <span className="text-[26px] text-ink-3">/{entry.total}</span>
                </div>
              </div>
            )}
            <h2 className="font-display text-[22px] leading-tight">Scoreboard</h2>
            {leaderboard.length ? (
              <Scoreboard rows={leaderboard} />
            ) : (
              <p className="mt-2 text-[14.5px] text-ink-2">No one has answered yet. Be the first.</p>
            )}
          </Card>
          <p className="text-[13px] text-ink-3">Only first names and scores are shown here, never answers.</p>
        </aside>
      </div>
    </>
  );
}
