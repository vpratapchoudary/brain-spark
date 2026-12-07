import { describe, expect, it } from "vitest";
import { answer, nextQuestion } from "../src/lib/quiz";
import { ageBracket, ageFromBirthDate, clampAge, computeRank, equippedAvatar, finishQuiz } from "../src/lib/scoring";
import { profile, session } from "./helpers";

function playPerfect(total = 3) {
  let s = answer(session(total), 1);
  for (let i = 1; i < total; i++) s = answer(nextQuestion(s), 1);
  return s;
}

describe("computeRank", () => {
  it("levels every 250 XP and caps at 20", () => {
    expect(computeRank(0)).toMatchObject({ level: 1, progressPct: 0, xpRemaining: 250 });
    expect(computeRank(250).level).toBe(2);
    expect(computeRank(100_000)).toEqual({ level: 20, isMax: true, progressPct: 100, xpRemaining: 0 });
  });
});

describe("finishQuiz", () => {
  it("awards XP, stars and badges without mutating the input", () => {
    const before = profile({ xp: 200 });
    const { profile: after, result } = finishQuiz(before, playPerfect());
    expect(result).toMatchObject({ score: 3, accuracy: 100, accuracyStars: 3, xpEarned: 115, levelUp: 2 });
    expect(result.newBadges).toEqual(expect.arrayContaining(["first_quiz", "perfect_score", "streak_3"]));
    expect(after).toMatchObject({ xp: 315, stars: 3, quizzesCompleted: 1, topicsExplored: ["space"] });
    expect(before).toMatchObject({ xp: 200, quizzesCompleted: 0, unlockedBadges: [] });
  });

  it("does not re-award badges or recount a topic", () => {
    const first = finishQuiz(profile(), playPerfect()).profile;
    const { profile: second, result } = finishQuiz(first, playPerfect());
    expect(result.newBadges).toEqual([]);
    expect(second.topicsExplored).toEqual(["space"]);
  });
});

describe("age", () => {
  it("maps ages to brackets at each boundary", () => {
    expect([5, 7, 8, 10, 11, 13, 14, 17, 18, 99].map(ageBracket)).toEqual(
      ["5-7", "5-7", "8-10", "8-10", "11-13", "11-13", "14-17", "14-17", "18+", "18+"],
    );
  });

  it("derives age from a birth date, respecting the birthday", () => {
    const today = new Date(2026, 11, 5);
    expect(ageFromBirthDate("2016-12-05", today)).toBe(10);
    expect(ageFromBirthDate("2016-12-06", today)).toBe(9);
    expect(ageFromBirthDate("2025-01-01", today)).toBeNull();
    expect(ageFromBirthDate("", today)).toBeNull();
  });

  it("clamps typed ages", () => {
    expect([clampAge(1), clampAge(500), clampAge("12"), clampAge("x")]).toEqual([5, 99, 12, 10]);
  });
});

describe("equippedAvatar", () => {
  it("falls back when the avatar is unknown or still locked", () => {
    expect(equippedAvatar(profile({ equippedAvatar: "nope" })).id).toBe("sparkles");
    expect(equippedAvatar(profile({ equippedAvatar: "galactic_crest" })).id).toBe("sparkles");
    expect(equippedAvatar(profile({ xp: 100_000, equippedAvatar: "galactic_crest" })).id).toBe("galactic_crest");
  });
});
