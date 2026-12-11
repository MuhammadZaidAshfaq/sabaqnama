"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApi, api } from "@/lib/client";
import { useShell } from "@/components/AppShell";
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

function Section({ title, description, children }) {
  return (
    <Card className="grid gap-4 p-5 md:grid-cols-[220px_1fr] md:gap-8 md:p-6">
      <div>
        <h2 className="font-display text-[22px] leading-tight">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-ink-3">{description}</p>}
      </div>
      <div>{children}</div>
    </Card>
  );
}

function ProfileForm({ user, onSaved }) {
  const [profile, setProfile] = useState({
    name: user.name,
    university: user.university ?? "",
    program: user.program ?? "",
    feedbackLanguage: user.feedbackLanguage,
  });
  const [profileState, setProfileState] = useState({});

  async function saveProfile(e) {
    e.preventDefault();
    setProfileState({ busy: true });
    try {
      await api("/api/profile", { method: "PATCH", body: profile });
      setProfileState({ ok: "Saved." });
      onSaved();
    } catch (err) {
      setProfileState({ error: err.message });
    }
  }

  return (
    <form onSubmit={saveProfile} className="max-w-md space-y-4">
      <Field label="Full name" htmlFor="s-name">
        <Input
          id="s-name"
          value={profile.name}
          onChange={(e) => setProfile({ ...profile, name: e.target.value })}
          maxLength={60}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="University" htmlFor="s-uni">
          <Input
            id="s-uni"
            value={profile.university}
            onChange={(e) => setProfile({ ...profile, university: e.target.value })}
            maxLength={80}
          />
        </Field>
        <Field label="Program" htmlFor="s-prog">
          <Input
            id="s-prog"
            value={profile.program}
            onChange={(e) => setProfile({ ...profile, program: e.target.value })}
            maxLength={80}
          />
        </Field>
      </div>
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
    router.replace("/login");
    router.refresh();
  }

  const { credits } = data;

  return (
    <>
      <PageHeader
        title="Settings"
        actions={
          <Button variant="secondary" onClick={logout}>
            <LogoutIcon className="h-4 w-4" /> Log out
          </Button>
        }
      >
        {data.user.email}
      </PageHeader>
      <div className="space-y-4">
        <Section title="Profile" description="Your name appears on your dashboard.">
          <ProfileForm user={data.user} onSaved={refreshCredits} />
        </Section>

        <Section title="AI usage" description="A daily limit keeps the service free for everyone.">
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
            <ul className="mt-3 space-y-1 text-[13px] text-ink-2">
              <li>Scan a paper — 2 credits</li>
              <li>Find syllabus topics, re-tag, practice question, marking — 1 credit each</li>
              <li>Failed AI calls don’t count.</li>
            </ul>
          </div>
        </Section>

        <Section title="Password">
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
          title="Delete account"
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
            <p className="text-[12px] text-ink-3">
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
