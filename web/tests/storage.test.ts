import { describe, expect, it } from "vitest";
import { answer } from "../src/lib/quiz";
import { loadSession, loadState, parseState, saveSession, SESSION_KEY, STATE_KEY, STATE_VERSION } from "../src/lib/storage";
import { memoryStore, session } from "./helpers";

describe("profile storage", () => {
  const original = JSON.stringify({
    lang: "fr",
    soundEnabled: false,
    customApiKey: "SECRET",
    customProvider: "gemini",
    customModel: "x",
    profile: { nickname: "Nova", age: 9, xp: 600, stars: 7, unlockedBadges: ["first_quiz", "bogus"] },
  });

  it("migrates the original page's blob, keeping progress and purging the API key", () => {
    const store = memoryStore({ [STATE_KEY]: original });
    const state = loadState(store);
    expect(state).toMatchObject({ lang: "fr", soundEnabled: false, preferredProvider: "auto" });
    expect(state.profile).toMatchObject({ nickname: "Nova", xp: 600, stars: 7, unlockedBadges: ["first_quiz"] });
    const written = store.data.get(STATE_KEY)!;
    expect(written).not.toContain("SECRET");
    expect(written).not.toContain("custom");
    expect(JSON.parse(written).version).toBe(STATE_VERSION);
    expect(loadState(store)).toEqual(state);
  });

  it("survives missing or corrupt data", () => {
    expect(loadState(memoryStore()).profile.xp).toBe(0);
    expect(loadState(memoryStore({ [STATE_KEY]: "{oops" })).lang).toBe("en");
    expect(parseState({ lang: "xx", profile: { xp: -5, age: "?" } }).profile).toMatchObject({ xp: 0, age: 10 });
  });
});

describe("session storage", () => {
  it("round-trips an in-progress quiz, keeping the remaining time", () => {
    const store = memoryStore();
    const inProgress = { ...answer(session(3, true), 1), timeLeft: 7 };
    saveSession(inProgress, store);
    expect(loadSession(store)).toEqual(inProgress);
    saveSession(null, store);
    expect(loadSession(store)).toBeNull();
  });

  it.each([
    ["not JSON", "{oops"],
    ["no questions", JSON.stringify({ ...session(), questions: [] })],
    ["index out of range", JSON.stringify({ ...session(), index: 3 })],
    ["history out of step", JSON.stringify({ ...session(), index: 2 })],
    ["malformed question", JSON.stringify({ ...session(), questions: [{ question: "x" }] })],
  ])("rejects a saved quiz with %s", (_name, raw) => {
    expect(loadSession(memoryStore({ [SESSION_KEY]: raw }))).toBeNull();
  });
});
