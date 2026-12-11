import Link from "next/link";
import { LogoMark } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <LogoMark className="h-12 w-12" />
      <h1 className="mt-5 font-display text-[30px]">This page isn’t on the paper</h1>
      <p className="mt-2 text-ink-2">It may have been deleted, or the link is wrong.</p>
      <Link href="/dashboard" className="mt-6 rounded-lg bg-ink px-5 py-2.5 text-sm font-medium text-paper">
        Go to dashboard
      </Link>
    </div>
  );
}
