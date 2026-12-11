"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import {
  HomeIcon,
  BooksIcon,
  ArchiveIcon,
  StackIcon,
  GearIcon,
  LogoutIcon,
  FileIcon,
} from "@/components/icons";
import { api } from "@/lib/client";

const ShellContext = createContext({ user: null, credits: null, refreshCredits: () => {} });
export const useShell = () => useContext(ShellContext);

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: HomeIcon },
  { href: "/courses", label: "Courses", icon: BooksIcon },
  { href: "/library", label: "Past papers", short: "Papers", icon: ArchiveIcon },
  { href: "/questions", label: "Question bank", short: "Questions", icon: StackIcon },
  { href: "/notes", label: "Notes", icon: FileIcon },
  { href: "/settings", label: "Settings", icon: GearIcon },
];

function Credits({ credits }) {
  if (!credits) return null;
  const left = Math.max(0, credits.limit - credits.used);
  const pct = Math.min(100, (credits.used / credits.limit) * 100);
  return (
    <div className="flex items-center gap-2" title="AI credits reset at midnight (Pakistan time)">
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-paper-2">
        <div
          className={`h-full rounded-full ${left <= 3 ? "bg-pen" : "bg-ink"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="font-mono text-[13px] text-ink-2">
        {left}
        <span className="text-ink-3">/{credits.limit}</span>
      </span>
    </div>
  );
}

export function AppShell({ user: initialUser, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(initialUser);
  const [credits, setCredits] = useState(null);

  const refreshCredits = useCallback(async () => {
    try {
      const data = await api("/api/auth/me");
      setCredits(data.credits);
      setUser(data.user);
    } catch {
      /* the next page load will retry */
    }
  }, []);

  useEffect(() => {
    let alive = true;
    api("/api/auth/me")
      .then((data) => {
        if (!alive) return;
        setCredits(data.credits);
        setUser(data.user);
      })
      .catch(() => {});
    const onLoggedOut = () => router.replace("/login");
    window.addEventListener("sabaqnama:logged-out", onLoggedOut);
    return () => {
      alive = false;
      window.removeEventListener("sabaqnama:logged-out", onLoggedOut);
    };
  }, [router]);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  const active = (href) =>
    pathname === href ||
    pathname.startsWith(`${href}/`) ||
    (href === "/courses" && pathname.startsWith("/papers")) ||
    (href === "/courses" && pathname.startsWith("/practice")) ||
    (href === "/courses" && pathname.startsWith("/mocks"));

  return (
    <ShellContext value={{ user, credits, refreshCredits }}>
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md print:hidden">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
          <Logo href="/dashboard" />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`inline-flex h-10 items-center rounded-lg px-3 text-sm font-medium transition-colors ${
                  active(n.href) ? "bg-card text-ink shadow-card" : "text-ink-2 hover:text-ink"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <Credits credits={credits} />
            <span className="hidden text-sm text-ink-2 lg:inline">{user?.name}</span>
            <button
              onClick={logout}
              className="hidden items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-ink-2 hover:bg-paper-2 hover:text-ink md:inline-flex"
            >
              <LogoutIcon className="h-4 w-4" /> Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:pt-8 md:pb-16">{children}</main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden print:hidden"
        aria-label="Main"
      >
        <div className="grid grid-cols-6">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`flex flex-col items-center gap-0.5 py-2 text-[12px] font-medium ${active(n.href) ? "text-ink" : "text-ink-3"}`}
            >
              <n.icon className="h-[22px] w-[22px]" />
              {n.short ?? n.label}
              <span
                className={`mt-0.5 h-0.5 w-5 rounded-full ${active(n.href) ? "bg-pen" : "bg-transparent"}`}
              />
            </Link>
          ))}
        </div>
      </nav>
    </ShellContext>
  );
}
