import { CourseView } from "@/components/CourseView";

export const metadata = { title: "Course" };

export default async function CoursePage({ params, searchParams }) {
  const { id } = await params;
  const { tab, topic } = await searchParams;
  return <CourseView id={id} initialTab={tab} initialTopic={topic} />;
}
