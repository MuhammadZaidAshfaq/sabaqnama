"use client";

import { ToastProvider } from "@/components/Toast";
import { RouteProgress } from "@/components/RouteProgress";
import { CommandPalette } from "@/components/CommandPalette";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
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
  RadarIcon,
} from "@/components/icons";
import { api } from "@/lib/client";
import { useT, useLang } from "@/components/I18n";
import { GlassLens } from "@/components/GlassLens";
import { applyTheme, isNightNow, onThemeChange, syncTheme } from "@/lib/theme";
import { clearOffline } from "@/lib/offline";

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
      <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-ink/10 sm:block lg:hidden xl:block">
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
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((o) => !o)}
        className="grid h-9 w-9 place-items-center rounded-full bg-brand text-sm font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_2px_6px_rgb(14_52_38/0.3)] transition-colors hover:bg-brand-dark"
      >
        {initial}
      </button>
      {open && (
        <div role="menu" className="glass glass-menu absolute right-0 top-11 z-40 w-56 rounded-[22px] p-1.5">
          <div className="truncate px-3 py-2 text-sm font-medium">{user?.name}</div>
          <Link
            href="/settings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-[14px] px-3 py-2 text-sm text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
          >
            <GearIcon className="h-4 w-4" /> Settings
          </Link>
          {user?.isAdmin && (
            <Link
              href="/admin"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[14px] px-3 py-2 text-sm text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
            >
              <RadarIcon className="h-4 w-4" /> Admin
            </Link>
          )}
          <NightMenuItem onDone={() => setOpen(false)} />
          <button
            type="button"
            role="menuitem"
            onClick={onLogout}
            className="flex w-full items-center gap-2 rounded-[14px] px-3 py-2 text-left text-sm text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink"
          >
            <LogoutIcon className="h-4 w-4" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

/** The same switch inside the account menu, for phones where the header has no room for it. */
function NightMenuItem({ onDone }) {
  const night = useSyncExternalStore(onThemeChange, isNightNow, () => false);
  return (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        applyTheme(night ? "light" : "night");
        onDone();
      }}
      className="flex w-full items-center gap-2 rounded-[14px] px-3 py-2 text-left text-sm text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink sm:hidden"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
      </svg>
      {night ? "Day mode" : "Night mode"}
    </button>
  );
}

/** Moon / sun button: switches night study mode on and off. */
function ThemeToggle() {
  const night = useSyncExternalStore(onThemeChange, isNightNow, () => false);
  return (
    <button
      type="button"
      onClick={() => applyTheme(night ? "light" : "night")}
      aria-label={night ? "Switch to day mode" : "Switch to night mode"}
      aria-pressed={night}
      className="press hidden h-9 w-9 place-items-center rounded-full border border-ink/10 bg-white/60 text-ink-2 backdrop-blur-md transition-colors hover:bg-white hover:text-ink sm:grid"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-[18px] w-[18px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {night ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
        )}
      </svg>
    </button>
  );
}

export function AppShell({ user: initialUser, children }) {
  const t = useT();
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

  // Night mode belongs to the app only: re-apply it on entry, remove it when leaving.
  useEffect(() => syncTheme(), []);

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
    clearOffline();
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
  const lang = useLang();
  const topLinks = useRef([]);
  const bottomLinks = useRef([]);

  return (
    <ShellContext value={{ user, credits, refreshCredits }}>
      <RouteProgress />
      <CommandPalette open={searching} onClose={() => setSearching(false)} />
      <header className="app-header sticky top-0 z-30 px-2.5 pt-2.5 sm:px-4 sm:pt-3 print:hidden">
        <div className="glass nav-capsule mx-auto flex h-14 max-w-6xl items-center gap-2 rounded-full pl-4 pr-2 sm:gap-4 lg:gap-3 xl:gap-5">
          <Logo href="/dashboard" />
          <nav className="relative hidden items-center gap-0.5 lg:flex" aria-label="Main">
            <GlassLens
              getTarget={() => topLinks.current[activeIndex]}
              deps={[activeIndex, lang]}
              className="nav-lens rounded-full"
            />
            {NAV.map((n, i) => (
              <Link
                key={n.href}
                href={n.href}
                ref={(el) => {
                  topLinks.current[i] = el;
                }}
                aria-current={active(n.href) ? "page" : undefined}
                className={`relative z-10 inline-flex h-10 items-center whitespace-nowrap rounded-full px-2.5 text-sm font-medium transition-colors xl:px-3.5 ${
                  active(n.href) ? "text-ink" : "text-ink-2 hover:text-ink"
                }`}
              >
                {t(n.label)}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:gap-4 lg:gap-2.5 xl:gap-4">
            <button
              type="button"
              onClick={() => setSearching(true)}
              aria-label="Search"
              className="press inline-flex h-9 items-center gap-2 rounded-full border border-ink/10 bg-white/60 px-3 text-sm text-ink-3 backdrop-blur-md transition-colors hover:bg-white"
            >
              <SearchIcon className="h-4 w-4" />
              <span className="hidden xl:inline">{t("Search")}</span>
            </button>
            <ThemeToggle />
            <Credits credits={credits} />

            <AccountMenu user={user} onLogout={logout} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:pt-8 lg:pb-16">
        <ToastProvider>
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </ToastProvider>
      </main>

      <nav
        className="app-bottomnav fixed inset-x-2.5 bottom-[calc(env(safe-area-inset-bottom)_+_10px)] z-30 lg:hidden print:hidden"
        aria-label="Main"
      >
        <div className="glass nav-capsule relative grid grid-cols-6 rounded-[26px] p-1">
          {/* A drop of glass slides under whichever tab is active. */}
          <GlassLens
            getTarget={() => bottomLinks.current[activeIndex]}
            deps={[activeIndex, lang]}
            className="nav-lens rounded-[22px]"
          />
          {NAV.map((n, i) => (
            <Link
              key={n.href}
              href={n.href}
              ref={(el) => {
                bottomLinks.current[i] = el;
              }}
              aria-current={active(n.href) ? "page" : undefined}
              className={`relative z-10 flex flex-col items-center gap-0.5 rounded-[22px] pb-1.5 pt-2 text-[11.5px] font-medium transition-colors ${active(n.href) ? "text-brand" : "text-ink-3"}`}
            >
              <n.icon className="h-[22px] w-[22px]" />
              {t(n.short ?? n.label)}
            </Link>
          ))}
        </div>
      </nav>
    </ShellContext>
  );
}
