import {
  Atom, Bone, BookOpen, Brain, Camera, Compass, Crown, Flame, Gauge, Gem, Globe2, GraduationCap,
  HeartPulse, Library, Lightbulb, Mountain, Orbit, Rocket, ShieldCheck, Sparkles, Star, Stars, Sun,
  Timer, Trophy, Waves, Zap, type LucideIcon,
} from "lucide-react";
import type { AvatarId, BadgeId } from "../lib/definitions";

export const BADGE_ICONS: Record<BadgeId, LucideIcon> = {
  first_quiz: Sparkles, perfect_score: Crown, streak_3: Flame, streak_5: Zap, streak_8: Sun,
  speed_demon: Timer, speed_legend: Gauge, scholar_5: BookOpen, scholar_10: GraduationCap,
  scholar_25: Library, hard_mode: Brain, hard_perfect: ShieldCheck, marathon_12: Mountain,
  photo_scanner: Camera, star_collector_25: Star, star_collector_100: Stars,
  topic_explorer_3: Compass, topic_explorer_8: Globe2, level_10: Orbit, level_20: Trophy,
};

/** Icon names used by the quick topics in the locale files. */
export const TOPIC_ICONS: Record<string, LucideIcon> = {
  orbit: Orbit, bone: Bone, waves: Waves, "globe-2": Globe2, "heart-pulse": HeartPulse, lightbulb: Lightbulb,
};

const AVATAR_ICONS: Record<Exclude<AvatarId, "supernova" | "galactic_crest">, LucideIcon> = {
  sparkles: Sparkles, rocket: Rocket, atom: Atom, compass: Compass, brain: Brain, orbit: Orbit,
  zap: Zap, flame: Flame, globe: Globe2, gem: Gem,
};

export function AvatarIcon({ id, className }: { id: AvatarId; className: string }) {
  if (id === "supernova") {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <circle cx="32" cy="32" r="24" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 4" opacity="0.75" />
        <circle cx="32" cy="32" r="16" stroke="#FEF08A" strokeWidth="2" opacity="0.85" />
        <path d="M32 4L35.5 22L52 12L41 27L60 32L41 37L52 52L35.5 42L32 60L28.5 42L12 52L23 37L4 32L23 27L12 12L28.5 22L32 4Z" fill="#FEF08A" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="32" cy="32" r="7.5" fill="#FFFFFF" stroke="#F97316" strokeWidth="2.5" />
      </svg>
    );
  }
  if (id === "galactic_crest") {
    return (
      <svg viewBox="0 0 64 64" className={className} fill="none">
        <ellipse cx="32" cy="34" rx="27" ry="11" transform="rotate(-18 32 34)" stroke="#FDE047" strokeWidth="3" />
        <path d="M12 22L22 30L32 10L42 30L52 22L46 46H18L12 22Z" fill="#FEF08A" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="32" cy="33" r="6" fill="#38BDF8" stroke="#1E293B" strokeWidth="2" />
        <circle cx="32" cy="8" r="3" fill="#FFFFFF" />
        <circle cx="10" cy="20" r="2.5" fill="#FDE047" />
        <circle cx="54" cy="20" r="2.5" fill="#FDE047" />
      </svg>
    );
  }
  const Icon = AVATAR_ICONS[id];
  return <Icon className={className} />;
}
