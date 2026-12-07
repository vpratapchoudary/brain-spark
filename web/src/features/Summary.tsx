import { Award, Home, ListChecks, Medal, RotateCcw, Share2, Sparkles, Star, Target, Trophy } from "lucide-react";
import type { Messages } from "../i18n";
import type { QuizResult } from "../lib/scoring";

interface Props {
  t: Messages;
  result: QuizResult;
  onPractice: () => void;
  onRetry: () => void;
  onNewTopic: () => void;
  onLobby: () => void;
  onShare: () => void;
}

const ACTION = "tactile-btn py-3.5 px-4 rounded-2xl font-display font-bold text-sm sm:text-base border-b-4 flex items-center justify-center gap-2 cursor-pointer";

export function Summary({ t, result, onPractice, onRetry, onNewTopic, onLobby, onShare }: Props) {
  const metrics = [
    { id: "summary-score", label: t.metricScore, value: `${result.score}/${result.total}`, box: "bg-emerald-50 border-emerald-200", head: "text-emerald-700", text: "text-emerald-900" },
    { id: "summary-accuracy", label: t.metricAccuracy, value: `${result.accuracy}%`, box: "bg-sky-50 border-sky-200", head: "text-sky-700", text: "text-sky-900" },
    { id: "summary-xp", label: t.metricXp, value: `+${result.xpEarned}`, box: "bg-amber-50 border-amber-200", head: "text-amber-700", text: "text-amber-900" },
  ];

  return (
    <section id="view-summary" className="space-y-6 animate-pop-in">
      <div className="bg-card rounded-3xl p-6 sm:p-10 shadow-card border-2 border-amber-100 text-center space-y-6">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-amber-300 to-sun text-white flex items-center justify-center shadow-float">
          <Trophy className="w-10 h-10" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-ink">{t.summaryTitle}</h2>
          <p className="text-muted font-semibold text-base">{t.summarySubtitle} <span className="text-ink font-bold">{result.topic}</span>!</p>
        </div>
        <div className="flex justify-center gap-2 py-1">
          {[1, 2, 3].map((n) => (
            <Star key={n} className={`w-9 h-9 transition-transform ${n <= result.accuracyStars ? "fill-amber-400 text-amber-500 scale-110" : "text-slate-300"}`} />
          ))}
        </div>

        {result.newBadges.length > 0 && (
          <div id="new-badges-banner" className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border-2 border-amber-300 space-y-2.5 animate-pop-in">
            <div className="flex items-center justify-center gap-2 text-amber-900 font-display font-bold text-base">
              <Award className="w-5 h-5 text-sun" />
              <span>{t.newBadgesHeading}</span>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {result.newBadges.map((id) => (
                <span key={id} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-950 font-bold text-xs">
                  <Medal className="w-4 h-4 text-sun" />
                  <span>{t.badges[id].name}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
          {metrics.map((m) => (
            <div key={m.id} className={`p-4 rounded-2xl border ${m.box}`}>
              <span className={`block text-xs font-bold uppercase ${m.head}`}>{m.label}</span>
              <span id={m.id} className={`font-display font-bold text-2xl sm:text-3xl ${m.text}`}>{m.value}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 max-w-3xl mx-auto">
          {result.score < result.total && (
            <button id="practice-mistakes-btn" type="button" onClick={onPractice} className={`${ACTION} bg-berry hover:bg-berryDeep text-white border-pink-800`}>
              <Target className="w-4 h-4" /><span>{t.practiceMistakes}</span>
            </button>
          )}
          <button id="retry-quiz-btn" type="button" onClick={onRetry} className={`${ACTION} bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300`}>
            <RotateCcw className="w-4 h-4" /><span>{t.retryBtn}</span>
          </button>
          <button id="new-topic-btn" type="button" onClick={onNewTopic} className={`${ACTION} bg-sun hover:bg-sunDeep text-white border-amber-700`}>
            <Sparkles className="w-4 h-4" /><span>{t.newTopicBtn}</span>
          </button>
          <button id="summary-lobby-btn" type="button" onClick={onLobby} className={`${ACTION} bg-slate-100 hover:bg-slate-200 text-ink border-slate-300`}>
            <Home className="w-4 h-4" /><span>{t.backLobby}</span>
          </button>
        </div>
      </div>

      <div className="bg-card rounded-3xl p-6 sm:p-8 shadow-card border-2 border-slate-100 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-bold text-xl text-ink flex items-center gap-2">
            <ListChecks className="w-5 h-5 text-skyblock" /><span>{t.reviewHeading}</span>
          </h3>
          <button id="copy-summary-btn" type="button" onClick={onShare} className="px-3.5 py-1.5 rounded-xl bg-cream hover:bg-amber-50 border border-slate-200 text-xs font-bold text-ink flex items-center gap-1.5 transition-colors cursor-pointer">
            <Share2 className="w-3.5 h-3.5 text-sun" /><span>{t.shareScore}</span>
          </button>
        </div>
        <div id="review-list" className="space-y-3">
          {result.history.map(({ question, selectedIndex, isCorrect }, i) => (
            <div key={i} className={`p-4 rounded-2xl border-2 space-y-1.5 ${isCorrect ? "bg-emerald-50/60 border-emerald-200" : "bg-rose-50/60 border-rose-200"}`}>
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold text-sm text-ink">{i + 1}. {question.question}</p>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 ${isCorrect ? "bg-emerald-200 text-emerald-900" : "bg-rose-200 text-rose-900"}`}>{isCorrect ? "✓" : "✕"}</span>
              </div>
              <p className={`text-xs font-semibold ${isCorrect ? "text-emerald-800" : "text-rose-800"}`}>
                Your answer: {question.options[selectedIndex] ?? "No answer (Time expired)"}
              </p>
              {!isCorrect && <p className="text-xs font-bold text-emerald-800">Correct answer: {question.options[question.correctIndex]}</p>}
              <p className="text-xs text-muted pt-1">{question.explanation}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
