import Link from "next/link";
import { Tick, Cross } from "@/components/Glyphs";
import { Logo, LogoMark, Wordmark, EchoWordmark } from "@/components/Logo";
import { Reveal } from "@/components/Reveal";
import { ScanIllo, RadarIllo, PracticeIllo, MockIllo, EmptyIllo } from "@/components/Illustrations";

export const metadata = {
  title: "Brand guidelines",
  description: "Logo, colour, type, illustration, voice and motion rules for Sabaqnama.",
};

const SECTIONS = [
  ["framework", "Framework"],
  ["voice", "Voice"],
  ["logo", "Logo"],
  ["type", "Typography"],
  ["color", "Colour"],
  ["illustration", "Illustration"],
  ["motion", "Motion"],
  ["rules", "Rules"],
];

const COLORS = [
  ["Ink", "#0F2E23", "Text and strong lines", "bg-ink text-paper"],
  ["Emerald", "#0D5C46", "Primary actions, the brand", "bg-brand text-paper"],
  ["Deep", "#0A221A", "Anchor surfaces", "bg-deep text-paper"],
  ["Red pen", "#FF5A36", "The one thing to notice", "bg-pen text-deep"],
  ["Marker", "#A7F3D0", "Highlights, success", "bg-marker text-deep"],
  ["Alabaster", "#F6F5F0", "Page background", "bg-paper text-ink border border-line-2"],
  ["Card", "#FEFEFB", "Cards and sheets", "bg-card text-ink border border-line-2"],
  ["Warm", "#FFB49E", "Soft coral, secondary", "bg-warm text-deep"],
];

const PRINCIPLES = [
  ["Honest", "Numbers come from the student's own papers. We never show a score we did not measure."],
  ["Studious", "Calm paper, ink and one red pen. The interface should feel like a good exercise book."],
  ["Local", "Built for Pakistani boards and universities, in English, Roman Urdu and اردو."],
  ["Quick", "A student with a phone and ten minutes should leave with a plan."],
];

const SAY = [
  ["Say", "Your exam keeps asking about A* search. Practise it next."],
  ["Not", "Leverage AI-powered insights to optimise your study journey."],
  ["Say", "Check this topic. The AI was not sure."],
  ["Not", "Oops! Something went wrong."],
];

const DOS = [
  ["Give the mark clear space", "Leave at least the height of the folio on every side."],
  ["Use emerald on light, paper on dark", "The wordmark is always one solid colour."],
  ["Keep the beacon coral", "It is the single red-pen moment in the mark."],
];
const DONTS = [
  ["Do not stretch or rotate", "Scale uniformly. The mark never tilts."],
  ["Do not recolour the beacon", "Coral only. No gradients, no outlines."],
  ["Do not add effects", "No shadows, glows or 3D on the static logo."],
];

function SectionTitle({ n, id, children, kicker }) {
  return (
    <div id={id} className="scroll-mt-24">
      <p className="font-mono text-[14px] font-medium text-pen-dark">{n}</p>
      <h2 className="display-lg mt-2 text-ink">{children}</h2>
      {kicker && <p className="mt-4 max-w-2xl text-[18px] leading-relaxed text-ink-2">{kicker}</p>}
    </div>
  );
}

export default function BrandPage() {
  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo />
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-lg px-3 text-sm font-medium text-ink-2 hover:text-ink"
          >
            Back to the app
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-12 sm:pt-20">
          <p className="rise text-[14px] font-medium uppercase tracking-[0.18em] text-brand">
            Brand guidelines · v1.0
          </p>
          <h1 style={{ "--d": "80ms" }} className="rise display-xl mt-4 text-ink">
            How Sabaqnama
            <br />
            <span className="text-outline [--stroke:#0d5c46]">looks and sounds.</span>
          </h1>
          <p
            style={{ "--d": "160ms" }}
            className="rise mt-8 max-w-2xl text-[18px] leading-relaxed text-ink-2"
          >
            One page that keeps the logo, colour, type, illustration and voice consistent, so every screen
            feels like the same exercise book.
          </p>
          <nav
            aria-label="Guideline sections"
            style={{ "--d": "240ms" }}
            className="rise mt-10 flex flex-wrap gap-2"
          >
            {SECTIONS.map(([id, label], i) => (
              <a
                key={id}
                href={`#${id}`}
                className="glass inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14.5px] font-medium transition-colors hover:bg-white"
              >
                <span className="font-mono text-[12px] text-pen-dark">{String(i + 1).padStart(2, "0")}</span>
                {label}
              </a>
            ))}
          </nav>
        </section>

        <section className="marker-band border-y border-ink/10 bg-marker py-6 text-center text-deep">
          <p className="font-display text-[26px] italic sm:text-[34px]">
            “The details are the design.” We keep them few, and keep them right.
          </p>
        </section>

        {/* 01 Framework */}
        <section className="mx-auto max-w-6xl space-y-10 px-4 py-20">
          <SectionTitle n="01" id="framework" kicker="Four ideas sit under every choice we make.">
            Framework
          </SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            {PRINCIPLES.map(([t, b], i) => (
              <Reveal key={t} delay={i * 70}>
                <div className="glass h-full rounded-2xl p-6">
                  <div className="font-mono text-[13px] text-pen-dark">{String(i + 1).padStart(2, "0")}</div>
                  <h3 className="mt-2 font-display text-[30px]">{t}</h3>
                  <p className="mt-2 text-[16px] leading-relaxed text-ink-2">{b}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* 02 Voice */}
        <section className="border-y border-ink/10 bg-white/40">
          <div className="mx-auto max-w-6xl space-y-10 px-4 py-20">
            <SectionTitle
              n="02"
              id="voice"
              kicker="Plain words, a little warmth, never hype. We talk like a clever senior who got the marks."
            >
              Voice and tone
            </SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              {SAY.map(([k, t], i) => (
                <Reveal key={t} delay={i * 60}>
                  <div className={`h-full rounded-2xl p-6 ${k === "Say" ? "bg-moss-soft" : "bg-pen-soft"}`}>
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-[13px] font-medium uppercase ${
                        k === "Say" ? "text-moss" : "text-pen-dark"
                      }`}
                    >
                      {k === "Say" ? <Tick className="h-3.5 w-3.5" /> : <Cross className="h-3.5 w-3.5" />}
                      {k === "Say" ? "We say" : "We don’t say"}
                    </span>
                    <p className="mt-3 font-display text-[26px] leading-tight">{t}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 03 Logo */}
        <section className="mx-auto max-w-6xl space-y-10 px-4 py-20">
          <SectionTitle
            n="03"
            id="logo"
            kicker="An open folio whose spine ribbon bends into an S, with a coral beacon above it: the topic that keeps coming back."
          >
            Logo
          </SectionTitle>
          <div className="grid gap-4 lg:grid-cols-3">
            <Reveal className="lg:col-span-2">
              <div className="flex h-full min-h-72 flex-col items-center justify-center gap-6 rounded-3xl border border-line-2 bg-card p-8">
                <div className="flex items-center gap-4">
                  <LogoMark className="h-24 w-24" />
                  <Wordmark className="h-[66px] w-auto" />
                </div>
                <p className="text-[14px] text-ink-3">Primary lockup · emerald and ink on alabaster</p>
              </div>
            </Reveal>
            <Reveal delay={90}>
              <div className="surface-emerald flex h-full min-h-72 flex-col items-center justify-center gap-5 rounded-3xl p-8">
                <EchoWordmark id="brand-echo" inverted className="h-auto w-56" />
                <p className="text-[14px] text-white/70">Reversed · on deep emerald</p>
              </div>
            </Reveal>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Reveal>
              <ul className="space-y-3 rounded-2xl bg-moss-soft p-6">
                {DOS.map(([t, b]) => (
                  <li key={t}>
                    <div className="flex items-center gap-2 font-medium text-moss">
                      <Tick /> {t}
                    </div>
                    <div className="text-[15px] text-ink-2">{b}</div>
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={80}>
              <ul className="space-y-3 rounded-2xl bg-pen-soft p-6">
                {DONTS.map(([t, b]) => (
                  <li key={t}>
                    <div className="flex items-center gap-2 font-medium text-pen-dark">
                      <Cross /> {t}
                    </div>
                    <div className="text-[15px] text-ink-2">{b}</div>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* 04 Typography */}
        <section className="border-y border-ink/10 bg-white/40">
          <div className="mx-auto max-w-6xl space-y-10 px-4 py-20">
            <SectionTitle
              n="04"
              id="type"
              kicker="A serif with a voice for headings, a hyperlegible sans for reading, a mono for numbers."
            >
              Typography
            </SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              <Reveal>
                <div className="glass h-full rounded-2xl p-6">
                  <p className="font-mono text-[13px] text-ink-3">Display · Instrument Serif</p>
                  <p className="display-lg mt-3">Aa Past papers</p>
                  <p className="mt-3 font-display text-[22px] italic text-ink-2">
                    Italic for the brand voice.
                  </p>
                </div>
              </Reveal>
              <Reveal delay={70}>
                <div className="glass h-full rounded-2xl p-6">
                  <p className="font-mono text-[13px] text-ink-3">Body · Atkinson Hyperlegible Next</p>
                  <p className="mt-3 text-[34px] font-semibold leading-tight">Aa Study what matters</p>
                  <p className="mt-3 text-[17px] leading-relaxed text-ink-2">
                    Built so similar letters stay distinct. Body copy is never below 16 px.
                  </p>
                </div>
              </Reveal>
              <Reveal>
                <div className="glass h-full rounded-2xl p-6">
                  <p className="font-mono text-[13px] text-ink-3">Numbers · IBM Plex Mono</p>
                  <p className="mt-3 font-mono text-[40px] font-medium leading-tight">7 / 10 · 97%</p>
                  <p className="mt-3 text-[16px] text-ink-2">Marks, counts, codes and course IDs.</p>
                </div>
              </Reveal>
              <Reveal delay={70}>
                <div className="glass h-full rounded-2xl p-6">
                  <p className="font-mono text-[13px] text-ink-3">Urdu · Noto Nastaliq Urdu</p>
                  <p lang="ur" dir="rtl" className="font-nastaliq mt-3 text-[44px] leading-[1.9]">
                    سبق نامہ
                  </p>
                  <p className="mt-1 text-[16px] text-ink-2">Used for the name and Urdu content.</p>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 05 Colour */}
        <section className="mx-auto max-w-6xl space-y-10 px-4 py-20">
          <SectionTitle
            n="05"
            id="color"
            kicker="Emerald leads. Alabaster is the page. Coral is used once per screen, like a red pen on one mistake."
          >
            Colour
          </SectionTitle>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {COLORS.map(([name, hex, use, cls], i) => (
              <Reveal key={name} delay={(i % 4) * 60}>
                <div className={`swatch flex aspect-[4/5] flex-col justify-between rounded-2xl p-4 ${cls}`}>
                  <span className="font-display text-[26px] leading-none">{name}</span>
                  <div>
                    <div className="font-mono text-[14px] font-medium">{hex}</div>
                    <div className="mt-1 text-[13.5px] opacity-80">{use}</div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <div className="flex h-14 overflow-hidden rounded-2xl border border-line-2" aria-hidden="true">
              <span className="w-[55%] bg-paper" />
              <span className="w-[25%] bg-brand" />
              <span className="w-[12%] bg-marker" />
              <span className="w-[5%] bg-pen" />
              <span className="w-[3%] bg-ink" />
            </div>
            <p className="mt-2 text-[14px] text-ink-3">
              Proportion on a typical screen: mostly paper, a little pen.
            </p>
          </Reveal>
        </section>

        {/* 06 Illustration */}
        <section className="border-y border-ink/10 bg-white/40">
          <div className="mx-auto max-w-6xl space-y-10 px-4 py-20">
            <SectionTitle
              n="06"
              id="illustration"
              kicker="Flat shapes, thick ink outlines, one idea each. Brand colours only, no gradients, no stock photos."
            >
              Illustration
            </SectionTitle>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                [ScanIllo, "Scan"],
                [RadarIllo, "Radar"],
                [PracticeIllo, "Practise"],
                [MockIllo, "Mock exam"],
              ].map(([Illo, label], i) => (
                <Reveal key={label} delay={i * 70}>
                  <div className="glass rounded-2xl p-4">
                    <Illo className="mx-auto h-36 w-full" />
                    <p className="mt-2 text-center text-[15px] font-medium">{label}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal>
              <div className="flex flex-col items-center gap-2 rounded-2xl bg-card p-6 text-center">
                <EmptyIllo className="w-40" />
                <p className="font-display text-[22px]">Empty states always get a friendly scene.</p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 07 Motion */}
        <section className="mx-auto max-w-6xl space-y-10 px-4 py-20">
          <SectionTitle
            n="07"
            id="motion"
            kicker="Motion explains, it never decorates. Short, eased, transform and opacity only, and off for anyone who asks for reduced motion."
          >
            Motion
          </SectionTitle>
          <div className="grid gap-4 md:grid-cols-3">
            <Reveal>
              <div className="glass h-full rounded-2xl p-6">
                <p className="font-mono text-[13px] text-ink-3">Rise · 0.6 s</p>
                <div className="rise mt-4 rounded-xl bg-moss-soft p-4 font-display text-[22px]">Entrance</div>
                <p className="mt-3 text-[15px] text-ink-2">Content fades up 14 px on arrival.</p>
              </div>
            </Reveal>
            <Reveal delay={80}>
              <div className="glass h-full rounded-2xl p-6">
                <p className="font-mono text-[13px] text-ink-3">Bar grow · 0.8 s</p>
                <div className="mt-4 space-y-2">
                  {[90, 65, 40].map((w, i) => (
                    <span key={w} className="block h-3 overflow-hidden rounded-full bg-ink/10">
                      <span
                        className="bar-grow block h-full rounded-full bg-pen"
                        style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }}
                      />
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-[15px] text-ink-2">Numbers draw themselves from the left.</p>
              </div>
            </Reveal>
            <Reveal delay={160}>
              <div className="glass h-full rounded-2xl p-6">
                <p className="font-mono text-[13px] text-ink-3">Highlighter · 0.8 s</p>
                <p className="mt-4 font-display text-[30px] leading-tight">
                  Study <span className="marked marked-sweep italic">what matters</span>.
                </p>
                <p className="mt-3 text-[15px] text-ink-2">One sweep per screen, on the key phrase.</p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 08 Rules */}
        <section className="surface-emerald relative overflow-hidden py-20">
          <div className="mx-auto max-w-6xl px-4">
            <p className="font-mono text-[14px] font-medium text-marker">08</p>
            <h2 id="rules" className="display-lg mt-2 scroll-mt-24 text-paper">
              Five rules to remember.
            </h2>
            <ol className="mt-10 grid gap-x-10 gap-y-6 md:grid-cols-2">
              {[
                "One coral moment per screen.",
                "Body text 16 px or larger, and always readable on its background.",
                "Every image or illustration is decorative or has alt text.",
                "Touch targets are at least 40 px.",
                "Respect reduced motion. Nothing is only understandable through animation.",
              ].map((r, i) => (
                <li key={r} className="flex gap-4 text-[18px] text-white/85">
                  <span className="font-display text-[34px] leading-none text-marker">{i + 1}</span>
                  <span className="pt-1">{r}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-[14px] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <span>Sabaqnama brand guidelines · A semester project, University of Lahore</span>
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
        </div>
      </footer>
    </div>
  );
}
