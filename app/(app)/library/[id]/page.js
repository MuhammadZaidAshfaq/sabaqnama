import { LibraryPaperView } from "@/components/LibraryPaperView";

export const metadata = { title: "Past paper" };

export default async function LibraryPaperPage({ params }) {
  const { id } = await params;
  return <LibraryPaperView id={id} />;
}
