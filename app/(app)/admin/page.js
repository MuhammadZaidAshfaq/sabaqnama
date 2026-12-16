import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { AdminView } from "@/components/AdminView";

export const metadata = { title: "Admin" };

/** Only admin accounts (ADMIN_EMAILS) can open this page; everyone else gets the normal 404. */
export default async function AdminPage() {
  const user = await getSessionUser();
  if (!isAdmin(user)) notFound();
  return <AdminView />;
}
