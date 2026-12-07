import type { Difficulty, Question } from "./types";

export const SECONDS_PER_QUESTION = 20;
export const SPEED_BONUS_THRESHOLD = 10;

export interface AnswerRecord {
  question: Question;
  selectedIndex: number; // -1 when time ran out
  isCorrect: boolean;
}

export interface QuizSession {
  topic: string;
  difficulty: Difficulty;
  questions: Question[];
  timed: boolean;
  usedPhoto: boolean;
  index: number;
  score: number;
  streak: number;
  maxStreak: number;
  speedStars: number;
  history: AnswerRecord[];
  timeLeft: number;
}

export function startSession(
  init: Pick<QuizSession, "topic" | "difficulty" | "questions" | "timed" | "usedPhoto">,
): QuizSession {
  return {
    ...init,
    index: 0,
    score: 0,
    streak: 0,
    maxStreak: 0,
    speedStars: 0,
    history: [],
    timeLeft: SECONDS_PER_QUESTION,
  };
}

export const isAnswered = (s: QuizSession): boolean => s.history.length > s.index;

/** Record an answer (-1 for time out). A second answer to the same question is ignored. */
export function answer(s: QuizSession, selectedIndex: number): QuizSession {
  const question = s.questions[s.index];
  if (!question || isAnswered(s)) return s;
  const isCorrect = selectedIndex === question.correctIndex;
  const streak = isCorrect ? s.streak + 1 : 0;
  const speedStar = isCorrect && s.timed && s.timeLeft >= SPEED_BONUS_THRESHOLD;
  return {
    ...s,
    score: s.score + (isCorrect ? 1 : 0),
    streak,
    maxStreak: Math.max(s.maxStreak, streak),
    speedStars: s.speedStars + (speedStar ? 1 : 0),
    history: [...s.history, { question, selectedIndex, isCorrect }],
  };
}

export function nextQuestion(s: QuizSession): QuizSession {
  if (!isAnswered(s) || s.index + 1 >= s.questions.length) return s;
  return { ...s, index: s.index + 1, timeLeft: SECONDS_PER_QUESTION };
}

export function tick(s: QuizSession): QuizSession {
  if (!s.timed || isAnswered(s) || s.timeLeft <= 0) return s;
  return { ...s, timeLeft: s.timeLeft - 1 };
}
