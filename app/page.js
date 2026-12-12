import Link from "next/link";
import { Hero3D } from "@/components/three/Hero3D";
import { Tick, Cross } from "@/components/Glyphs";
import { ScrollProgress, ScrollWords, ScrollBand, ScrollStory } from "@/components/ScrollFX";
import { getSessionUser } from "@/lib/auth";
import { Logo, EchoWordmark } from "@/components/Logo";
import { Reveal } from "@/components/Reveal";
import { TiltTile } from "@/components/TiltTile";
import { ScanIllo, RadarIllo, PracticeIllo, MockIllo } from "@/components/Illustrations";

const STEPS = [
  {
    k: "01",
    title: "Snap or find your past papers",
    body: "Photos from the class WhatsApp group are fine. Or open the shared library: Matric and Intermediate papers from all 29 boards in Pakistan, by class, subject and year — plus your own O and A Level papers.",
  },
  {
    k: "02",
    title: "See what keeps coming back",
    body: "Each question is matched to your syllabus. The Exam Radar shows which topics appear in almost every paper, how many marks they carry, and what's never been asked.",
  },
  {
    k: "03",
    title: "Practise the right things",
    body: "Get fresh questions in your examiner's style with a marking guide. Type your answer, get marked point by point — in English or Roman Urdu.",
  },
];

/* Tiny decorative previews for the three steps. They are aria-hidden: the copy beside them says it all. */
function ScanPreview() {
  return (
    <div
      aria-hidden="true"
      className="relative mt-5 h-24 overflow-hidden rounded-lg border border-ink/10 bg-white/70 p-3"
    >
      <div className="space-y-2">
        <span className="block h-1.5 w-4/5 rounded bg-ink/15" />
        <span className="block h-1.5 w-3/5 rounded bg-ink/15" />
        <span className="block h-1.5 w-2/3 rounded bg-ink/15" />
      </div>
      <span className="scan-line absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-emerald-400/0 via-emerald-400/35 to-emerald-400/0" />
      <span className="absolute bottom-2 right-2 rounded bg-brand px-1.5 py-0.5 font-mono text-[11px] text-white">
        Q1 · Q2 · Q3 found
      </span>
    </div>
  );
}

function RadarPreview() {
  const bars = [
    ["A* search", 100, "bg-pen", "5/5"],
    ["Alpha-beta", 100, "bg-pen", "5/5"],
    ["CSP", 80, "bg-warm", "4/5"],
  ];
  return (
    <div aria-hidden="true" className="mt-5 space-y-2 rounded-lg border border-ink/10 bg-white/70 p-3">
      {bars.map(([name, w, c, f], i) => (
        <div key={name} className="flex items-center gap-2 text-[12.5px]">
          <span className="w-20 shrink-0 truncate">{name}</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
            <span
              className={`bar-in block h-full rounded-full ${c}`}
              style={{ width: `${w}%`, "--d": `${300 + i * 120}ms` }}
            />
          </span>
          <span className="w-7 text-right font-mono text-[11px] text-ink-3">{f}</span>
        </div>
      ))}
    </div>
  );
}

function MarkingPreview() {
  return (
    <div aria-hidden="true" className="mt-5 rounded-lg border border-ink/10 bg-white/70 p-3 text-[12.5px]">
      <div className="flex items-center justify-between">
        <span className="font-mono text-ink-3">Q2 · A* trace</span>
        <span className="font-mono font-medium">7/10</span>
      </div>
      <ul className="mt-2 space-y-1 text-ink-2">
        <li className="flex gap-1.5">
          <Tick className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" /> Expands S first
        </li>
        <li className="flex gap-1.5">
          <Tick className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" /> Correct f(n) values
        </li>
        <li className="flex gap-1.5">
          <Cross className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pen-dark" /> Missed the tie-break rule
        </li>
      </ul>
      <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-moss-soft px-2 py-0.5 text-[11.5px] font-medium text-moss">
        <span className="h-1.5 w-1.5 rounded-full bg-brand" /> Confidence: high
      </span>
    </div>
  );
}

const PREVIEWS = [ScanPreview, RadarPreview, MarkingPreview];
const ILLOS = [ScanIllo, RadarIllo, PracticeIllo];

const TICKER = [
  "Past papers",
  "Exam Radar",
  "Study next",
  "Practice with marking",
  "Timed mock exams",
  "AI tutor",
  "29 boards",
  "English · Roman Urdu · اردو",
];

function Marquee() {
  const run = (
    <div className="marquee-run" aria-hidden="true">
      {TICKER.map((t) => (
        <span
          key={t}
          className="flex items-center gap-10 whitespace-nowrap font-display text-[26px] italic sm:text-[34px]"
        >
          {t}
          <span className="h-2.5 w-2.5 rotate-45 bg-pen" />
        </span>
      ))}
    </div>
  );
  return (
    <section
      aria-label="What Sabaqnama does"
      className="-my-2 -rotate-[1.2deg] scale-[1.02] bg-pen py-6 text-deep"
    >
      <div className="marquee">
        {run}
        {run}
      </div>
    </section>
  );
}

function Statement() {
  return (
    <section className="surface-emerald relative overflow-hidden border-y border-white/10 py-20 sm:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(255,90,54,0.25),transparent_65%)]"
      />
      <div className="relative mx-auto max-w-6xl px-4">
        <p className="mb-6 text-[14px] font-medium uppercase tracking-[0.18em] text-marker">The idea</p>
        <h2 className="display-xl text-paper">
          <span className="scroll-slide-l block">What came back,</span>
          <span className="scroll-slide-r block text-outline [--stroke:#a7f3d0]">comes back.</span>
        </h2>
        <ScrollWords
          className="mt-8 max-w-3xl font-display text-[clamp(26px,3.6vw,46px)] leading-[1.12] tracking-[-0.01em] text-paper"
          text="Examiners reuse topics. Sabaqnama counts them across every paper you add, so you spend your nights on the chapters that carry the marks."
        />
        <dl className="mt-14 grid gap-10 sm:grid-cols-3">
          {[
            ["29", "boards in Pakistan"],
            ["5", "levels, Matric to university"],
            ["3", "ways to answer: English, Roman Urdu, اردو"],
          ].map(([n, l]) => (
            <Reveal key={l}>
              <dt className="stat-num text-marker">{n}</dt>
              <dd className="mt-3 max-w-[16rem] text-[16px] text-white/70">{l}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}

const COVERAGE = ["Matric", "Intermediate", "O Level", "A Level", "University"];

export default async function Landing() {
  const user = await getSessionUser();
  const primary = user
    ? { href: "/dashboard", label: "Open your dashboard" }
    : { href: "/register", label: "Start free" };

  return (
    <div className="min-h-dvh overflow-x-clip">
      <ScrollProgress />
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo />
          <nav className="flex items-center gap-1 text-sm">
            {!user && (
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-lg px-3 font-medium text-ink-2 hover:text-ink"
              >
                Log in
              </Link>
            )}
            <Link
              href={primary.href}
              className="ml-1 inline-flex h-10 items-center rounded-lg bg-brand px-4 font-medium text-white transition-colors hover:bg-brand-dark"
            >
              {user ? "Dashboard" : "Start free"}
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-deep text-paper">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(255,90,54,0.45),transparent_62%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-52 -left-40 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(167,243,208,0.22),transparent_62%)]"
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-20 pt-12 sm:pt-20 lg:grid-cols-[1.3fr_1fr] lg:pb-28">
            <div>
              <p
                style={{ "--d": "0ms" }}
                className="rise mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[13.5px] text-white/80"
              >
                <span
                  lang="ur"
                  dir="rtl"
                  className="font-nastaliq translate-y-[1px] text-[16px] leading-none text-marker"
                >
                  سبق نامہ
                </span>
                <span className="text-white/40">·</span> past-paper study, for Pakistan
              </p>
              <h1
                style={{ "--d": "80ms" }}
                className="rise font-display text-[58px] leading-[0.9] tracking-[-0.035em] sm:text-[104px] lg:text-[128px]"
              >
                Your past papers already know <em className="text-pen">what&rsquo;s coming.</em>
              </h1>
              <p
                style={{ "--d": "160ms" }}
                className="rise mt-7 max-w-xl text-[18px] leading-relaxed text-white/75"
              >
                Sabaqnama reads the papers you already have, finds the topics your exams keep repeating, and
                turns them into a study plan, with fresh practice questions and honest marking.
              </p>
              <div style={{ "--d": "240ms" }} className="rise mt-9 flex flex-wrap items-center gap-3">
                <Link
                  href={primary.href}
                  className="inline-flex h-14 items-center rounded-full bg-pen px-8 text-[17px] font-semibold text-deep transition-transform hover:-translate-y-0.5 hover:bg-warm"
                >
                  {primary.label}
                </Link>
                {!user && (
                  <Link
                    href="/login"
                    className="inline-flex h-14 items-center rounded-full border border-white/30 px-7 text-[17px] font-medium text-white transition-colors hover:bg-white/10"
                  >
                    I have an account
                  </Link>
                )}
              </div>
              <p style={{ "--d": "320ms" }} className="rise mt-5 text-balance text-[14px] text-white/55">
                University, Matric, Intermediate, O and A Level&nbsp;·&nbsp;works on your phone
              </p>
            </div>

            <div aria-hidden="true" className="mx-auto w-full max-w-[420px]">
              <Hero3D className="h-[430px] w-full sm:h-[500px]">
                <div className="relative h-full w-full">
                  <div className="float-a absolute left-0 top-2 w-[13.5rem] -rotate-[9deg] rounded-2xl bg-paper p-4 text-ink shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] sm:w-60">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-ink-3">
                      Paper 2024 · Q3
                    </div>
                    <div className="mt-3 space-y-2">
                      <span className="block h-2 w-full rounded bg-ink/15" />
                      <span className="block h-2 w-4/5 rounded bg-ink/15" />
                      <span className="block h-2 w-3/5 rounded bg-ink/15" />
                    </div>
                    <div className="mt-4 inline-flex rounded-md bg-marker px-2 py-1 font-mono text-[11px] text-deep">
                      Topic found: A* search
                    </div>
                  </div>

                  <div className="float-b absolute right-0 top-28 w-[14rem] rotate-[6deg] rounded-2xl bg-marker p-5 text-deep shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] sm:w-64">
                    <div className="font-mono text-[11px] uppercase tracking-wider">Exam Radar</div>
                    <div className="mt-1 font-display text-[88px] leading-none tracking-[-0.04em]">5/5</div>
                    <div className="text-[14px] font-medium">papers asked about it</div>
                  </div>

                  <div className="float-c absolute bottom-0 left-6 w-[15rem] -rotate-[3deg] rounded-2xl bg-pen p-5 text-deep shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] sm:w-64">
                    <div className="font-mono text-[11px] uppercase tracking-wider">Study next</div>
                    <ul className="mt-2 space-y-1.5 text-[15px] font-semibold">
                      <li>1. A* search</li>
                      <li>2. Alpha-beta pruning</li>
                      <li>3. Constraint satisfaction</li>
                    </ul>
                  </div>

                  <div className="absolute -right-1 bottom-10 flex h-24 w-24 rotate-12 items-center justify-center rounded-full bg-paper text-center font-display text-[17px] leading-tight text-deep sm:h-28 sm:w-28 sm:text-[19px]">
                    29
                    <br />
                    boards
                  </div>
                </div>
              </Hero3D>
            </div>
          </div>
        </section>

        <Marquee />

        <Statement />

        <section className="bg-marker">
          <div className="mx-auto max-w-6xl px-4 py-16 lg:py-20">
            <Reveal>
              <h2 className="max-w-2xl font-display text-[30px] leading-tight tracking-[-0.005em] sm:text-[36px]">
                From a stack of photos to a plan, in three steps.
              </h2>
            </Reveal>
            <div className="mt-6">
              <ScrollStory
                steps={STEPS.map((st, i) => {
                  const Illo = ILLOS[i];
                  const Preview = PREVIEWS[i];
                  return {
                    ...st,
                    art: (
                      <div className="w-full max-w-md">
                        <Illo className="mx-auto h-44 w-auto sm:h-56" />
                        <div className="mx-auto max-w-sm [&>*]:!mt-3">
                          <Preview />
                        </div>
                      </div>
                    ),
                  };
                })}
              />
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              <Reveal delay={270} className="md:col-span-3">
                <TiltTile className="surface-emerald relative overflow-hidden rounded-2xl p-5 sm:p-6">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(110,231,183,0.28),transparent_65%)]"
                  />
                  <div className="relative grid gap-5 md:grid-cols-[1.2fr_1fr] md:items-center">
                    <div>
                      <h3 className="font-display text-[26px] leading-tight">
                        Built for Pakistani boards and universities
                      </h3>
                      <p className="mt-2 max-w-lg text-[15.5px] leading-relaxed text-white/75">
                        Matric and Intermediate papers from all 29 boards, O and A Level, and your own
                        university course — practised in English or Roman Urdu.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 md:justify-end">
                      {COVERAGE.map((c) => (
                        <span
                          key={c}
                          className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[13.5px] text-white"
                        >
                          {c}
                        </span>
                      ))}
                      <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[13.5px] text-white">
                        English · Roman Urdu ·{" "}
                        <span lang="ur" dir="rtl" className="font-nastaliq">
                          اردو
                        </span>
                      </span>
                    </div>
                  </div>
                </TiltTile>
              </Reveal>
            </div>
          </div>
        </section>

        <ScrollBand rows={["Scan. Spot. Practise.", "Mark. Repeat. Pass."]} />

        <section className="mx-auto max-w-6xl px-4 py-20 lg:py-28">
          <Reveal>
            <h2 className="display-lg max-w-4xl">
              Why not just ask a <span className="text-outline">chatbot?</span>
            </h2>
            <p className="mt-5 max-w-2xl text-[18px] text-ink-2">
              A chatbot sees one message. Sabaqnama keeps every paper you add, so the picture gets sharper
              each semester.
            </p>
          </Reveal>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2">
            {[
              [
                "It remembers your course",
                "Questions from five or ten papers live in one searchable bank, tagged to your syllabus.",
                "bg-deep text-paper",
                "text-marker",
              ],
              [
                "Numbers you can check",
                "The Radar is plain statistics over your papers: counts, marks and recency. Not a guess.",
                "bg-pen text-deep",
                "text-deep",
              ],
              [
                "It learns from your corrections",
                "Fix a wrong topic and the next paper is tagged using your fix. Its accuracy is shown on your dashboard.",
                "bg-marker text-deep",
                "text-deep",
              ],
              [
                "It tracks you, not just the exam",
                "Practice scores lower a topic's priority as you master it, so Study next keeps changing.",
                "bg-warm text-deep",
                "text-deep",
              ],
            ].map(([t, b, c, n], i) => (
              <Reveal as="li" key={t} delay={i * 80} className={`rounded-3xl p-7 sm:p-9 ${c}`}>
                <div className={`font-display text-[64px] leading-none ${n}`}>0{i + 1}</div>
                <div className="mt-6 font-display text-[30px] leading-tight">{t}</div>
                <div className="mt-3 max-w-md text-[16.5px] leading-relaxed opacity-80">{b}</div>
              </Reveal>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20">
          <Reveal>
            <div className="surface-emerald relative overflow-hidden rounded-3xl px-6 py-12 text-center shadow-lift sm:px-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(110,231,183,0.25),transparent_65%)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(255,90,54,0.22),transparent_65%)]"
              />
              <div className="relative">
                <EchoWordmark id="cta-echo" inverted className="mx-auto h-auto w-72 sm:w-96" />
                <h2 className="mt-4 font-display text-[28px] tracking-[-0.005em] sm:text-[34px]">
                  Next exam season, study what actually comes.
                </h2>
                <p className="mx-auto mt-2 max-w-lg text-white/75">
                  Try it with the built-in sample course first — no papers needed.
                </p>
                <Link
                  href={primary.href}
                  className="mt-6 inline-flex h-12 items-center rounded-lg bg-marker px-6 text-[16px] font-medium text-deep transition-colors hover:bg-[#6ee7b7]"
                >
                  {primary.label}
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="overflow-hidden border-t border-ink/10">
        <div aria-hidden="true" className="footer-giant mx-auto max-w-6xl whitespace-nowrap px-4 pt-10">
          Sabaqnama
        </div>
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-[14px] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Sabaqnama · A semester project, University of Lahore</span>
          <span className="flex gap-4">
            <Link href="/brand" className="hover:text-ink">
              Brand
            </Link>
            <Link href="/privacy" className="hover:text-ink">
              Privacy
            </Link>
            <span>AI can make mistakes — always check against your course material.</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
