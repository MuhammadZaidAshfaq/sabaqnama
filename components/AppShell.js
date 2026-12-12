"use client";

import { ToastProvider } from "@/components/Toast";
import { RouteProgress } from "@/components/RouteProgress";
import { CommandPalette } from "@/components/CommandPalette";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import {
  HomeIcon,
  BooksIcon,
  ArchiveIcon,
  StackIcon,
  GearIcon,
  LogoutIcon,
  FileIcon,
  SearchIcon,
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
  // The bar shows what is LEFT (20 of 30 left = 67% full), matching the number beside it.
  const pct = credits.limit > 0 ? Math.min(100, (left / credits.limit) * 100) : 0;
  return (
    <div
      className="group relative flex items-center gap-2"
      title="AI credits reset at midnight (Pakistan time)"
      aria-label={`${left} of ${credits.limit} AI credits left today`}
    >
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-ink/10">
        <div
          className={`bar-grow h-full rounded-full transition-[width] duration-700 ease-out ${left <= 3 ? "bg-pen" : "bg-brand"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="whitespace-nowrap font-mono text-[13px] text-ink-2">
        {left}
        <span className="text-ink-3">/{credits.limit}</span>
      </span>
      <span
        role="tooltip"
        className="glass pointer-events-none absolute right-0 top-8 z-10 hidden whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12.5px] text-ink-2 opacity-0 transition-opacity group-hover:opacity-100 md:block"
      >
        {left} AI credits left · resets at midnight (PKT)
      </span>
    </div>
  );
}

/** Account menu for screens too narrow for the full header (the name and Log out live here). */
function AccountMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initial = (user?.name?.trim()?.[0] ?? "?").toUpperCase();
  return (
    <div ref={ref} className="relative lg:hidden">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((o) => !o)}
        className="grid h-9 w-9 place-items-center rounded-full bg-brand text-sm font-medium text-white transition-colors hover:bg-brand-dark"
      >
        {initial}
      </button>
      {open && (
        <div role="menu" className="glass absolute right-0 top-11 z-40 w-52 rounded-xl p-1.5 shadow-lift">
          <div className="truncate px-3 py-2 text-sm font-medium">{user?.name}</div>
          <Link
            href="/settings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-2 hover:bg-ink/5 hover:text-ink"
          >
            <GearIcon className="h-4 w-4" /> Settings
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={onLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink-2 hover:bg-ink/5 hover:text-ink"
          >
            <LogoutIcon className="h-4 w-4" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

export function AppShell({ user: initialUser, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(initialUser);
  const [credits, setCredits] = useState(null);
  const [searching, setSearching] = useState(false);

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

  // Ctrl+K (or ⌘K) opens Quick Jump from anywhere in the app.
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearching(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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

  const activeIndex = NAV.findIndex((n) => active(n.href));

  return (
    <ShellContext value={{ user, credits, refreshCredits }}>
      <RouteProgress />
      <CommandPalette open={searching} onClose={() => setSearching(false)} />
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/75 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 lg:gap-6">
          <Logo href="/dashboard" />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`inline-flex h-10 items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors ${
                  active(n.href)
                    ? "bg-white/80 text-ink shadow-card"
                    : "text-ink-2 hover:bg-white/50 hover:text-ink"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setSearching(true)}
              aria-label="Search (Ctrl+K)"
              className="press inline-flex h-9 items-center gap-2 rounded-full border border-ink/10 bg-white/60 px-3 text-sm text-ink-3 backdrop-blur-md transition-colors hover:bg-white"
            >
              <SearchIcon className="h-4 w-4" />
              <span className="hidden xl:inline">Search</span>
              <kbd className="hidden rounded border border-line-2 px-1 font-mono text-[11px] xl:inline">
                Ctrl K
              </kbd>
            </button>
            <Credits credits={credits} />
            <span className="hidden whitespace-nowrap text-sm text-ink-2 xl:inline">{user?.name}</span>
            <AccountMenu user={user} onLogout={logout} />
            <button
              onClick={logout}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-sm text-ink-2 hover:bg-ink/5 hover:text-ink lg:inline-flex"
            >
              <LogoutIcon className="h-4 w-4" /> Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:pt-8 lg:pb-16">
        <ToastProvider>
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </ToastProvider>
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-paper/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden print:hidden"
        aria-label="Main"
      >
        <div className="relative grid grid-cols-6">
          {/* One indicator slides under whichever tab is active. */}
          {activeIndex >= 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 w-1/6 transition-transform duration-300 ease-out motion-reduce:transition-none"
              style={{ transform: `translateX(${activeIndex * 100}%)` }}
            >
              <span className="mx-auto block h-[3px] w-9 rounded-b-full bg-pen" />
            </span>
          )}
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`flex flex-col items-center gap-0.5 pb-2 pt-2.5 text-[12px] font-medium transition-colors ${active(n.href) ? "text-brand" : "text-ink-3"}`}
            >
              <n.icon className="h-[22px] w-[22px]" />
              {n.short ?? n.label}
            </Link>
          ))}
        </div>
      </nav>
    </ShellContext>
  );
}
