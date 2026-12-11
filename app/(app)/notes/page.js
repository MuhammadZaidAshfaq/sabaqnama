import { PageHeader } from "@/components/ui";
import { NotesView } from "@/components/NotesView";

export const metadata = { title: "Notes" };

export default function NotesPage() {
  return (
    <>
      <PageHeader title="Notes">
        Real notes and past papers for your class or subject — straight to the actual site, not a search
        engine.
      </PageHeader>
      <NotesView />
    </>
  );
}
