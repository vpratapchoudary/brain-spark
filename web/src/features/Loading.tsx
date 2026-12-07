import { Atom, Compass, Rocket, Sparkles } from "lucide-react";
import type { Messages } from "../i18n";

const BUBBLES = [
  { Icon: Atom, color: "bg-sun" },
  { Icon: Sparkles, color: "bg-skyblock" },
  { Icon: Compass, color: "bg-emeraldblock" },
  { Icon: Rocket, color: "bg-berry" },
];

export function Loading({ t, topic }: { t: Messages; topic: string }) {
  return (
    <section id="view-loading" className="py-14">
      <div className="bg-card rounded-3xl p-8 sm:p-12 shadow-card border-2 border-amber-100 text-center max-w-lg mx-auto space-y-6 animate-pop-in">
        <div className="flex justify-center gap-3">
          {BUBBLES.map(({ Icon, color }, i) => (
            <span key={color} className={`w-12 h-12 rounded-2xl text-white flex items-center justify-center shadow-sm animate-bounce-slow ${color}`} style={{ animationDelay: `${i * 0.15}s` }}>
              <Icon className="w-6 h-6" />
            </span>
          ))}
        </div>
        <div className="space-y-2">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-ink">{t.loadingTitle}</h2>
          <p className="text-muted text-sm sm:text-base font-medium">{t.loadingSubtitle}</p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
          <Sparkles className="w-4 h-4 text-sun animate-spin" />
          <span>{topic}</span>
        </div>
      </div>
    </section>
  );
}
