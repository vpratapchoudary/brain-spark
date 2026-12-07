import type { components } from "../api/schema";

export type QuizRequest = components["schemas"]["QuizRequest"];
export type Question = components["schemas"]["Question"];
export type QuizResponse = components["schemas"]["QuizResponse"];
export type Difficulty = QuizRequest["difficulty"];
export type Locale = QuizRequest["locale"];
export type AgeBracket = QuizRequest["age_bracket"];
export type QuestionCount = QuizRequest["count"];
export type ProviderId = NonNullable<QuizRequest["provider"]>;
export type ProviderChoice = ProviderId | "auto";

export const AGE_GROUPS: readonly AgeBracket[] = ["5-7", "8-10", "11-13", "14-17", "18+"];
export const LOCALES: readonly Locale[] = ["en", "fr", "es", "hi", "kn", "te"];

export type View = "lobby" | "setup" | "loading" | "quiz" | "summary" | "profile" | "settings";

export interface Profile {
  nickname: string;
  ageGroup: AgeBracket;
  xp: number;
  stars: number;
  quizzesCompleted: number;
  equippedAvatar: string;
  unlockedBadges: string[];
  topicsExplored: string[];
}

export interface Settings {
  lang: Locale;
  soundEnabled: boolean;
  preferredProvider: ProviderChoice;
}

export interface SavedState extends Settings {
  profile: Profile;
}
