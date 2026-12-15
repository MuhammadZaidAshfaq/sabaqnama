import { ChallengeView } from "@/components/Challenge";

export const metadata = { title: "Challenge" };

export default async function ChallengePage({ params }) {
  const { code } = await params;
  return <ChallengeView code={code} />;
}
