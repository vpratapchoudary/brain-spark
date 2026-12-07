import { describe, expect, it } from "vitest";
import { offlineQuestions, shuffle } from "../src/lib/fallback";
import bank from "../src/lib/fallbackBank.json";

describe("offline questions", () => {
  it("returns the requested number of distinct, answerable questions", () => {
    for (const n of [5, 8, 12]) {
      const picked = offlineQuestions(n);
      expect(picked).toHaveLength(n);
      expect(new Set(picked.map((q) => q.question)).size).toBe(n);
      for (const q of picked) expect(q.options[q.correctIndex]).toBeDefined();
    }
  });

  it("shuffles without losing or mutating items", () => {
    const input = [1, 2, 3, 4];
    expect([...shuffle(input, () => 0)].sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4]);
    expect(bank.length).toBeGreaterThanOrEqual(12);
  });
});
