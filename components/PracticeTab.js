"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApi, api, typeLabel } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import { rememberForOffline } from "@/lib/offline";
import {
  Button,
  Card,
  Badge,
  Field,
  Select,
  Alert,
  SlowHint,
  ErrorBlock,
  LoadingBlock,
  EmptyState,
} from "@/components/ui";
import { PenIcon } from "@/components/icons";
import { MathText } from "@/components/MathText";

export function PracticeTab({ course, topics, initialTopic, onGoTo }) {
  const router = useRouter();
  const { refreshCredits } = useShell();
  const { data, error, loading, reload } = useApi(`/api/practice?courseId=${course.id}`);
  const [topicId, setTopicId] = useState(
    topics.some((t) => t.id === initialTopic) ? initialTopic : (topics[0]?.id ?? ""),
  );
  const [busy, setBusy] = useState(false);
  const [genError, setGenError] = useState(null);
  const { user } = useShell();
  // Keep this course's practice questions in the browser for offline practice (lib/offline.js).
  useEffect(() => {
    if (data?.items?.length && user?.id) rememberForOffline(user.id, course, data.items);
  }, [data, user?.id, course]);

  if (topics.length === 0)
    return (
      <EmptyState
        title="No topics yet"
        action={<Button onClick={() => onGoTo("syllabus")}>Add syllabus</Button>}
      >
        Practice questions are written per topic, using your real past questions as examples.
      </EmptyState>
    );

  async function generate() {
    setBusy(true);
    setGenError(null);
    try {
      const { item } = await api("/api/practice", { method: "POST", body: { courseId: course.id, topicId } });
      refreshCredits();
      router.push(`/practice/${item.id}`);
    } catch (e) {
      setGenError(e.message);
      setBusy(false);
      refreshCredits();
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
      <Card className="h-fit p-5">
        <h3 className="font-display text-[22px] leading-tight">New practice question</h3>
        <p className="mt-0.5 text-[14px] text-ink-3">
          Written in the style of your past papers, with a marking guide · 1 AI credit
        </p>
        <div className="mt-4 space-y-3">
          <Field label="Topic" htmlFor="practice-topic">
            <Select
              id="practice-topic"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              disabled={busy}
            >
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
          <SlowHint active={busy} />
          {genError && <Alert>{genError}</Alert>}
          <Button onClick={generate} loading={busy} className="w-full">
            {busy ? "Writing your question…" : "Generate question"}
          </Button>
        </div>
      </Card>

      <div>
        <h3 className="mb-3 font-display text-[22px] leading-tight">Your practice questions</h3>
        {loading && !data ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock error={error} onRetry={reload} />
        ) : data.items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-2 px-4 py-8 text-center text-sm text-ink-3">
            Generate your first question — your answers and scores will be listed here.
          </p>
        ) : (
          <Card className="divide-y divide-line overflow-hidden">
            {data.items.map((it) => {
              const pct = it.attemptCount ? Math.round((it.bestScore / it.totalMarks) * 100) : null;
              return (
                <Link
                  key={it.id}
                  href={`/practice/${it.id}`}
                  className="flex items-start gap-3 px-4 py-3.5 hover:bg-paper sm:px-5"
                >
                  <PenIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[15.5px] leading-snug">
                      <MathText text={it.question} />
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {it.topicName && <Badge tone="ink">{it.topicName}</Badge>}
                      <Badge tone="outline">
                        {typeLabel[it.questionType]} · {it.totalMarks} marks
                      </Badge>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    {pct == null ? (
                      <span className="text-[13px] text-ink-3">not tried</span>
                    ) : (
                      <span
                        className={`font-display text-[22px] leading-tight font-semibold ${pct >= 70 ? "text-moss" : pct >= 40 ? "text-[#b8341a]" : "text-pen-dark"}`}
                      >
                        {pct}%
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </Card>
        )}
      </div>
    </div>
  );
}
