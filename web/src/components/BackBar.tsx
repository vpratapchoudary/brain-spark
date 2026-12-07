import { ArrowLeft } from "lucide-react";

export function BackBar({ label, tag, onBack }: { label: string; tag: string; onBack: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <button id="back-lobby-btn" type="button" onClick={onBack} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-amber-50 border-2 border-slate-200 hover:border-amber-300 font-bold text-sm text-ink transition-colors cursor-pointer">
        <ArrowLeft className="w-4 h-4" />
        <span>{label}</span>
      </button>
      <span className="text-xs font-extrabold uppercase tracking-wider text-muted">{tag}</span>
    </div>
  );
}
