"use client";

import { GlassLens } from "@/components/GlassLens";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { useApi, api } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import { useToast } from "@/components/Toast";
import { StudyFields, studyFromUser, studyBody } from "@/components/StudyFields";
import {
  Button,
  Card,
  Field,
  Input,
  Select,
  Alert,
  LoadingBlock,
  ErrorBlock,
  PageHeader,
} from "@/components/ui";
import { LogoutIcon } from "@/components/icons";
import { useT, useLang, saveLang } from "@/components/I18n";
import { applyTheme, getTheme, onThemeChange } from "@/lib/theme";
import { getFeel, setFeel, celebrate } from "@/lib/feel";
import { clearOffline } from "@/lib/offline";

/** A row of pill buttons that behaves as a radio group. */
/** An iOS segmented control: a glass track with a drop of clearer glass under the choice. */
function Choice({ label, value, options, onChange }) {
  const items = useRef({});
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="chip-glass relative inline-flex flex-wrap gap-0.5 rounded-full p-1"
    >
      <GlassLens
        getTarget={() => items.current[value]}
        deps={[value, options.length]}
        className="rounded-full"
      />
      {options.map((o) => (
        <button
          key={o.value}
          ref={(el) => {
            items.current[o.value] = el;
          }}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`relative z-10 rounded-full px-4 py-1.5 text-[14.5px] font-medium transition-colors ${value === o.value ? "text-ink" : "text-ink-3 hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** An iOS switch (see .ios-switch): the knob stretches while pressed and springs across. */
function Toggle({ label, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span aria-hidden="true" className="ios-switch" />
      <span>
        <span className="block text-[15px]">{label}</span>
        {hint && <span className="block text-[13px] text-ink-3">{hint}</span>}
      </span>
    </label>
  );
}

/** Night mode, interface language and feedback effects. All but language stay in this browser. */
function AppearanceSettings() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const theme = useSyncExternalStore(onThemeChange, getTheme, () => "light");
  const feel = useSyncExternalStore(onFeelChange, feelSnapshot, () => FEEL_OFF);
  return (
    <div className="max-w-md space-y-5">
      <div>
        <div className="mb-1.5 text-[14px] font-medium">{t("Night mode")}</div>
        <Choice
          label={t("Night mode")}
          value={theme}
          onChange={applyTheme}
          options={[
            { value: "light", label: "Day" },
            { value: "night", label: "Night" },
            { value: "system", label: "Match my phone" },
          ]}
        />
      </div>
      <div>
        <div className="mb-1.5 text-[14px] font-medium">{t("Interface language")}</div>
        <Choice
          label={t("Interface language")}
          value={lang}
          onChange={(v) => {
            saveLang(v);
            router.refresh();
          }}
          options={[
            { value: "en", label: "English" },
            { value: "ur", label: "اردو" },
          ]}
        />
        <p className="mt-1.5 text-[13px] text-ink-3">
          Urdu covers the main screens. AI feedback has its own language setting above.
        </p>
      </div>
      <div className="space-y-3">
        <div className="text-[14px] font-medium">{t("Sound and vibration")}</div>
        <Toggle
          label="Chime for full marks and finished scans"
          checked={feel.sound}
          onChange={(v) => {
            setFeel({ sound: v });
            notifyFeel();
            if (v) celebrate();
          }}
        />
        <Toggle
          label="Vibrate on phones"
          hint="Only on phones that support it."
          checked={feel.haptics}
          onChange={(v) => {
            setFeel({ haptics: v });
            notifyFeel();
            if (v) celebrate();
          }}
        />
      </div>
    </div>
  );
}

const FEEL_OFF = { sound: false, haptics: false };
let feelCache = null;
const feelListeners = new Set();
function onFeelChange(cb) {
  feelListeners.add(cb);
  return () => feelListeners.delete(cb);
}
function feelSnapshot() {
  feelCache ??= getFeel();
  return feelCache;
}
function notifyFeel() {
  feelCache = getFeel();
  feelListeners.forEach((cb) => cb());
}

function Section({ title, description, children }) {
  return (
    <Card className="grid gap-4 p-5 md:grid-cols-[220px_1fr] md:gap-8 md:p-6">
      <div>
        <h2 className="font-display text-[22px] leading-tight">{title}</h2>
        {description && <p className="mt-1 text-[14px] text-ink-3">{description}</p>}
      </div>
      <div>{children}</div>
    </Card>
  );
}

function ProfileForm({ user, onSaved }) {
  const [profile, setProfile] = useState({ name: user.name, feedbackLanguage: user.feedbackLanguage });
  const [study, setStudy] = useState(() => studyFromUser(user));
  const [profileState, setProfileState] = useState({});
  const toast = useToast();

  async function saveProfile(e) {
    e.preventDefault();
    setProfileState({ busy: true });
    try {
      await api("/api/profile", { method: "PATCH", body: { ...profile, ...studyBody(study) } });
      setProfileState({ ok: "Saved." });
      toast("Saved");
      onSaved();
    } catch (err) {
      setProfileState({ error: err.message });
    }
  }

  return (
    <form onSubmit={saveProfile} className="max-w-xl space-y-4">
      <Field label="Full name" htmlFor="s-name">
        <Input
          id="s-name"
          value={profile.name}
          onChange={(e) => setProfile({ ...profile, name: e.target.value })}
          maxLength={60}
        />
      </Field>
      <StudyFields value={study} onChange={setStudy} idPrefix="s" disabled={profileState.busy} />
      <Field label="Feedback language" htmlFor="s-lang" hint="Used when your practice answers are marked.">
        <Select
          id="s-lang"
          value={profile.feedbackLanguage}
          onChange={(e) => setProfile({ ...profile, feedbackLanguage: e.target.value })}
        >
          <option value="en">English</option>
          <option value="roman-ur">Roman Urdu (e.g. “Aap ne definition sahi likhi”)</option>
        </Select>
      </Field>
      {profileState.error && <Alert>{profileState.error}</Alert>}
      {profileState.ok && <Alert tone="success">{profileState.ok}</Alert>}
      <Button type="submit" loading={profileState.busy}>
        Save profile
      </Button>
    </form>
  );
}

export function SettingsView() {
  const t = useT();
  const router = useRouter();
  const { refreshCredits } = useShell();
  const { data, error, loading, reload } = useApi("/api/auth/me");
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [pwState, setPwState] = useState({});
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  if (loading && !data) return <LoadingBlock />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;

  async function savePassword(e) {
    e.preventDefault();
    setPwState({ busy: true });
    try {
      await api("/api/profile/password", { method: "PATCH", body: pw });
      setPwState({ ok: "Password changed." });
      setPw({ currentPassword: "", newPassword: "" });
    } catch (err) {
      setPwState({ error: err.message });
    }
  }

  async function logout() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    clearOffline();
    router.replace("/login");
    router.refresh();
  }

  const { credits } = data;

  return (
    <>
      <PageHeader
        title={t("Settings")}
        actions={
          <Button variant="secondary" onClick={logout}>
            <LogoutIcon className="h-4 w-4" /> Log out
          </Button>
        }
      >
        {data.user.email}
      </PageHeader>
      <div className="space-y-4">
        <Section
          title={t("Appearance")}
          description="Night mode, language, and little rewards for good answers."
        >
          <AppearanceSettings />
        </Section>

        <Section title={t("Profile")} description="Your name appears on your dashboard.">
          <ProfileForm user={data.user} onSaved={refreshCredits} />
        </Section>

        <Section title={t("AI usage")} description="A daily limit keeps the service free for everyone.">
          <div className="max-w-md">
            <div className="flex items-baseline justify-between text-sm">
              <span>
                {credits.used} of {credits.limit} credits used today
              </span>
              <span className="text-ink-3">resets at midnight PKT</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-2">
              <div
                className="h-full rounded-full bg-ink"
                style={{ width: `${Math.min(100, (credits.used / credits.limit) * 100)}%` }}
              />
            </div>
            <ul className="mt-3 space-y-1 text-[14px] text-ink-2">
              <li>Scan a paper — 2 credits</li>
              <li>
                Find syllabus topics, re-tag, practice question, marking, reading a handwritten answer — 1
                credit each
              </li>
              <li>Taking a friend’s challenge (three answers marked) — 3 credits</li>
              <li>Failed AI calls don’t count.</li>
            </ul>
          </div>
        </Section>

        <Section title={t("Password")}>
          <form onSubmit={savePassword} className="max-w-md space-y-4">
            <Field label="Current password" htmlFor="s-cur">
              <Input
                id="s-cur"
                type="password"
                autoComplete="current-password"
                value={pw.currentPassword}
                onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                maxLength={72}
              />
            </Field>
            <Field label="New password" htmlFor="s-new" hint="At least 8 characters.">
              <Input
                id="s-new"
                type="password"
                autoComplete="new-password"
                value={pw.newPassword}
                onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                maxLength={72}
              />
            </Field>
            {pwState.error && <Alert>{pwState.error}</Alert>}
            {pwState.ok && <Alert tone="success">{pwState.ok}</Alert>}
            <Button type="submit" variant="secondary" loading={pwState.busy}>
              Change password
            </Button>
          </form>
        </Section>

        <Section
          title={t("Delete account")}
          description="Removes your courses, papers, uploaded photos, questions and practice history. This can’t be undone."
        >
          <div className="max-w-md space-y-3">
            <Field label='Type "DELETE" to confirm' htmlFor="s-del">
              <Input
                id="s-del"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                autoComplete="off"
              />
            </Field>
            {deleteError && <Alert>{deleteError}</Alert>}
            <Button
              variant="danger"
              disabled={confirmText !== "DELETE"}
              loading={deleting}
              onClick={async () => {
                setDeleting(true);
                setDeleteError(null);
                try {
                  await api("/api/profile", { method: "DELETE" });
                  clearOffline();
                  router.replace("/");
                  router.refresh();
                } catch (err) {
                  setDeleteError(err.message);
                  setDeleting(false);
                }
              }}
            >
              Delete my account
            </Button>
            <p className="text-[13px] text-ink-3">
              Read how your data is handled on the{" "}
              <Link href="/privacy" className="underline">
                privacy page
              </Link>
              .
            </p>
          </div>
        </Section>
      </div>
    </>
  );
}
