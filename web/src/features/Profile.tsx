import { Cake, Lock, Medal, SmilePlus, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { BackBar } from "../components/BackBar";
import { AvatarIcon, BADGE_ICONS } from "../components/icons";
import { format, type Messages } from "../i18n";
import { AVATARS, BADGES } from "../lib/definitions";
import { ageFromBirthDate, clampAge, computeRank, equippedAvatar } from "../lib/scoring";
import type { Profile as ProfileData } from "../lib/types";

interface Props {
  t: Messages;
  profile: ProfileData;
  onChange: (changes: Partial<ProfileData>) => void;
  onBack: () => void;
}

const CARD = "bg-card rounded-3xl p-6 sm:p-8 shadow-card border-2";
const FIELD = "px-4 py-2.5 rounded-xl bg-cream border-2 border-slate-200 focus:border-sun focus:bg-white focus:outline-none text-sm font-bold text-ink";
const STEP = "w-10 h-10 rounded-xl bg-cream hover:bg-amber-100 border-2 border-slate-200 font-extrabold text-ink cursor-pointer";

export function Profile({ t, profile, onChange, onBack }: Props) {
  const [nickname, setNickname] = useState(profile.nickname);
  const [saved, setSaved] = useState(false);
  const rank = computeRank(profile.xp);
  const current = equippedAvatar(profile);

  useEffect(() => {
    if (!saved) return;
    const id = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(id);
  }, [saved]);

  const stats = [
    { id: "profile-total-xp", label: "Total XP", value: profile.xp, box: "bg-amber-50 border-amber-200", head: "text-amber-700", text: "text-amber-950" },
    { id: "profile-quizzes-count", label: "Quizzes", value: profile.quizzesCompleted, box: "bg-sky-50 border-sky-200", head: "text-sky-700", text: "text-sky-950" },
    { id: "profile-badges-count", label: "Badges", value: `${profile.unlockedBadges.length}/${BADGES.length}`, box: "bg-emerald-50 border-emerald-200", head: "text-emerald-700", text: "text-emerald-950" },
  ];

  return (
    <section id="view-profile" className="space-y-6 animate-pop-in">
      <BackBar label={t.backLobby} tag="Explorer Passport" onBack={onBack} />

      <div className={`${CARD} border-amber-100 space-y-6`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br ${current.gradient} text-white flex items-center justify-center shadow-float shrink-0`}>
              <AvatarIcon id={current.id} className="w-10 h-10" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
                <Zap className="w-3.5 h-3.5 text-sun" />
                <span>{format(t.levelLabel, { lvl: rank.level })}</span>
              </div>
              <h2 id="profile-rank-title" className="font-display font-bold text-2xl sm:text-3xl text-ink mt-1">{t.ranks[rank.level - 1]}</h2>
              <p id="profile-explorer-name" className="text-xs sm:text-sm font-semibold text-muted">{profile.nickname || "Explorer Guest"}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
            {stats.map((s) => (
              <div key={s.id} className={`px-3 py-2.5 rounded-2xl border ${s.box}`}>
                <span className={`block text-[11px] font-bold uppercase ${s.head}`}>{s.label}</span>
                <span id={s.id} className={`font-display font-bold text-xl ${s.text}`}>{s.value}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-ink">{profile.xp} XP</span>
            <span className="text-muted">{rank.isMax ? t.maxLevelReached : format(t.xpToNext, { xp: rank.xpRemaining, next: rank.level + 1 })}</span>
          </div>
          <div className="w-full h-3.5 rounded-full bg-slate-100 border border-slate-200 overflow-hidden p-0.5">
            <div className="h-full rounded-full bg-gradient-to-r from-sun via-amber-400 to-emeraldblock transition-all duration-500" style={{ width: `${rank.progressPct}%` }} />
          </div>
        </div>
      </div>

      <div className={`${CARD} border-slate-100 space-y-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-xl text-ink flex items-center gap-2">
              <Cake className="w-5 h-5 text-sun" /><span>Explorer Identity & Age Calibration</span>
            </h3>
            <p className="text-xs sm:text-sm font-medium text-muted">Set your explorer nickname and birth date or age so Brain Spark tailors every quiz just for you.</p>
          </div>
          <span id="profile-age-pill" className="px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 font-extrabold text-xs">{t.ageBadgePrefix} {profile.age}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); onChange({ nickname: nickname.trim() }); setSaved(true); }}>
            <label htmlFor="nickname-input" className="block text-xs font-extrabold uppercase tracking-wider text-muted">Explorer Nickname</label>
            <div className="flex gap-2">
              <input id="nickname-input" type="text" maxLength={24} value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="e.g., Captain Nova" className={`flex-1 ${FIELD}`} />
              <button id="save-nickname-btn" type="submit" className="tactile-btn px-4 py-2.5 rounded-xl bg-sun hover:bg-sunDeep text-white font-bold text-xs cursor-pointer">Save</button>
            </div>
            {saved && <p className="text-xs font-bold text-emeraldDeep">Nickname saved!</p>}
          </form>
          <div className="space-y-2">
            <label htmlFor="profile-dob-input" className="block text-xs font-extrabold uppercase tracking-wider text-muted">Birth Date (Auto-Calculates Age)</label>
            <div className="flex items-center gap-2">
              <input id="profile-dob-input" type="date" value={profile.birthDate} className={`flex-1 ${FIELD}`}
                onChange={(e) => {
                  const age = ageFromBirthDate(e.target.value);
                  onChange({ birthDate: e.target.value, ...(age === null ? {} : { age }) });
                }} />
              <button type="button" aria-label="Younger" onClick={() => onChange({ age: clampAge(profile.age - 1) })} className={STEP}>-</button>
              <button type="button" aria-label="Older" onClick={() => onChange({ age: clampAge(profile.age + 1) })} className={STEP}>+</button>
            </div>
          </div>
        </div>
      </div>

      <div className={`${CARD} border-slate-100 space-y-4`}>
        <div>
          <h3 className="font-display font-bold text-xl text-ink flex items-center gap-2"><SmilePlus className="w-5 h-5 text-sun" /><span>{t.avatarLockerTitle}</span></h3>
          <p className="text-xs sm:text-sm font-medium text-muted">{t.avatarLockerSub}</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {AVATARS.map((avatar) => {
            const unlocked = rank.level >= avatar.minLevel;
            const equipped = current.id === avatar.id;
            return (
              <button key={avatar.id} type="button" data-avatar-id={avatar.id} disabled={!unlocked} aria-pressed={equipped} onClick={() => onChange({ equippedAvatar: avatar.id })}
                className={`p-4 rounded-2xl border-2 text-center flex flex-col items-center gap-2 transition-all ${equipped ? "bg-amber-50 border-sun shadow-sm cursor-pointer" : unlocked ? "bg-cream hover:bg-amber-50/70 border-slate-200 hover:border-amber-300 cursor-pointer" : "bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed"}`}>
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${unlocked ? avatar.gradient : "from-slate-300 to-slate-400"} text-white flex items-center justify-center`}>
                  {unlocked ? <AvatarIcon id={avatar.id} className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
                </div>
                <span className="font-bold text-xs text-ink">{t.avatars[avatar.id]}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${equipped ? "bg-sun text-white" : unlocked ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>
                  {equipped ? t.unlockedLabel : unlocked ? t.equipLabel : format(t.lockedLevelLabel, { lvl: avatar.minLevel })}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={`${CARD} border-slate-100 space-y-4`}>
        <div>
          <h3 className="font-display font-bold text-xl text-ink flex items-center gap-2"><Medal className="w-5 h-5 text-amber-500" /><span>{t.trophyCaseTitle}</span></h3>
          <p className="text-xs sm:text-sm font-medium text-muted">{t.trophyCaseSub}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {BADGES.map((badge) => {
            const unlocked = profile.unlockedBadges.includes(badge.id);
            const Icon = unlocked ? BADGE_ICONS[badge.id] : Lock;
            return (
              <div key={badge.id} className={`p-4 rounded-2xl border-2 flex items-center gap-3.5 transition-all ${unlocked ? "bg-amber-50/60 border-amber-300" : "bg-slate-50/80 border-slate-200 opacity-65"}`}>
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${unlocked ? badge.color : "from-slate-300 to-slate-400"} text-white flex items-center justify-center shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-ink truncate">{t.badges[badge.id].name}</h4>
                  <p className="text-xs font-medium text-muted leading-snug">{t.badges[badge.id].desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
