import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, fetchAuth, fetchProviders, generateQuiz, signOut, type AuthStatus } from "./api/client";
import { ExitConfirm, NoticeBanner, type Notice } from "./components/Banners";
import { Header } from "./components/Header";
import { LogoModal } from "./components/LogoModal";
import { SignOutDialog } from "./components/SignOutDialog";
import { Loading } from "./features/Loading";
import { Lobby } from "./features/Lobby";
import { Profile } from "./features/Profile";
import { Quiz } from "./features/Quiz";
import { Settings } from "./features/Settings";
import { Setup, type Draft } from "./features/Setup";
import { SignIn } from "./features/SignIn";
import { Summary } from "./features/Summary";
import { format, useMessages } from "./i18n";
import { offlineQuestions } from "./lib/fallback";
import { downloadLogoPng } from "./lib/image";
import { answer, isAnswered, nextQuestion, startSession, tick, type QuizSession } from "./lib/quiz";
import { computeRank, finishQuiz, type QuizResult } from "./lib/scoring";
import { celebrateConfetti, sounds } from "./lib/sound";
import { speak, stopSpeaking } from "./lib/speech";
import { loadSession, loadState, saveSession, saveState } from "./lib/storage";
import type { ProviderId, Question, QuizRequest, SavedState, View } from "./lib/types";

function initialDraft(session: QuizSession | null): Draft {
  const length = session?.questions.length;
  return {
    topic: session?.topic ?? "",
    difficulty: session?.difficulty ?? "Explorer (Easy)",
    count: length === 8 || length === 12 ? length : 5,
    timed: session?.timed ?? false,
    photo: null,
  };
}

export default function App() {
  const [saved, setSaved] = useState<SavedState>(() => loadState());
  // A quiz that was in progress when the page was closed or refreshed.
  const [session, setSession] = useState<QuizSession | null>(() => loadSession());
  const [view, setView] = useState<View>(() => (session ? "quiz" : "lobby"));
  const [draft, setDraft] = useState<Draft>(() => initialDraft(session));
  const [result, setResult] = useState<QuizResult | null>(null);
  const [providers, setProviders] = useState<ProviderId[] | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [logoOpen, setLogoOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [auth, setAuth] = useState<AuthStatus | null>(null);
  // Set by the server when it sends the browser back from a refused sign-in.
  const [signInProblem] = useState(() => new URLSearchParams(location.search).get("signin"));
  const logoRef = useRef<SVGSVGElement>(null);
  // Bumped to abandon a request whose answer is no longer wanted.
  const requestId = useRef(0);
  const noticeId = useRef(0);

  const { profile, soundEnabled, lang } = saved;
  const t = useMessages(lang);

  // Block bodies on purpose: whatever an effect returns is treated as its cleanup, and
  // some browsers return a Promise from scrollTo.
  useEffect(() => {
    saveState(saved);
  }, [saved]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    saveSession(session);
  }, [session]);
  useEffect(() => {
    void fetchProviders().then(setProviders);
    void fetchAuth().then(setAuth);
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(id);
  }, [notice]);

  const showNotice = useCallback((message: string, type: Notice["type"]) => {
    setNotice({ id: ++noticeId.current, message, type });
  }, []);

  const play = useCallback((sound: keyof typeof sounds) => {
    if (soundEnabled) sounds[sound]();
  }, [soundEnabled]);

  const onAnswer = useCallback((index: number) => {
    if (!session || isAnswered(session)) return;
    const next = answer(session, index);
    setSession(next);
    play(next.history[next.index]?.isCorrect ? "correct" : "wrong");
  }, [session, play]);

  const answered = session ? isAnswered(session) : false;
  const signedOut = Boolean(auth?.auth_required && !auth.email);
  const ticking = !signedOut && view === "quiz" && Boolean(session?.timed) && !answered;
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setSession((s) => s && tick(s)), 1000);
    return () => clearInterval(id);
  }, [ticking, session?.index]);

  useEffect(() => {
    if (ticking && session?.timeLeft === 0) onAnswer(-1);
  }, [ticking, session?.timeLeft, onAnswer]);

  if (!t || !auth) return null; // first load of a locale, or of the sign-in status
  if (signedOut) return <SignIn t={t} problem={signInProblem} />;

  const patch = (changes: Partial<SavedState>) => setSaved((s) => ({ ...s, ...changes }));
  const patchProfile = (changes: Partial<SavedState["profile"]>) =>
    setSaved((s) => ({ ...s, profile: { ...s.profile, ...changes } }));

  function navigate(next: View) {
    requestId.current++;
    stopSpeaking();
    setConfirmExit(false);
    if (next !== "quiz") setSession(null);
    setView(next);
  }

  function begin(topic: string, questions: Question[]) {
    setSession(startSession({ topic, questions, difficulty: draft.difficulty, timed: draft.timed, usedPhoto: draft.photo !== null }));
    setView("quiz");
  }

  async function startQuiz(custom?: Question[]) {
    const topic = (draft.topic || result?.topic || "General Knowledge").trim().slice(0, 160) || "General Knowledge";
    if (custom) return begin(topic, custom);

    navigate("loading");
    const id = requestId.current;
    const body: QuizRequest = {
      topic,
      difficulty: draft.difficulty,
      count: draft.count,
      age_bracket: profile.ageGroup,
      locale: lang,
    };
    const preferred = saved.preferredProvider;
    if (preferred !== "auto" && (!providers || providers.includes(preferred))) body.provider = preferred;
    if (draft.photo) body.image = { mime_type: "image/jpeg", base64: draft.photo.dataUrl.split(",")[1] ?? "" };

    let questions: Question[];
    let offline = false;
    try {
      const quiz = await generateQuiz(body);
      questions = quiz.questions;
      offline = quiz.source === "offline";
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setView("lobby"); // so that signing in again lands somewhere sensible
        setAuth({ auth_required: true, email: null });
        return;
      }
      // The server refused the request: say why instead of serving a practice quiz.
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        if (id !== requestId.current) return;
        setView("setup");
        showNotice(
          error.detail === "content_refused" ? t!.refusedNotice
            : error.status !== 429 ? t!.rejectedNotice
            : error.detail === "budget_exhausted" ? t!.budgetNotice
            : t!.rateLimitNotice,
          "error",
        );
        return;
      }
      questions = offlineQuestions(draft.count);
      offline = true;
    }
    if (id !== requestId.current) return; // the user navigated away while waiting
    if (offline) showNotice(t!.offlineNotice, "info");
    begin(topic, questions);
  }

  function onNext() {
    if (!session) return;
    stopSpeaking();
    if (session.index + 1 < session.questions.length) return setSession(nextQuestion(session));

    const finished = finishQuiz(profile, session);
    patchProfile(finished.profile);
    setResult(finished.result);
    navigate("summary");
    const { levelUp, accuracy } = finished.result;
    if (levelUp) showNotice(`Level Up! You reached Level ${levelUp}: ${t!.ranks[levelUp - 1]}!`, "success");
    play("celebrate");
    if (accuracy >= 60) celebrateConfetti();
  }

  async function doSignOut() {
    setConfirmSignOut(false);
    if (!(await signOut())) return showNotice(t!.signInFailed, "error");
    navigate("lobby");
    setAuth({ auth_required: true, email: null });
  }

  function toggleSound() {
    patch({ soundEnabled: !soundEnabled });
    if (!soundEnabled) sounds.correct();
  }

  async function share(r: QuizResult) {
    const summary = `Brain Spark Quiz — ${r.topic}: ${r.score}/${r.total} (${r.accuracy}%) | Level ${computeRank(profile.xp).level}`;
    try {
      await navigator.clipboard.writeText(summary);
    } catch {
      // Clipboard API is unavailable over plain HTTP on a remote host.
      const area = document.createElement("textarea");
      area.value = summary;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    showNotice(t!.copiedNotice, "success");
  }

  const progress = view === "quiz" && session
    ? Math.round((session.history.length / session.questions.length) * 100)
    : null;
  const home = () => navigate("lobby");

  return (
    <>
      <Header t={t} profile={profile} soundEnabled={soundEnabled} progress={progress} logoRef={logoRef}
        onHome={home} onProfile={() => navigate("profile")} onLogo={() => setLogoOpen(true)} onToggleSound={toggleSound} />
      {notice && <NoticeBanner key={notice.id} notice={notice} onClose={() => setNotice(null)} />}
      {confirmExit && <ExitConfirm t={t} onCancel={() => setConfirmExit(false)} onExit={home} />}

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {view === "lobby" && (
          <Lobby t={t} navigate={navigate} onSignOut={auth.email ? () => setConfirmSignOut(true) : undefined} />
        )}
        {view === "setup" && (
          <Setup t={t} ageGroup={profile.ageGroup} draft={draft} onDraft={(c) => setDraft((d) => ({ ...d, ...c }))}
            onAgeGroup={(ageGroup) => patchProfile({ ageGroup })} onSubmit={() => void startQuiz()} onBack={home}
            onImageError={() => showNotice(t.imageErrorNotice, "error")} />
        )}
        {view === "loading" && <Loading t={t} topic={draft.topic} />}
        {view === "quiz" && session && (
          <Quiz key={session.index} t={t} session={session} onAnswer={onAnswer} onNext={onNext} onExit={() => setConfirmExit(true)}
            onSpeak={() => {
              const question = session.questions[session.index];
              if (question && !speak(question, lang)) showNotice(t.noVoiceNotice, "info");
            }} />
        )}
        {view === "summary" && result && (
          <Summary t={t} result={result} onLobby={home} onNewTopic={() => navigate("setup")}
            onRetry={() => void startQuiz()} onShare={() => void share(result)}
            onPractice={() => void startQuiz(result.history.filter((h) => !h.isCorrect).map((h) => h.question))} />
        )}
        {view === "profile" && <Profile t={t} profile={profile} onChange={patchProfile} onBack={home} />}
        {view === "settings" && (
          <Settings t={t} settings={saved} providers={providers} onBack={home} onToggleSound={toggleSound}
            email={auth.email}
            onSignOut={() => setConfirmSignOut(true)}
            onProvider={(preferredProvider) => patch({ preferredProvider })}
            onLanguage={(code, label) => {
              patch({ lang: code });
              showNotice(format("Language switched to {label}", { label }), "success");
            }} />
        )}
      </main>

      {confirmSignOut && (
        <SignOutDialog t={t} onCancel={() => setConfirmSignOut(false)} onConfirm={() => void doSignOut()} />
      )}
      {logoOpen && <LogoModal onClose={() => setLogoOpen(false)} onDownload={() => logoRef.current && downloadLogoPng(logoRef.current)} />}
    </>
  );
}
