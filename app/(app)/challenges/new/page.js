import { ChallengeCreate } from "@/components/Challenge";

export const metadata = { title: "Challenge a friend" };

export default async function NewChallengePage({ searchParams }) {
  const { course } = await searchParams;
  return <ChallengeCreate courseId={/^[0-9a-f-]{36}$/i.test(course ?? "") ? course : null} />;
}
