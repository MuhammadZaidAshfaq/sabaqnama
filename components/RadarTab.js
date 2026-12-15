"use client";

import { useEffect, useState } from "react";
import { markRadarSeen } from "@/components/WelcomeTour";
import { useApi, api, plural, formatDate, pkToday } from "@/lib/client";
import { buildStudyPlan } from "@/lib/plan";
import { useShell } from "@/components/AppShell";
import { Card, Badge, Button, EmptyState, ErrorBlock, LoadingBlock, Alert, CountUp } from "@/components/ui";
import { RadarIcon, RefreshIcon } from "@/components/icons";
import { ExamRadar3D } from "@/components/three/ExamRadar3D";
import { useT } from "@/components/I18n";

const heatTone = { hot: "hot", warm: "warm", cold: "cold", unseen: "outline" };
const heatText = { hot: "Hot", warm: "Warm", cold: "Rare", unseen: "Never asked" };

function shortLabel(label) {
  // "Fall 2024 Final" → "F24 Fin"
  const [term, year, exam] = label.split(" ");
  return `${term[0]}${year.slice(2)}${exam === "Final" ? "" : ` ${exam}`}`;
}

function cellStyle(marks, max) {
  if (!marks) return {};
  const t = Math.min(1, marks / Math.max(1, max));
  // paper → soft coral → red pen; the darkest cells get white numbers for contrast
  if (t < 0.5) return { background: `rgba(255,180,158,${0.35 + t * 1.1})` };
  if (t < 0.78) return { background: `rgba(255,90,54,${0.45 + (t - 0.5) * 1.2})` };
  return { background: "#c93a1b", color: "#fff" };
}

export function RadarTab({ courseId, examDate, onPractise, onGoTo, onEditExam }) {
  const t = useT();
  const { refreshCredits } = useShell();
  const { data, error, loading, reload } = useApi(`/api/courses/${courseId}/radar`);
  const [retagging, setRetagging] = useState(false);
  const [notice, setNotice] = useState(null);
  const [view3d, setView3d] = useState(false);
  const [picked, setPicked] = useState(null);
  const ready = Boolean(data);
  useEffect(() => {
    if (ready) markRadarSeen();
  }, [ready]);

  if (loading && !data) return <LoadingBlock label="Reading your papers…" />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;

  const { radar } = data;
  const { summary } = radar;

  if (radar.topics.length < 3)
    return (
      <EmptyState
        icon={<RadarIcon className="h-9 w-9" />}
        title="Add your syllabus first"
        action={<Button onClick={() => onGoTo("syllabus")}>Add syllabus topics</Button>}
      >
        The Radar matches every past-paper question to a syllabus topic. Paste your course outline and
        Sabaqnama will list the topics for you.
      </EmptyState>
    );

  if (summary.paperCount === 0)
    return (
      <EmptyState
        icon={<RadarIcon className="h-9 w-9" />}
        title="Scan your first past paper"
        action={<Button onClick={() => onGoTo("papers")}>Scan a paper</Button>}
      >
        With even two or three papers you’ll start to see which topics keep coming back.
      </EmptyState>
    );

  async function retag() {
    setRetagging(true);
    setNotice(null);
    try {
      const res = await api(`/api/courses/${courseId}/retag`, { method: "POST" });
      setNotice({
        tone: "success",
        text: `Re-tagged ${res.updated} question${res.updated === 1 ? "" : "s"}.`,
      });
      reload();
    } catch (e) {
      setNotice({ tone: "error", text: e.message });
    } finally {
      setRetagging(false);
      refreshCredits();
    }
  }

  const rows = [...radar.topics].sort((a, b) => b.likelihood - a.likelihood || b.avgMarks - a.avgMarks);
  const maxCell = Math.max(1, ...radar.topics.flatMap((t) => t.marksByPaper));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-[14px] text-ink-2">
        <Badge tone="neutral">
          <CountUp value={summary.paperCount} /> {summary.paperCount === 1 ? "paper" : "papers"}
        </Badge>
        <Badge tone="neutral">
          <CountUp value={summary.questionCount} /> {summary.questionCount === 1 ? "question" : "questions"}
        </Badge>
        <Badge tone="hot">
          <CountUp value={summary.hotCount} /> hot {summary.hotCount === 1 ? "topic" : "topics"}
        </Badge>
        <Badge tone="outline">
          <CountUp value={summary.unseenCount} /> never asked
        </Badge>
        {summary.untagged > 0 && (
          <span className="ml-auto inline-flex items-center gap-2">
            <span className="text-ink-3">{summary.untagged} untagged</span>
            <Button size="sm" variant="secondary" loading={retagging} onClick={retag}>
              <RefreshIcon className="h-3.5 w-3.5" /> Re-tag
            </Button>
          </span>
        )}
      </div>
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <PlanCard
          examDate={examDate}
          topics={radar.topics}
          onPractise={onPractise}
          onGoTo={onGoTo}
          onEditExam={onEditExam}
        />
        <MasteryCard topics={radar.topics} onPractise={onPractise} />
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-[22px] leading-tight">{t("Topic constellation")}</h3>
            <p className="mt-0.5 text-[14px] text-ink-3">
              Bigger, warmer dots are asked more often. Drag to turn it, tap a dot for details.
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setView3d((v) => !v)}>
            {view3d ? t("Hide 3D view") : t("Show 3D view")}
          </Button>
        </div>
        {view3d && (
          <div className="mt-4">
            <ExamRadar3D
              topics={radar.topics}
              paperCount={summary.paperCount}
              selectedId={picked}
              onSelectTopic={setPicked}
            />
            {picked &&
              (() => {
                const t = radar.topics.find((x) => x.topicId === picked);
                if (!t) return null;
                const asked = t.marksByPaper.filter(Boolean).length;
                return (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ink/5 px-4 py-3">
                    <div>
                      <div className="font-medium">{t.name}</div>
                      <div className="text-[14px] text-ink-2">
                        {asked}/{summary.paperCount} papers · ~{t.avgMarks} marks ·{" "}
                        {Math.round(t.likelihood * 100)}% chance
                      </div>
                    </div>
                    <Button size="sm" onClick={() => onPractise(t.topicId)}>
                      Practise this
                    </Button>
                  </div>
                );
              })()}
          </div>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.35fr]">
        <Card className="p-5">
          <h3 className="font-display text-[22px] leading-tight">{t("Study next")}</h3>
          <p className="mt-0.5 text-[14px] text-ink-3">
            Likely to be asked × marks it carries × how much you still need it.
          </p>
          {radar.studyNext.length === 0 ? (
            <p className="mt-6 text-sm text-ink-2">
              Nothing urgent — you’ve covered the topics that come up.
            </p>
          ) : (
            <ol className="mt-4 space-y-4">
              {radar.studyNext.map((t, i) => (
                <li key={t.topicId} className="flex gap-3">
                  <span className="mt-0.5 font-display text-xl leading-none text-ink-3">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{t.name}</span>
                      <span className="font-mono text-[13px] text-ink-3">{t.priority}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10">
                      <div
                        className={`bar-grow h-full rounded-full ${t.heat === "hot" ? "bg-pen" : "bg-warm"}`}
                        style={{ width: `${t.priority}%` }}
                      />
                    </div>
                    <div className="mt-1.5 text-[13.5px] text-ink-2">
                      In {t.appearances}/{summary.paperCount} papers · ~{t.avgMarks} marks
                      {t.mastery != null && (
                        <>
                          {" "}
                          · your score{" "}
                          <span className="font-medium text-ink">{Math.round(t.mastery * 100)}%</span>
                        </>
                      )}
                    </div>
                    <button
                      onClick={() => onPractise(t.topicId)}
                      className="mt-1 text-[14px] font-medium text-pen-dark hover:text-ink"
                    >
                      Practise this →
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-baseline justify-between px-5 pt-5">
            <h3 className="font-display text-[22px] leading-tight">{t("Topic × paper heatmap")}</h3>
            <span className="text-[13px] text-ink-3">marks per topic</span>
          </div>
          <div className="mt-3 overflow-x-auto pb-2">
            <table className="w-full border-separate border-spacing-0 text-[14px]">
              <thead>
                <tr className="text-[12px] text-ink-3">
                  <th className="sticky left-0 z-10 bg-card px-5 py-2 text-left font-medium">Topic</th>
                  {radar.papers.map((p) => (
                    <th
                      key={p.id}
                      className="px-1 py-2 font-mono font-medium"
                      title={[p.source, p.heldOn ? `held ${formatDate(p.heldOn)}` : null]
                        .filter(Boolean)
                        .join(" · ")}
                    >
                      {shortLabel(p.label)}
                    </th>
                  ))}
                  <th className="px-4 py-2 text-right font-medium">Chance</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t, r) => (
                  <tr key={t.topicId}>
                    <td className="sticky left-0 z-10 max-w-[170px] border-t border-line bg-card px-5 py-2">
                      <div className="truncate" title={t.name}>
                        {t.name}
                      </div>
                    </td>
                    {t.marksByPaper.map((m, i) => (
                      <td key={i} className="border-t border-line px-1 py-1.5 text-center">
                        <span
                          className={`heat-cell mx-auto flex h-7 w-9 items-center justify-center rounded-md font-mono text-[12.5px] ${m ? "" : "text-line-2"}`}
                          style={{ ...cellStyle(m, maxCell), "--w": r + i }}
                          title={`${t.name} — ${radar.papers[i].source}: ${m ? `${m} marks` : "not asked"}`}
                        >
                          {m || "·"}
                        </span>
                      </td>
                    ))}
                    <td className="border-t border-line px-4 py-2 text-right">
                      <Badge tone={heatTone[t.heat]}>
                        {t.heat === "unseen" ? heatText.unseen : `${Math.round(t.likelihood * 100)}%`}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-5 py-3 text-[13px] leading-relaxed text-ink-3">
            “Chance” is the share of papers that asked this topic, with newer papers counting more (newest
            ×1.0, oldest ×0.5). It’s a pattern in past papers, not a promise about your exam.
          </p>
        </Card>
      </div>
    </div>
  );
}

const dayName = (iso, i, t) =>
  i === 0
    ? t("Today")
    : i === 1
      ? t("Tomorrow")
      : new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
          weekday: "short",
          day: "numeric",
          timeZone: "UTC",
        });

/** The next 7 days of the exam-day plan (lib/plan.js), built from this Radar. */
function PlanCard({ examDate, topics, onPractise, onGoTo, onEditExam }) {
  const t = useT();
  const plan = buildStudyPlan({ examDate, today: pkToday(), topics, maxDays: 7 });
  return (
    <Card className="p-5">
      <h3 className="font-display text-[22px] leading-tight">{t("Your plan to the exam")}</h3>
      {!examDate ? (
        <div className="mt-2 space-y-3 text-[14.5px] text-ink-2">
          <p>Add the exam date and Sabaqnama will spread your most likely topics over the days left.</p>
          <Button size="sm" variant="secondary" onClick={onEditExam}>
            {t("Add exam date")}
          </Button>
        </div>
      ) : plan.length === 0 ? (
        <p className="mt-2 text-[14.5px] text-ink-2">
          This exam date has passed. Update it to plan the next one.
        </p>
      ) : (
        <ol className="mt-3 space-y-2.5">
          {plan.map((d, i) => (
            <li key={d.date} className="flex gap-3">
              <span
                className={`w-[76px] shrink-0 pt-1 text-[13px] ${i === 0 ? "font-medium text-pen-dark" : "text-ink-3"}`}
              >
                {dayName(d.date, i, t)}
              </span>
              <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                {d.kind === "study" &&
                  d.items.map((t) => (
                    <button
                      key={t.topicId}
                      onClick={() => onPractise(t.topicId)}
                      className="max-w-full truncate rounded-full bg-marker-soft px-3 py-1 text-[14px] text-moss transition-colors hover:bg-marker"
                    >
                      {t.name} · {t.questions} Q
                    </button>
                  ))}
                {d.kind === "mock" && (
                  <button
                    onClick={() => onGoTo("mocks")}
                    className="rounded-full bg-pen-soft px-3 py-1 text-[14px] text-pen-dark transition-colors hover:bg-warm"
                  >
                    {t("Timed mock exam")}
                  </button>
                )}
                {d.kind === "light" && (
                  <span className="rounded-full bg-paper-2 px-3 py-1 text-[14px] text-ink-2">
                    {t("Light review, then rest")}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

/** One ring per topic: how well your recent practice answers on it scored. */
function MasteryCard({ topics, onPractise }) {
  const t = useT();
  const shown = [...topics]
    .sort((a, b) => (b.mastery ?? -1) - (a.mastery ?? -1) || b.likelihood - a.likelihood)
    .slice(0, 8);
  return (
    <Card className="p-5">
      <h3 className="font-display text-[22px] leading-tight">{t("Topic mastery")}</h3>
      <p className="mt-0.5 text-[14px] text-ink-3">
        Your last three practice scores per topic. Tap one to practise.
      </p>
      <ul className="mt-4 grid grid-cols-4 gap-x-2 gap-y-4">
        {shown.map((t) => (
          <li key={t.topicId}>
            <button
              onClick={() => onPractise(t.topicId)}
              className="group flex w-full flex-col items-center gap-1.5"
            >
              <MasteryRing value={t.mastery} />
              <span className="line-clamp-2 text-center text-[12.5px] leading-tight text-ink-2 group-hover:text-ink">
                {t.name}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function MasteryRing({ value }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const pct = value ?? 0;
  const color = pct >= 0.7 ? "#0d5c46" : pct >= 0.4 ? "#e0794f" : "#ff5a36";
  return (
    <div
      className="relative h-14 w-14"
      aria-label={value == null ? "Not practised yet" : `${Math.round(pct * 100)}% mastery`}
      role="img"
    >
      <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90">
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke="#e7e4d8"
          strokeWidth="5"
          strokeDasharray={value == null ? "3 4" : undefined}
        />
        {value != null && (
          <circle
            className="ring-fill"
            style={{ "--ring-from": c }}
            cx="28"
            cy="28"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct)}
          />
        )}
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-mono text-[12px] text-ink-2"
        aria-hidden="true"
      >
        {value == null ? "–" : <CountUp value={Math.round(pct * 100)} />}
      </span>
    </div>
  );
}
