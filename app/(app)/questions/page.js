import { PageHeader } from "@/components/ui";
import { QuestionBank } from "@/components/QuestionBank";

export const metadata = { title: "Question bank" };

export default function QuestionsPage() {
  return (
    <>
      <PageHeader title="Question bank">
        Every question you have: from the papers you scanned and from your AI practice, in every course.
      </PageHeader>
      <QuestionBank />
    </>
  );
}
