import { Star, Volume2, VolumeX } from "lucide-react";
import type { Ref } from "react";
import type { Messages } from "../i18n";
import { computeRank, equippedAvatar } from "../lib/scoring";
import type { Profile } from "../lib/types";
import { BrandLogo } from "./BrandLogo";
import { AvatarIcon } from "./icons";

interface Props {
  t: Messages;
  profile: Profile;
  soundEnabled: boolean;
  progress: number | null;
  logoRef: Ref<SVGSVGElement>;
  onHome: () => void;
  onProfile: () => void;
  onLogo: () => void;
  onToggleSound: () => void;
}

export function Header(props: Props) {
  const { t, profile, soundEnabled, progress } = props;
  const avatar = equippedAvatar(profile);
  const SoundIcon = soundEnabled ? Volume2 : VolumeX;

  return (
    <header className="sticky top-0 z-30 bg-cream/90 backdrop-blur-md border-b border-amber-200/70">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button id="brand-logo-btn" type="button" onClick={props.onLogo} title="Inspect & Download Transparent Brain Spark Logo" className="group relative w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-50 via-white to-sky-50 border-2 border-amber-300/90 border-b-4 border-b-amber-400 flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0">
            <BrandLogo svgRef={props.logoRef} className="w-9 h-9 overflow-visible" />
          </button>
          <button id="brand-home-btn" type="button" onClick={props.onHome} className="text-start group focus:outline-none min-w-0 cursor-pointer">
            <span className="font-display font-bold text-lg sm:text-2xl tracking-tight text-ink group-hover:text-sun transition-colors block truncate">Brain Spark</span>
            <span className="hidden sm:block text-[11px] font-semibold uppercase tracking-wider text-muted -mt-1">{t.brandSubtitle}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button id="sound-toggle-btn" type="button" onClick={props.onToggleSound} title="Toggle Sound Effects" className="p-2 sm:p-2.5 rounded-xl bg-white border-2 border-slate-200 hover:border-amber-300 text-ink transition-colors cursor-pointer">
            <SoundIcon className="w-4 h-4 text-skyblock" />
          </button>
          <div className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full bg-amber-100/90 border border-amber-300 text-amber-900 font-bold text-xs sm:text-sm">
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
            <span id="total-stars-count">{profile.stars}</span>
          </div>
          <button id="profile-nav-btn" type="button" onClick={props.onProfile} title="Explorer Profile, Avatars & Badges" className="flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-white hover:bg-amber-50 border-2 border-slate-200 hover:border-amber-300 text-ink font-bold text-xs sm:text-sm transition-all cursor-pointer">
            <span className={`w-7 h-7 rounded-full bg-gradient-to-br ${avatar.gradient} text-white flex items-center justify-center`}>
              <AvatarIcon id={avatar.id} className="w-3.5 h-3.5" />
            </span>
            <span id="header-level-pill" className="font-extrabold text-ink">Lv.{computeRank(profile.xp).level}</span>
          </button>
        </div>
      </div>

      {progress !== null && (
        <div className="bg-amber-100/80 h-2.5 w-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-sun via-amber-400 to-emeraldblock transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
        </div>
      )}
    </header>
  );
}
