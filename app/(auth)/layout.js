import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Logo, EchoWordmark } from "@/components/Logo";

export default async function AuthLayout({ children }) {
  if (await getSessionUser()) redirect("/dashboard");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <aside className="ruled relative hidden overflow-hidden border-r border-line bg-paper-2 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Logo />
        <div className="max-w-md">
          <EchoWordmark id="auth-echo" className="mb-10 h-auto w-full max-w-[26rem]" />
          <p className="font-display text-[34px] leading-[1.15] tracking-[-0.02em]">
            Every exam has been <span className="marked">written before</span>.
          </p>
          <p className="mt-4 text-ink-2">
            Snap the past papers your class already shares. Sabaqnama finds the topics that keep coming back
            and tells you what to study next.
          </p>
        </div>
        <div className="space-y-2.5">
          {[
            ["Informed Search and A*", 5, "hot"],
            ["Adversarial Search", 5, "hot"],
            ["Constraint Satisfaction", 4, "warm"],
          ].map(([name, n, heat]) => (
            <div
              key={name}
              className="flex items-center gap-3 rounded-lg border border-line bg-card/80 px-3 py-2 text-sm"
            >
              <span className={`h-2 w-2 rounded-full ${heat === "hot" ? "bg-pen" : "bg-warm"}`} />
              <span className="flex-1">{name}</span>
              <span className="font-mono text-[13px] text-ink-3">{n}/5 papers</span>
            </div>
          ))}
          <p className="pt-1 text-[13px] text-ink-3">Example from the sample course</p>
        </div>
      </aside>
      <div className="flex flex-col px-5 py-8 sm:px-10">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</div>
      </div>
    </div>
  );
}
