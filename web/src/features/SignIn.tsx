import { LogIn } from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import type { Messages } from "../i18n";

export function SignIn({ t, problem }: { t: Messages; problem: string | null }) {
  const error = problem === "denied" ? t.signInDenied : problem === "failed" ? t.signInFailed : null;
  return (
    <main className="max-w-md mx-auto px-4 py-10">
      <section id="view-signin" className="bg-card rounded-3xl p-8 shadow-card border-2 border-amber-100 text-center space-y-5 animate-pop-in">
        <BrandLogo className="w-24 h-24 mx-auto overflow-visible" />
        <div className="space-y-2">
          <h1 className="font-display font-bold text-3xl text-ink">{t.signInTitle}</h1>
          <p className="text-sm font-medium text-muted">{t.signInSubtitle}</p>
        </div>
        {error && (
          <p id="signin-error" role="alert" className="px-4 py-3 rounded-2xl bg-rose-50 border-2 border-rose-200 text-rose-900 text-sm font-semibold">{error}</p>
        )}
        <a id="signin-btn" href="/api/auth/login" className="tactile-btn w-full py-3.5 px-5 rounded-2xl bg-sun hover:bg-sunDeep text-white font-display font-bold text-base border-b-4 border-amber-700 flex items-center justify-center gap-2">
          <LogIn className="w-5 h-5" />
          <span>{t.signInButton}</span>
        </a>
      </section>
    </main>
  );
}
