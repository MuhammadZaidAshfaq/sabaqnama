import { PageHeader } from "@/components/ui";
import { QuestionBank } from "@/components/QuestionBank";

export const metadata = { title: "Question bank" };

export default function QuestionsPage() {
  return (
    <>
      <PageHeader title="Question bank">Every question from every paper you’ve scanned.</PageHeader>
      <QuestionBank />
    </>
  );
}
