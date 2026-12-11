import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

// Every page inside (app) is protected: no session → login page.
export default async function AppLayout({ children }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <AppShell user={{ id: user.id, name: user.name, email: user.email }}>{children}</AppShell>;
}
