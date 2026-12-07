import { ArrowRight, Award, LogOut, SlidersHorizontal, Sparkles, Wand2, type LucideIcon } from "lucide-react";
import type { Messages } from "../i18n";
import type { View } from "../lib/types";

interface CardProps {
  id: string;
  className: string;
  badge: string;
  accent: string;
  Icon: LucideIcon;
  title: string;
  description: string;
  cta: string;
  onClick: () => void;
}

function Card({ id, className, badge, accent, Icon, title, description, cta, onClick }: CardProps) {
  return (
    <button type="button" id={id} onClick={onClick} className={`tactile-btn h-full w-full p-4 sm:p-6 wide:p-6 rounded-3xl bg-gradient-to-br border-2 border-b-4 flex flex-col justify-between gap-4 sm:gap-5 cursor-pointer group ${className}`}>
      <div className="space-y-3 sm:space-y-4">
        <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-b-4 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${badge}`}>
          <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-display font-bold text-lg sm:text-xl text-ink leading-snug">{title}</h2>
          <p className="text-xs sm:text-sm font-medium text-muted leading-relaxed">{description}</p>
        </div>
      </div>
      <span className={`mt-auto pt-2 inline-flex items-center gap-1.5 text-xs font-extrabold ${accent}`}>
        <span>{cta}</span>
        <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-1 transition-transform" />
      </span>
    </button>
  );
}

interface Props {
  t: Messages;
  navigate: (view: View) => void;
  /** Absent when no one is signed in (sign-in is turned off). */
  onSignOut?: (() => void) | undefined;
}

export function Lobby({ t, navigate, onSignOut }: Props) {
  return (
    <section id="view-lobby" className="space-y-6 animate-pop-in">
      <div className="bg-card rounded-3xl p-6 sm:p-10 shadow-card border-2 border-amber-100/90 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100/80 text-amber-800 text-xs font-extrabold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-sun" />
          <span>{t.lobbyBadge}</span>
        </div>
        <div className="space-y-2 max-w-2xl mx-auto">
          <h1 className="font-display font-bold text-3xl sm:text-5xl text-ink tracking-tight">{t.lobbyTitle}</h1>
          <p className="text-sm sm:text-base font-medium text-muted">{t.lobbySubtitle}</p>
        </div>
        {/* Portrait: two cards over one centred card. Landscape: one row of three. */}
        <div className="grid grid-cols-2 wide:grid-cols-3 gap-3 sm:gap-4 items-stretch text-start">
          <Card id="lobby-quiz-btn" onClick={() => navigate("setup")} Icon={Wand2} title={t.lobbyQuizTitle} description={t.lobbyQuizDesc} cta={t.lobbyQuizCta}
            className="from-orange-50 to-amber-50/70 hover:from-orange-100/80 hover:to-amber-100/70 border-orange-300" badge="bg-sun border-sunDeep" accent="text-sunDeep" />
          <Card id="lobby-profile-btn" onClick={() => navigate("profile")} Icon={Award} title={t.lobbyProfileTitle} description={t.lobbyProfileDesc} cta={t.lobbyProfileCta}
            className="from-sky-50 to-indigo-50/70 hover:from-sky-100/80 hover:to-indigo-100/70 border-sky-300" badge="bg-skyblock border-skyDeep" accent="text-skyDeep" />
          <Card id="lobby-settings-btn" onClick={() => navigate("settings")} Icon={SlidersHorizontal} title={t.lobbySettingsTitle} description={t.lobbySettingsDesc} cta={t.lobbySettingsCta}
            className="col-span-2 max-w-[calc(50%-0.375rem)] sm:max-w-[calc(50%-0.5rem)] mx-auto wide:col-span-1 wide:max-w-none from-emerald-50 to-teal-50/70 hover:from-emerald-100/80 hover:to-teal-100/70 border-emerald-300" badge="bg-emeraldblock border-emeraldDeep" accent="text-emeraldDeep" />
        </div>
        {onSignOut && (
          <button id="lobby-signout-btn" type="button" onClick={onSignOut} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-rose-50 border-2 border-slate-200 hover:border-rose-300 font-bold text-sm text-muted hover:text-rose-700 transition-colors cursor-pointer">
            <LogOut className="w-4 h-4" />
            <span>{t.signOut}</span>
          </button>
        )}
      </div>
    </section>
  );
}
