import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { loadWrapped } from "@/lib/wrapped-data";
import { ApiError } from "@/lib/http";
import { WrappedView } from "@/components/WrappedView";

export const metadata = { title: "Exam Wrapped" };

export default async function WrappedPage({ params }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await loadWrapped(user.id, id).catch((err) => {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  });
  if (!data) notFound();
  return <WrappedView {...data} firstName={user.name.split(" ")[0]} />;
}
