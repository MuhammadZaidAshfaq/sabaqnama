import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { AppShell } from "@/components/AppShell";
import { I18nProvider } from "@/components/I18n";
import { LANG_COOKIE, isRtl } from "@/lib/i18n";
import { THEME_SCRIPT } from "@/lib/theme";

// Every page inside (app) is protected: no session → login page.
export default async function AppLayout({ children }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const lang = (await cookies()).get(LANG_COOKIE)?.value === "ur" ? "ur" : "en";
  return (
    <>
      {/* Applies night mode before the first paint, so the page never flashes light. */}
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      <I18nProvider lang={lang}>
        <div lang={lang} dir={isRtl(lang) ? "rtl" : "ltr"} className={lang === "ur" ? "lang-ur" : undefined}>
          <AppShell user={{ id: user.id, name: user.name, email: user.email, isAdmin: isAdmin(user) }}>
            {children}
          </AppShell>
        </div>
      </I18nProvider>
    </>
  );
}
