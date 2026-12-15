import { AuthForm } from "@/components/AuthForm";
import { safeNext } from "@/lib/next-path";

export const metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }) {
  const { next } = await searchParams;
  return <AuthForm mode="register" next={safeNext(next)} />;
}
