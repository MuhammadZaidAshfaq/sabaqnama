import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getChallengeByCode } from "@/lib/challenge";
import { Logo } from "@/components/Logo";

export const metadata = { title: "You've been challenged", robots: { index: false } };

/**
 * The link friends receive. Signed-in students go straight to the challenge; everyone else sees
 * who challenged them and is sent back here after creating an account or logging in.
 */
export default async function ChallengeInvite({ params }) {
  const { code } = await params;
  const challenge = await getChallengeByCode(code).catch(() => null);
  if (!challenge) notFound();
  if (await getSessionUser()) redirect(`/challenges/${code}`);
  const next = encodeURIComponent(`/challenges/${code}`);
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-5 py-12">
      <Logo />
      <div className="surface-anchor mt-8 rounded-3xl p-8 text-white">
        <p className="text-[14px] text-white/65">{challenge.courseTitle}</p>
        <h1 className="mt-3 font-display text-[44px] leading-[1.02]">
          {challenge.ownerName} challenged you to{" "}
          <span className="italic text-pen">{challenge.questions.length} exam questions</span>
        </h1>
        <p className="mt-4 text-[16px] text-white/75">
          Answer them, get marked point by point by the same AI examiner, and see who scores higher. Free for
          students.
        </p>
        <div className="mt-7 flex flex-wrap gap-2">
          <Link
            href={`/register?next=${next}`}
            className="inline-flex h-11 items-center rounded-lg bg-pen px-5 font-medium text-deep hover:bg-warm"
          >
            Create a free account
          </Link>
          <Link
            href={`/login?next=${next}`}
            className="inline-flex h-11 items-center rounded-lg border border-white/25 px-5 font-medium text-white hover:bg-white/10"
          >
            Log in
          </Link>
        </div>
      </div>
    </main>
  );
}
