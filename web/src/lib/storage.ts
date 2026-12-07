/**
 * Persisted state, with explicit migrations.
 *
 * The profile stays under the original key so existing players keep their progress.
 * Blobs written before this module have no `version` field.
 */
import { BADGES } from "./definitions";
import type { AnswerRecord, QuizSession } from "./quiz";
import { ageBracket } from "./scoring";
import { AGE_GROUPS, LOCALES, type AgeBracket, type Locale, type Profile, type Question, type SavedState } from "./types";

export const STATE_KEY = "brain_spark_state_v3";
export const SESSION_KEY = "brain_spark_session_v1";
export const STATE_VERSION = 5;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Raw = Record<string, unknown>;

export const defaultProfile: Profile = {
  nickname: "",
  ageGroup: "8-10",
  xp: 0,
  stars: 0,
  quizzesCompleted: 0,
  equippedAvatar: "sparkles",
  unlockedBadges: [],
  topicsExplored: [],
};

/** Keyed by the version being migrated *from*. */
const MIGRATIONS: Record<number, (raw: Raw) => Raw> = {
  // The original page kept the user's AI API key here. Drop it.
  3: ({ customApiKey: _k, customProvider: _p, customModel: _m, ...rest }) => rest,
  // An exact age and a birth date became an age group.
  4: (raw) => {
    if (!isObject(raw.profile)) return raw;
    const { age, birthDate: _b, ...profile } = raw.profile;
    return { ...raw, profile: typeof age === "number" ? { ...profile, ageGroup: ageBracket(age) } : profile };
  },
};

const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
const count = (v: unknown): number => (typeof v === "number" && v > 0 ? Math.floor(v) : 0);
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string"))] : [];

export function parseState(raw: unknown): SavedState {
  let data: Raw = isObject(raw) ? raw : {};
  for (let v = typeof data.version === "number" ? data.version : 3; v < STATE_VERSION; v++) {
    data = MIGRATIONS[v]?.(data) ?? data;
  }
  const p = isObject(data.profile) ? data.profile : {};
  const badgeIds = new Set<string>(BADGES.map((b) => b.id));
  return {
    lang: LOCALES.includes(data.lang as Locale) ? (data.lang as Locale) : "en",
    soundEnabled: data.soundEnabled !== false,
    preferredProvider:
      data.preferredProvider === "gemini" || data.preferredProvider === "claude"
        ? data.preferredProvider
        : "auto",
    profile: {
      nickname: text(p.nickname).slice(0, 24),
      ageGroup: AGE_GROUPS.includes(p.ageGroup as AgeBracket) ? (p.ageGroup as AgeBracket) : defaultProfile.ageGroup,
      xp: count(p.xp),
      stars: count(p.stars),
      quizzesCompleted: count(p.quizzesCompleted),
      equippedAvatar: text(p.equippedAvatar, "sparkles"),
      unlockedBadges: strings(p.unlockedBadges).filter((id) => badgeIds.has(id)),
      topicsExplored: strings(p.topicsExplored),
    },
  };
}

function read(store: Store, key: string): unknown {
  try {
    return JSON.parse(store.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function write(store: Store, key: string, value: unknown): void {
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the app still works for this visit.
  }
}

export function saveState(state: SavedState, store: Store = localStorage): void {
  write(store, STATE_KEY, { version: STATE_VERSION, ...state });
}

/** Load and immediately rewrite, so old fields (such as an API key) leave the device. */
export function loadState(store: Store = localStorage): SavedState {
  const raw = read(store, STATE_KEY);
  const state = parseState(raw);
  if (raw !== null) saveState(state, store);
  return state;
}

function isQuestion(v: unknown): v is Question {
  return (
    isObject(v) &&
    typeof v.question === "string" &&
    typeof v.hint === "string" &&
    typeof v.explanation === "string" &&
    Array.isArray(v.options) &&
    v.options.length === 4 &&
    v.options.every((o) => typeof o === "string") &&
    [0, 1, 2, 3].includes(v.correctIndex as number)
  );
}

export function parseSession(raw: unknown): QuizSession | null {
  if (!isObject(raw)) return null;
  const s = raw as unknown as QuizSession;
  const numbers = [s.index, s.score, s.streak, s.maxStreak, s.speedStars, s.timeLeft];
  const valid =
    typeof s.topic === "string" &&
    typeof s.difficulty === "string" &&
    Array.isArray(s.questions) &&
    s.questions.every(isQuestion) &&
    numbers.every((n) => Number.isInteger(n) && n >= 0) &&
    s.index < s.questions.length &&
    Array.isArray(s.history) &&
    s.history.every((h: AnswerRecord) => isObject(h) && isQuestion(h.question)) &&
    (s.history.length === s.index || s.history.length === s.index + 1);
  if (!valid) return null;
  // A refresh must not hand out a fresh timer.
  return { ...s, timed: Boolean(s.timed), usedPhoto: Boolean(s.usedPhoto) };
}

export function loadSession(store: Store = localStorage): QuizSession | null {
  return parseSession(read(store, SESSION_KEY));
}

export function saveSession(session: QuizSession | null, store: Store = localStorage): void {
  if (session) write(store, SESSION_KEY, session);
  else store.removeItem(SESSION_KEY);
}
