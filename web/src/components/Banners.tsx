import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import type { Messages } from "../i18n";

export interface Notice {
  id: number;
  message: string;
  type: "info" | "success" | "error";
}

const STYLES = {
  info: { box: "bg-amber-50 border-amber-200 text-amber-950", Icon: Info },
  success: { box: "bg-emerald-50 border-emerald-200 text-emerald-900", Icon: CheckCircle2 },
  error: { box: "bg-rose-50 border-rose-200 text-rose-900", Icon: AlertCircle },
};

export function NoticeBanner({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  const { box, Icon } = STYLES[notice.type];
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4" role="status">
      <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border-2 text-sm font-semibold shadow-sm animate-pop-in ${box}`}>
        <div className="flex items-center gap-2.5">
          <Icon className="w-5 h-5 shrink-0" />
          <span id="notice-text">{notice.message}</span>
        </div>
        <button type="button" onClick={onClose} aria-label="Dismiss" className="p-1 rounded-lg hover:bg-black/5 transition-colors cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function ExitConfirm({ t, onCancel, onExit }: { t: Messages; onCancel: () => void; onExit: () => void }) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-rose-50 border-2 border-rose-200 text-rose-900 text-sm font-semibold animate-pop-in">
        <span>{t.exitConfirm}</span>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer">{t.keepPlaying}</button>
          <button id="exit-confirm-btn" type="button" onClick={onExit} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer">{t.exitQuiz}</button>
        </div>
      </div>
    </div>
  );
}
