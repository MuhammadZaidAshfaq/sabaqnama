import { AuthForm } from "@/components/AuthForm";
import { safeNext } from "@/lib/next-path";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }) {
  const { next } = await searchParams;
  return <AuthForm mode="login" next={safeNext(next)} />;
}
