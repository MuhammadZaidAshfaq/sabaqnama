import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { Logo, EchoWordmark } from "@/components/Logo";
import PaperVisual from "@/components/PaperVisual";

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

export default async function Landing() {
  const user = await getSessionUser();
  const primary = user
    ? { href: "/dashboard", label: "Open your dashboard" }
    : { href: "/register", label: "Start free" };

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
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
            className="ml-1 inline-flex h-10 items-center rounded-lg bg-ink px-4 font-medium text-paper hover:bg-[#1c4d3a]"
          >
            {user ? "Dashboard" : "Start free"}
          </Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-8 sm:pt-14 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line-2 bg-card px-3 py-1 text-[13.5px] text-ink-2">
              <span lang="ur" dir="rtl" className="font-nastaliq translate-y-[1px] text-[16px] leading-none text-ink">
                سبق نامہ
              </span>
              <span className="text-ink-3">·</span> “a book of lessons” — the ones your past papers keep
              teaching
            </p>
            <h1 className="font-display text-[46px] leading-[1.02] tracking-[-0.01em] sm:text-[66px]">
              Your past papers already know <em className="marked italic">what’s coming</em>.
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-2">
              Sabaqnama reads the past papers you already have, finds the topics your exams keep repeating,
              and turns them into a study plan — with fresh practice questions and honest marking.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={primary.href}
                className="inline-flex h-12 items-center rounded-lg bg-ink px-6 text-[16px] font-medium text-paper hover:bg-[#1c4d3a]"
              >
                {primary.label}
              </Link>
              {!user && (
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center rounded-lg border border-line-2 bg-card px-6 text-[16px] font-medium hover:bg-paper-2"
                >
                  I have an account
                </Link>
              )}
            </div>
            <p className="mt-4 text-[14px] text-ink-3">
              For students in Pakistan — university, Matric, Intermediate, O and A Level{" "}
              <span className="whitespace-nowrap">· works on your phone</span>
            </p>
          </div>
          <PaperVisual />
        </section>

        <section className="border-y border-line bg-card/60">
          <div className="mx-auto max-w-6xl px-4 py-16 lg:py-20">
            <h2 className="max-w-2xl font-display text-[30px] leading-tight tracking-[-0.005em] sm:text-[36px]">
              From a stack of photos to a plan, in three steps.
            </h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {STEPS.map((s) => (
                <div key={s.k} className="rounded-xl border border-line bg-card p-6 shadow-card">
                  <div className="font-mono text-[14px] font-medium text-pen-dark">{s.k}</div>
                  <h3 className="mt-3 font-display text-xl">{s.title}</h3>
                  <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-2 lg:py-20">
          <div>
            <h2 className="font-display text-[30px] leading-tight tracking-[-0.005em]">
              Why not just ask a chatbot?
            </h2>
            <p className="mt-3 text-ink-2">
              A chatbot sees one message. Sabaqnama keeps every paper you add, so the picture gets sharper
              each semester.
            </p>
          </div>
          <ul className="space-y-4">
            {[
              [
                "It remembers your course",
                "Questions from five or ten papers live in one searchable bank, tagged to your syllabus.",
              ],
              [
                "Numbers you can check",
                "The Radar is plain statistics over your papers — counts, marks and recency — not a guess.",
              ],
              [
                "It learns from your corrections",
                "Fix a wrong topic and the next paper is tagged using your fix. Its accuracy is shown on your dashboard.",
              ],
              [
                "It tracks you, not just the exam",
                "Practice scores lower a topic's priority as you master it, so “Study next” keeps changing.",
              ],
            ].map(([t, b]) => (
              <li key={t} className="flex gap-3">
                <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-moss-soft text-moss">
                  <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor">
                    <path d="M8.3 13.3 4.9 9.9a1 1 0 1 0-1.4 1.4l4.1 4.1a1 1 0 0 0 1.4 0l7.5-7.5a1 1 0 1 0-1.4-1.4z" />
                  </svg>
                </span>
                <div>
                  <div className="font-medium">{t}</div>
                  <div className="text-[15.5px] text-ink-2">{b}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20">
          <div className="ruled relative overflow-hidden rounded-2xl border border-line bg-paper-2 px-6 py-12 text-center sm:px-12">
            <EchoWordmark id="cta-echo" className="mx-auto h-auto w-72 sm:w-96" />
            <h2 className="mt-4 font-display text-[28px] tracking-[-0.005em] sm:text-[34px]">
              Next exam season, study what actually comes.
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-ink-2">
              Try it with the built-in sample course first — no papers needed.
            </p>
            <Link
              href={primary.href}
              className="mt-6 inline-flex h-12 items-center rounded-lg bg-pen-dark px-6 text-[16px] font-medium text-white hover:bg-[#9c2b14]"
            >
              {primary.label}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-[14px] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Sabaqnama · A semester project, University of Lahore</span>
          <span className="flex gap-4">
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
