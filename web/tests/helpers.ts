import { startSession } from "../src/lib/quiz";
import { defaultProfile } from "../src/lib/storage";
import type { Profile, Question } from "../src/lib/types";

export const question = (n = 1): Question => ({
  question: `Question ${n}`,
  options: ["a", "b", "c", "d"],
  correctIndex: 1,
  hint: "hint",
  explanation: "because",
});

export const session = (total = 3, timed = false) =>
  startSession({
    topic: "Space",
    difficulty: "Explorer (Easy)",
    questions: Array.from({ length: total }, (_, i) => question(i + 1)),
    timed,
    usedPhoto: false,
  });

export const profile = (changes: Partial<Profile> = {}): Profile => ({ ...defaultProfile, ...changes });

export function memoryStore(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}
