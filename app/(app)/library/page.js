import { PageHeader } from "@/components/ui";
import { LibraryView } from "@/components/LibraryView";

export const metadata = { title: "Past papers" };

export default async function LibraryPage({ searchParams }) {
  const sp = await searchParams;
  const pick = (k) => (typeof sp[k] === "string" ? sp[k] : null);
  return (
    <>
      <PageHeader title="Past papers">
        Matric, Intermediate, O and A Level papers from the last 10 years, for every board in Pakistan.
      </PageHeader>
      <LibraryView
        initial={{
          level: pick("level"),
          class: pick("class"),
          group: pick("group"),
          board: pick("board"),
          subject: pick("subject"),
        }}
      />
    </>
  );
}
