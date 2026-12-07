import { AVATARS, type BadgeId } from "./definitions";
import type { QuizSession } from "./quiz";
import type { AgeBracket, Profile } from "./types";

export const XP_PER_LEVEL = 250;
export const MAX_LEVEL = 20;

export function computeRank(xp: number) {
  const level = Math.min(MAX_LEVEL, Math.max(1, Math.floor(xp / XP_PER_LEVEL) + 1));
  const isMax = level >= MAX_LEVEL;
  const start = (level - 1) * XP_PER_LEVEL;
  return {
    level,
    isMax,
    progressPct: isMax ? 100 : Math.min(100, Math.round(((xp - start) / XP_PER_LEVEL) * 100)),
    xpRemaining: isMax ? 0 : Math.max(0, level * XP_PER_LEVEL - xp),
  };
}

export function equippedAvatar(profile: Profile) {
  const { level } = computeRank(profile.xp);
  const found = AVATARS.find((a) => a.id === profile.equippedAvatar);
  return found && level >= found.minLevel ? found : AVATARS[0];
}

export function clampAge(value: unknown): number {
  return Math.min(99, Math.max(5, Math.round(Number(value)) || 10));
}

/** Age in whole years, or null if the date is unusable or outside 5-99. */
export function ageFromBirthDate(birthDate: string, today = new Date()): number | null {
  const [year, month, day] = birthDate.split("-").map(Number);
  if (!year || !month || !day) return null;
  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) age--;
  return age >= 5 && age <= 99 ? age : null;
}

/** Only this coarse group leaves the device; never the birth date or nickname. */
export function ageBracket(age: number): AgeBracket {
  if (age <= 7) return "5-7";
  if (age <= 10) return "8-10";
  if (age <= 13) return "11-13";
  if (age <= 17) return "14-17";
  return "18+";
}

export interface QuizResult {
  topic: string;
  score: number;
  total: number;
  accuracy: number;
  accuracyStars: number;
  xpEarned: number;
  newBadges: BadgeId[];
  levelUp: number | null;
  history: QuizSession["history"];
  questions: QuizSession["questions"];
}

/** Apply a finished quiz to a profile. Pure: returns a new profile. */
export function finishQuiz(profile: Profile, session: QuizSession) {
  const total = session.questions.length;
  const { score, maxStreak, speedStars, topic } = session;
  const accuracy = total > 0 ? Math.round((score / total) * 100) : 0;
  const accuracyStars = accuracy === 100 ? 3 : accuracy >= 70 ? 2 : accuracy >= 40 ? 1 : 0;
  const xpEarned = score * 25 + (accuracy === 100 ? 40 : 0) + speedStars * 10;

  const normalizedTopic = topic.trim().toLowerCase();
  const next: Profile = {
    ...profile,
    xp: profile.xp + xpEarned,
    stars: profile.stars + accuracyStars + speedStars,
    quizzesCompleted: profile.quizzesCompleted + 1,
    topicsExplored:
      normalizedTopic && !profile.topicsExplored.includes(normalizedTopic)
        ? [...profile.topicsExplored, normalizedTopic]
        : profile.topicsExplored,
  };

  const before = computeRank(profile.xp).level;
  const level = computeRank(next.xp).level;
  const hard = session.difficulty === "Mastermind (Hard)";
  const rules: Record<BadgeId, boolean> = {
    first_quiz: next.quizzesCompleted >= 1,
    perfect_score: accuracy === 100 && total >= 3,
    streak_3: maxStreak >= 3,
    streak_5: maxStreak >= 5,
    streak_8: maxStreak >= 8,
    speed_demon: speedStars >= 3,
    speed_legend: speedStars >= 6,
    scholar_5: next.quizzesCompleted >= 5,
    scholar_10: next.quizzesCompleted >= 10,
    scholar_25: next.quizzesCompleted >= 25,
    hard_mode: hard,
    hard_perfect: hard && accuracy === 100,
    marathon_12: total >= 12,
    photo_scanner: session.usedPhoto,
    star_collector_25: next.stars >= 25,
    star_collector_100: next.stars >= 100,
    topic_explorer_3: next.topicsExplored.length >= 3,
    topic_explorer_8: next.topicsExplored.length >= 8,
    level_10: level >= 10,
    level_20: level >= 20,
  };
  const newBadges = (Object.keys(rules) as BadgeId[]).filter(
    (id) => rules[id] && !profile.unlockedBadges.includes(id),
  );
  next.unlockedBadges = [...profile.unlockedBadges, ...newBadges];

  const result: QuizResult = {
    topic,
    score,
    total,
    accuracy,
    accuracyStars,
    xpEarned,
    newBadges,
    levelUp: level > before ? level : null,
    history: session.history,
    questions: session.questions,
  };
  return { profile: next, result };
}
