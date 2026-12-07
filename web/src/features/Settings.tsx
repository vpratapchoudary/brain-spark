import { Bot, Globe2, SlidersHorizontal, Volume2 } from "lucide-react";
import { BackBar } from "../components/BackBar";
import { format, type Messages } from "../i18n";
import type { Locale, ProviderChoice, ProviderId, Settings as SettingsData } from "../lib/types";

interface Props {
  t: Messages;
  settings: SettingsData;
  providers: ProviderId[] | null;
  onLanguage: (lang: Locale, label: string) => void;
  onProvider: (provider: ProviderChoice) => void;
  onToggleSound: () => void;
  onBack: () => void;
  email: string | null;
  onSignOut: () => void;
}

const LANGUAGES: [Locale, string][] = [["en", "English"], ["fr", "Français"], ["es", "Español"], ["hi", "हिन्दी"], ["kn", "ಕನ್ನಡ"], ["te", "తెలుగు"]];
const PROVIDERS: Record<ProviderId, string> = { gemini: "Google Gemini", claude: "Anthropic Claude" };

export function Settings({ t, settings, providers, onLanguage, onProvider, onToggleSound, onBack, email, onSignOut }: Props) {
  const preferred = settings.preferredProvider;
  const active: ProviderChoice = preferred !== "auto" && providers && !providers.includes(preferred) ? "auto" : preferred;
  const status = providers?.length === 0 ? t.providerNone : active === "auto" ? t.providerAuto : PROVIDERS[active];

  return (
    <section id="view-settings" className="space-y-6 animate-pop-in">
      <BackBar label={t.backLobby} tag="Studio Preferences" onBack={onBack} />
      <div className="bg-card rounded-3xl p-6 sm:p-8 shadow-card border-2 border-emerald-100 space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100/80 text-emerald-900 text-xs font-bold uppercase tracking-wider">
            <SlidersHorizontal className="w-3.5 h-3.5" /><span>Settings</span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-ink">{t.settingsTitle}</h2>
          <p className="text-sm font-medium text-muted">{t.settingsSubtitle}</p>
        </div>

        <div className="p-5 rounded-2xl bg-sky-50/70 border-2 border-sky-200/80 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-skyblock text-white flex items-center justify-center shrink-0"><Globe2 className="w-5 h-5" /></div>
            <div>
              <h3 className="font-bold text-base text-ink">{t.settingsLangTitle}</h3>
              <p className="text-xs font-medium text-muted">{t.settingsLangDesc}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 pt-1">
            {LANGUAGES.map(([code, label]) => (
              <button key={code} type="button" data-lang={code} aria-pressed={settings.lang === code} onClick={() => onLanguage(code, label)}
                className={`tactile-btn py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm border-2 transition-all cursor-pointer ${settings.lang === code ? "bg-skyblock text-white border-skyDeep shadow-sm" : "bg-white text-ink border-slate-200 hover:border-sky-300"}`}>{label}</button>
            ))}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-amber-50/70 border-2 border-amber-200/80 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sun text-white flex items-center justify-center shrink-0"><Bot className="w-5 h-5" /></div>
              <div>
                <h3 id="settings-api-title" className="font-bold text-base text-ink">{t.settingsApiTitle}</h3>
                <p className="text-xs font-medium text-muted">{t.settingsApiDesc}</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-white border border-amber-300 text-amber-900 font-extrabold text-xs">{status}</span>
          </div>
          <div>
            <label htmlFor="provider-select" className="block text-[11px] font-extrabold uppercase tracking-wider text-muted mb-1">{t.settingsProviderLabel}</label>
            <select id="provider-select" value={active} onChange={(e) => onProvider(e.target.value as ProviderChoice)} className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-slate-200 focus:border-sun focus:outline-none text-sm font-bold text-ink cursor-pointer">
              <option value="auto">{t.providerAuto}</option>
              {(Object.keys(PROVIDERS) as ProviderId[]).map((id) => (
                <option key={id} value={id} disabled={providers !== null && !providers.includes(id)}>{PROVIDERS[id]}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-cream border-2 border-slate-200/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emeraldblock text-white flex items-center justify-center shrink-0"><Volume2 className="w-5 h-5" /></div>
            <div>
              <h3 className="font-bold text-base text-ink">{t.settingsSoundTitle}</h3>
              <p className="text-xs font-medium text-muted">{t.settingsSoundDesc}</p>
            </div>
          </div>
          <button id="settings-sound-toggle-btn" type="button" onClick={onToggleSound}
            className={`tactile-btn px-4 py-2 rounded-xl font-bold text-xs sm:text-sm border-b-4 cursor-pointer shrink-0 ${settings.soundEnabled ? "bg-emeraldblock text-white border-emeraldDeep" : "bg-slate-200 text-slate-700 border-slate-300"}`}>
            {settings.soundEnabled ? t.soundOn : t.soundOff}
          </button>
        </div>

        {email && (
          <div className="p-5 rounded-2xl bg-cream border-2 border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold text-ink break-all">{format(t.signedInAs, { email })}</p>
            <button id="signout-btn" type="button" onClick={onSignOut} className="tactile-btn px-4 py-2 rounded-xl bg-slate-200 text-slate-700 border-b-4 border-slate-300 font-bold text-xs sm:text-sm cursor-pointer">{t.signOut}</button>
          </div>
        )}
      </div>
    </section>
  );
}
