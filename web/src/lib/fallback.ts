import bank from "./fallbackBank.json";
import type { Question } from "./types";

export function shuffle<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

/** Used only when the server cannot be reached: random questions, random answer order. */
export function offlineQuestions(count: number, random: () => number = Math.random): Question[] {
  return shuffle(bank, random)
    .slice(0, count)
    .map((item) => {
      const options = shuffle(item.options, random);
      return { ...item, options, correctIndex: options.indexOf(item.options[item.correctIndex] ?? "") };
    });
}
