import { getSessionUser } from "@/lib/auth";
import { getDashboardStats } from "@/lib/stats";
import { Dashboard } from "@/components/Dashboard";

export const metadata = { title: "Dashboard" };

// Rendered on the server with the data already in the HTML, so it appears instantly.
export default async function DashboardPage() {
  const user = await getSessionUser(); // the (app) layout has already redirected if this is null
  return <Dashboard initialData={await getDashboardStats(user)} />;
}
