import type { components } from "./schema";
import type { ProviderId, QuizRequest, QuizResponse } from "../lib/types";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail: unknown,
  ) {
    super(`HTTP ${status}`);
  }
}

export type AuthStatus = components["schemas"]["AuthStatus"];

/** Who is signed in. If this cannot be determined, carry on: the server enforces access. */
export async function fetchAuth(): Promise<AuthStatus> {
  try {
    const response = await fetch("/api/auth/me", { signal: AbortSignal.timeout(90_000) });
    if (response.ok) return (await response.json()) as AuthStatus;
  } catch {
    // Offline: the practice questions still work.
  }
  return { auth_required: false, email: null };
}

export async function signOut(): Promise<boolean> {
  try {
    return (await fetch("/api/auth/logout", { method: "POST" })).ok;
  } catch {
    return false;
  }
}

export async function generateQuiz(body: QuizRequest): Promise<QuizResponse> {
  const response = await fetch("/api/quiz/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(100_000),
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { detail?: unknown };
    throw new ApiError(response.status, data.detail);
  }
  const quiz = (await response.json()) as QuizResponse;
  if (!Array.isArray(quiz.questions) || quiz.questions.length === 0) throw new Error("bad response");
  return quiz;
}

/** Providers the server can use, or null if that cannot be determined. */
export async function fetchProviders(): Promise<ProviderId[] | null> {
  try {
    const response = await fetch("/api/health");
    if (!response.ok) return null;
    const data = (await response.json()) as { providers?: unknown };
    return Array.isArray(data.providers) ? (data.providers as ProviderId[]) : null;
  } catch {
    return null;
  }
}
