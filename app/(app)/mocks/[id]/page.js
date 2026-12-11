import { MockView } from "@/components/MockView";

export const metadata = { title: "Mock exam" };

export default async function MockPage({ params }) {
  const { id } = await params;
  return <MockView id={id} />;
}
