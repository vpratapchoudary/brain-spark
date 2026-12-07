import { ArrowRight, CheckCircle2, Clock, Flame, HelpCircle, Lightbulb, Sparkles, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { format, type Messages } from "../i18n";
import { isAnswered, SPEED_BONUS_THRESHOLD, type QuizSession } from "../lib/quiz";

interface Props {
  t: Messages;
  session: QuizSession;
  onAnswer: (index: number) => void;
  onNext: () => void;
  onExit: () => void;
  onSpeak: () => void;
}

const LETTERS = ["A", "B", "C", "D"];
const KEYS: Record<string, number> = { "1": 0, A: 0, "2": 1, B: 1, "3": 2, C: 2, "4": 3, D: 3 };

/** Mounted afresh for each question (keyed by index), so local state resets by itself. */
export function Quiz({ t, session, onAnswer, onNext, onExit, onSpeak }: Props) {
  const [showHint, setShowHint] = useState(false);
  const question = session.questions[session.index]!;
  const answered = isAnswered(session);
  const record = answered ? session.history[session.index] : undefined;
  const timedOut = record?.selectedIndex === -1;
  const speedStar = Boolean(record?.isCorrect && session.timed && session.timeLeft >= SPEED_BONUS_THRESHOLD);
  const hasLongOption = question.options.some((o) => o.length > 72);
  const FeedbackIcon = record?.isCorrect ? CheckCircle2 : timedOut ? Clock : HelpCircle;

  useEffect(() => {
    if (answered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const index = KEYS[e.key.toUpperCase()];
      if (index !== undefined) onAnswer(index);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [answered, onAnswer]);

  function optionStyle(i: number) {
    if (!answered) {
      return { box: "tactile-btn bg-cream hover:bg-amber-50 border-slate-200 hover:border-sun transition-all cursor-pointer", letter: "bg-white border-2 border-slate-200 text-ink" };
    }
    if (i === question.correctIndex) return { box: "bg-emerald-50 border-emeraldblock", letter: "bg-emeraldblock text-white" };
    if (i === record?.selectedIndex) return { box: "bg-rose-50 border-rose-400", letter: "bg-rose-500 text-white" };
    return { box: "bg-cream border-slate-200 opacity-60", letter: "bg-white border-2 border-slate-200 text-ink" };
  }

  return (
    <section id="view-quiz" className="space-y-5 animate-pop-in">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-card px-4 py-3 rounded-2xl shadow-sm border border-slate-200/80">
        <div className="flex items-center gap-2.5">
          <span id="question-counter-pill" className="px-3 py-1 rounded-xl bg-sky-100 text-sky-900 font-extrabold text-xs sm:text-sm">
            {format(t.questionCounter, { current: session.index + 1, total: session.questions.length })}
          </span>
          {session.streak >= 2 && (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-orange-100 text-orange-800 font-extrabold text-xs sm:text-sm">
              <Flame className="w-4 h-4 fill-orange-500 text-orange-600" />
              <span>{session.streak}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {session.timed && (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 font-extrabold text-xs sm:text-sm">
              <Clock className="w-3.5 h-3.5 text-sun" />
              <span id="quiz-timer-seconds">{session.timeLeft}s</span>
            </div>
          )}
          <button type="button" onClick={onSpeak} title="Read Question Aloud" className="px-3 py-1.5 rounded-xl bg-cream hover:bg-amber-100 border border-slate-200 text-ink font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer">
            <Volume2 className="w-4 h-4 text-skyblock" />
            <span className="hidden sm:inline">{t.listenBtn}</span>
          </button>
          <button id="exit-quiz-btn" type="button" onClick={onExit} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 font-bold text-xs transition-colors cursor-pointer">{t.exitBtn}</button>
        </div>
      </div>

      <div className="bg-card rounded-3xl p-6 sm:p-8 shadow-card border-2 border-amber-100 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-sun">{session.topic}</span>
            <button id="hint-toggle-btn" type="button" onClick={() => setShowHint((v) => !v)} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100/80 hover:bg-amber-200/80 text-amber-900 font-bold text-xs transition-colors cursor-pointer">
              <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
              <span>{showHint ? t.hideHintBtn : t.hintBtn}</span>
            </button>
          </div>
          <h2 id="question-text" className="font-display font-semibold text-2xl sm:text-3xl text-ink leading-snug">{question.question}</h2>
          {showHint && (
            <div id="hint-box" className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-200 text-amber-950 text-sm font-medium flex items-start gap-2.5 animate-pop-in">
              <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <p>{question.hint}</p>
            </div>
          )}
        </div>

        <div id="options-grid" className={`grid grid-cols-1 gap-3.5 ${hasLongOption ? "" : "wide:grid-cols-2"}`}>
          {question.options.map((option, i) => {
            const style = optionStyle(i);
            return (
              <button key={i} type="button" disabled={answered} onClick={() => onAnswer(i)} className={`option-btn w-full h-full p-4 rounded-2xl border-2 border-b-4 text-left flex items-center gap-3.5 ${style.box}`}>
                <span className={`w-9 h-9 rounded-xl font-display font-bold text-sm flex items-center justify-center shrink-0 ${style.letter}`}>{LETTERS[i]}</span>
                <span className="font-semibold text-sm sm:text-base text-ink leading-snug">{option}</span>
              </button>
            );
          })}
        </div>

        {record && (
          <div id="feedback-panel" className="pt-2 space-y-4 animate-pop-in" aria-live="polite">
            <div className={`p-5 rounded-2xl border-2 space-y-2 ${record.isCorrect ? "bg-emerald-50/90 border-emerald-200 text-emerald-950" : "bg-rose-50/90 border-rose-200 text-rose-950"}`}>
              <div className="flex items-center justify-between gap-2">
                <div className={`flex items-center gap-2 font-display font-bold text-lg ${record.isCorrect ? "text-emerald-800" : "text-rose-800"}`}>
                  <FeedbackIcon className="w-6 h-6" />
                  <span>{record.isCorrect ? t.spotOn : timedOut ? t.timeUp : t.notQuite}</span>
                </div>
                {speedStar && <span id="speed-bonus-badge" className="px-2.5 py-0.5 rounded-full bg-amber-400 text-amber-950 font-extrabold text-xs">{t.speedBonus}</span>}
              </div>
              <p className="text-sm sm:text-base font-medium leading-relaxed">{question.explanation}</p>
            </div>
            <button id="next-question-btn" type="button" onClick={onNext} className="tactile-btn w-full py-4 px-6 rounded-2xl bg-skyblock hover:bg-skyDeep text-white font-display font-bold text-lg shadow-md border-b-4 border-sky-800 flex items-center justify-center gap-2 cursor-pointer">
              <span>{session.index + 1 >= session.questions.length ? t.finishBtn : t.nextBtn}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
