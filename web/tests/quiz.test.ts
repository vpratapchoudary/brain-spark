import { describe, expect, it } from "vitest";
import { answer, nextQuestion, SECONDS_PER_QUESTION, tick } from "../src/lib/quiz";
import { session } from "./helpers";

describe("quiz session", () => {
  it("scores answers and tracks streaks", () => {
    let s = answer(session(), 1);
    s = answer(nextQuestion(s), 1);
    expect(s).toMatchObject({ score: 2, streak: 2, maxStreak: 2 });
    s = answer(nextQuestion(s), 0);
    expect(s).toMatchObject({ score: 2, streak: 0, maxStreak: 2 });
  });

  it("ignores a second answer to the same question", () => {
    const s = answer(session(), 0);
    expect(answer(s, 1)).toBe(s);
  });

  it("does not advance past an unanswered or final question", () => {
    const fresh = session(1);
    expect(nextQuestion(fresh)).toBe(fresh);
    const done = answer(fresh, 1);
    expect(nextQuestion(done)).toBe(done);
  });

  it("counts down only while timed and unanswered, and never below zero", () => {
    let s = session(2, true);
    for (let i = 0; i < SECONDS_PER_QUESTION + 5; i++) s = tick(s);
    expect(s.timeLeft).toBe(0);
    const answered = answer(session(2, true), 1);
    expect(tick(answered)).toBe(answered);
    const untimed = session();
    expect(tick(untimed)).toBe(untimed);
  });

  it("awards a speed star only for a quick correct answer in timed mode", () => {
    expect(answer(session(1, true), 1).speedStars).toBe(1);
    expect(answer(session(1, true), 0).speedStars).toBe(0);
    expect(answer(session(1, false), 1).speedStars).toBe(0);
    expect(answer({ ...session(1, true), timeLeft: 9 }, 1).speedStars).toBe(0);
  });
});
