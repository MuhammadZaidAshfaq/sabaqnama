"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, Input, Alert } from "@/components/ui";
import { api } from "@/lib/client";

export function AuthForm({ mode }) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [values, setValues] = useState({ name: "", email: "", password: "", university: "", program: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const body = isRegister ? values : { email: values.email, password: values.password };
      await api(`/api/auth/${isRegister ? "register" : "login"}`, { method: "POST", body });
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-[30px] tracking-[-0.015em]">
        {isRegister ? "Create your account" : "Welcome back"}
      </h1>
      <p className="mt-1.5 text-ink-2">
        {isRegister ? "Free for students. Takes under a minute." : "Log in to see your Exam Radar."}
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        {isRegister && (
          <Field label="Full name" htmlFor="name">
            <Input
              id="name"
              autoComplete="name"
              value={values.name}
              onChange={set("name")}
              required
              minLength={2}
              maxLength={60}
            />
          </Field>
        )}
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={values.email}
            onChange={set("email")}
            required
          />
        </Field>
        <Field label="Password" htmlFor="password" hint={isRegister ? "At least 8 characters." : undefined}>
          <Input
            id="password"
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            value={values.password}
            onChange={set("password")}
            required
            minLength={isRegister ? 8 : 1}
            maxLength={72}
          />
        </Field>
        {isRegister && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="University" htmlFor="university" hint="Optional">
              <Input
                id="university"
                value={values.university}
                onChange={set("university")}
                maxLength={80}
                placeholder="UoL"
              />
            </Field>
            <Field label="Program" htmlFor="program" hint="Optional">
              <Input
                id="program"
                value={values.program}
                onChange={set("program")}
                maxLength={80}
                placeholder="BS AI"
              />
            </Field>
          </div>
        )}
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          {isRegister ? "Create account" : "Log in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-2">
        {isRegister ? "Already have an account? " : "New to Sabaqnama? "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-medium text-ink underline decoration-pen decoration-2 underline-offset-4"
        >
          {isRegister ? "Log in" : "Create an account"}
        </Link>
      </p>
      {isRegister && (
        <p className="mt-4 text-center text-[12px] text-ink-3">
          By signing up you agree to how we handle your data — see our{" "}
          <Link href="/privacy" className="underline">
            privacy page
          </Link>
          .
        </p>
      )}
    </div>
  );
}
