import { PaperView } from "@/components/PaperView";

export const metadata = { title: "Review paper" };

export default async function PaperPage({ params }) {
  const { id } = await params;
  return <PaperView id={id} />;
}
