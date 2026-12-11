import { PracticeView } from "@/components/PracticeView";

export const metadata = { title: "Practice" };

export default async function PracticePage({ params }) {
  const { id } = await params;
  return <PracticeView id={id} />;
}
