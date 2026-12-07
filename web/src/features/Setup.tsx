import { Cake, Camera, ImagePlus, Rocket, Timer, Trash2, Wand2, XCircle } from "lucide-react";
import { useRef, type ChangeEvent } from "react";
import { BackBar } from "../components/BackBar";
import { TOPIC_ICONS } from "../components/icons";
import type { Messages } from "../i18n";
import { prepareImage } from "../lib/image";
import { clampAge } from "../lib/scoring";
import type { Difficulty, QuestionCount } from "../lib/types";

export interface Draft {
  topic: string;
  difficulty: Difficulty;
  count: QuestionCount;
  timed: boolean;
  photo: { name: string; dataUrl: string } | null;
}

interface Props {
  t: Messages;
  age: number;
  draft: Draft;
  onDraft: (changes: Partial<Draft>) => void;
  onAge: (age: number) => void;
  onSubmit: () => void;
  onBack: () => void;
  onImageError: () => void;
}

const PILL = "tactile-btn py-2.5 rounded-xl font-bold text-xs sm:text-sm border-2 transition-all cursor-pointer";

export function Setup({ t, age, draft, onDraft, onAge, onSubmit, onBack, onImageError }: Props) {
  const topicInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const difficulties: [Difficulty, string][] = [
    ["Explorer (Easy)", t.diffEasy],
    ["Challenger (Medium)", t.diffMedium],
    ["Mastermind (Hard)", t.diffHard],
  ];

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await prepareImage(file);
      onDraft({
        photo: { name: file.name, dataUrl },
        ...(draft.topic.trim() ? {} : { topic: file.name.replace(/\.[^/.]+$/, "").slice(0, 160) }),
      });
    } catch {
      onImageError();
    }
    input.value = ""; // allow choosing the same file again
  }

  return (
    <section id="view-setup" className="space-y-6 animate-pop-in">
      <BackBar label={t.backLobby} tag="Quiz Maker Studio" onBack={onBack} />
      <div className="bg-card rounded-3xl p-6 sm:p-8 shadow-card border-2 border-amber-100/90 space-y-6">
        <div className="text-center space-y-2 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100/80 text-sky-800 text-xs font-bold uppercase tracking-wider">
            <Wand2 className="w-3.5 h-3.5" />
            <span>{t.setupBadge}</span>
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink tracking-tight">{t.setupTitle}</h1>
          <p className="text-muted text-sm sm:text-base font-medium">{t.setupSubtitle}</p>
        </div>

        <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
          <div className="space-y-2">
            <label htmlFor="topic-input" className="block text-sm font-bold text-ink">{t.topicLabel}</label>
            <div className="relative">
              <input ref={topicInput} id="topic-input" type="text" required maxLength={160} value={draft.topic} onChange={(e) => onDraft({ topic: e.target.value })} placeholder={t.topicPlaceholder}
                className="w-full pl-5 pr-12 py-4 rounded-2xl bg-cream border-2 border-slate-200 focus:border-sun focus:bg-white focus:outline-none text-base sm:text-lg font-semibold text-ink placeholder:text-slate-400 transition-colors" />
              {draft.topic.trim() && (
                <button type="button" title="Clear topic" onClick={() => { onDraft({ topic: "" }); topicInput.current?.focus(); }} className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-slate-400 hover:text-ink hover:bg-slate-100 transition-colors cursor-pointer">
                  <XCircle className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-sky-50/70 border-2 border-dashed border-sky-300 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-skyblock text-white flex items-center justify-center shrink-0"><Camera className="w-5 h-5" /></div>
                <div>
                  <h3 className="font-bold text-sm text-ink">{t.photoTitle}</h3>
                  <p className="text-xs font-medium text-muted">{t.photoSubtitle}</p>
                </div>
              </div>
              <input ref={fileInput} id="lesson-photo-input" type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
              <button type="button" onClick={() => fileInput.current?.click()} className="tactile-btn px-3.5 py-2 rounded-xl bg-white hover:bg-sky-100 border-2 border-sky-300 text-sky-900 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                <ImagePlus className="w-4 h-4 text-skyblock" />
                <span>{t.uploadPhotoBtn}</span>
              </button>
            </div>
            {draft.photo && (
              <div id="photo-preview-bar" className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white border border-sky-200">
                <div className="flex items-center gap-3 min-w-0">
                  <img id="photo-preview-thumb" src={draft.photo.dataUrl} alt="Lesson preview" className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink truncate">{draft.photo.name}</p>
                    <p className="text-[11px] font-semibold text-emeraldDeep">{t.photoReadyText}</p>
                  </div>
                </div>
                <button type="button" title="Remove image" onClick={() => onDraft({ photo: null })} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <span className="block text-xs font-bold uppercase tracking-wider text-muted">{t.quickTopicsLabel}</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {t.quickTopics.map((item) => {
                const Icon = TOPIC_ICONS[item.icon] ?? Wand2;
                return (
                  <button key={item.topic} type="button" onClick={() => { onDraft({ topic: item.topic }); topicInput.current?.focus(); }} className="topic-chip tactile-btn p-3 rounded-2xl bg-cream hover:bg-amber-50 border-2 border-slate-200 hover:border-sun text-left flex items-center gap-2.5 transition-all cursor-pointer">
                    <span className="w-8 h-8 rounded-xl bg-amber-100 text-sun flex items-center justify-center shrink-0"><Icon className="w-4 h-4" /></span>
                    <span className="font-bold text-xs sm:text-sm text-ink truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2">
            <div className="md:col-span-4 space-y-2 bg-amber-50/70 p-4 rounded-2xl border-2 border-amber-200/80 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                  <Cake className="w-3.5 h-3.5 text-sun" />
                  <span>{t.ageCalibrationLabel}</span>
                </span>
                <span id="setup-age-badge" className="px-2.5 py-0.5 rounded-full bg-white border border-amber-300 text-xs font-extrabold text-amber-900">{t.ageBadgePrefix} {age}</span>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button type="button" aria-label="Younger" onClick={() => onAge(clampAge(age - 1))} className="w-8 h-8 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 font-extrabold text-ink flex items-center justify-center cursor-pointer">-</button>
                <input type="range" min={5} max={99} value={age} aria-label={t.ageCalibrationLabel} onChange={(e) => onAge(clampAge(e.target.value))} className="w-full accent-sun cursor-pointer" />
                <button type="button" id="setup-age-plus" aria-label="Older" onClick={() => onAge(clampAge(age + 1))} className="w-8 h-8 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 font-extrabold text-ink flex items-center justify-center cursor-pointer">+</button>
              </div>
            </div>

            <div className="md:col-span-5 space-y-2 bg-cream p-4 rounded-2xl border border-slate-200/80">
              <span className="block text-xs font-bold uppercase tracking-wider text-muted">{t.difficultyLabel}</span>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label={t.difficultyLabel}>
                {difficulties.map(([value, label]) => (
                  <button key={value} type="button" data-difficulty={value} aria-pressed={draft.difficulty === value} onClick={() => onDraft({ difficulty: value })}
                    className={`${PILL} px-2 whitespace-nowrap ${draft.difficulty === value ? "bg-emeraldblock text-white border-emeraldDeep shadow-sm" : "bg-white text-ink border-slate-200 hover:border-amber-300"}`}>{label}</button>
                ))}
              </div>
            </div>

            <div className="md:col-span-3 space-y-2 bg-cream p-4 rounded-2xl border border-slate-200/80">
              <span className="block text-xs font-bold uppercase tracking-wider text-muted">{t.countLabel}</span>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label={t.countLabel}>
                {([5, 8, 12] as const).map((n) => (
                  <button key={n} type="button" data-count={n} aria-pressed={draft.count === n} onClick={() => onDraft({ count: n })}
                    className={`${PILL} px-1.5 ${draft.count === n ? "bg-skyblock text-white border-skyDeep shadow-sm" : "bg-white text-ink border-slate-200 hover:border-sky-300"}`}>{n} Qs</button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-700 flex items-center justify-center shrink-0"><Timer className="w-5 h-5" /></div>
              <div>
                <h3 className="font-bold text-sm text-ink">{t.timerModeTitle}</h3>
                <p className="text-xs font-medium text-muted">{t.timerModeDesc}</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input id="timer-toggle" type="checkbox" className="sr-only peer" checked={draft.timed} aria-label={t.timerModeTitle} onChange={(e) => onDraft({ timed: e.target.checked })} />
              <div className="w-12 h-7 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sun" />
            </label>
          </div>

          <button id="generate-btn" type="submit" className="tactile-btn w-full py-4 px-6 rounded-2xl bg-sun hover:bg-sunDeep text-white font-display font-bold text-xl tracking-wide shadow-float border-b-4 border-amber-700 flex items-center justify-center gap-3 cursor-pointer">
            <Rocket className="w-6 h-6" />
            <span>{t.generateBtn}</span>
          </button>
        </form>
      </div>
    </section>
  );
}
