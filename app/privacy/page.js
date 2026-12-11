import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Privacy" };

const SECTIONS = [
  [
    "What we store",
    "Your name, email and a one-way hash of your password (never the password itself); the courses, syllabus topics, past-paper photos or PDFs, extracted questions, practice questions and answers you create; and a count of AI requests per day to enforce the usage limit.",
  ],
  [
    "Why",
    "Only to run Sabaqnama for you: showing your question bank, computing your Exam Radar, marking your answers and keeping the service within its free limits. We don’t sell data or show ads.",
  ],
  [
    "AI processing",
    "To read a paper, find topics, write a practice question or mark an answer, the relevant text or images are sent to Google’s Gemini API. We send only what that task needs — never your password or email.",
  ],
  [
    "Who can see it",
    "Your courses, papers, answers and results: only you. Every request checks that the record belongs to your account. The one exception is the past-paper library: Matric and Intermediate board papers you add there are shared with every Sabaqnama student, without your name. O and A Level papers you add stay private to you.",
  ],
  [
    "Deleting it",
    "Delete any paper, question or course at any time. Settings → Delete account removes everything, including uploaded files. Board papers you shared in the library stay there for other students, with no link to you.",
  ],
  [
    "Past papers",
    "Only add real papers you’re allowed to share for study. Wrong or fake library papers can be reported, and a paper reported by three students is hidden. Sabaqnama is a study aid; AI output can be wrong, so check it against your course material.",
  ],
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Logo />
      <h1 className="mt-10 font-display text-[34px] tracking-[-0.015em]">Privacy & data</h1>
      <p className="mt-2 text-ink-2">Plain-language summary of how Sabaqnama handles your data.</p>
      <div className="mt-8 space-y-7">
        {SECTIONS.map(([h, b]) => (
          <section key={h}>
            <h2 className="font-display text-xl">{h}</h2>
            <p className="mt-1.5 leading-relaxed text-ink-2">{b}</p>
          </section>
        ))}
      </div>
      <Link
        href="/"
        className="mt-10 inline-block text-sm font-medium underline decoration-pen decoration-2 underline-offset-4"
      >
        Back to home
      </Link>
    </div>
  );
}
