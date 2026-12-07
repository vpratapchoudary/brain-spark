import { useEffect, useRef } from "react";
import type { Messages } from "../i18n";

/** A native modal dialog: it traps focus and closes on Escape by itself. */
export function SignOutDialog({ t, onCancel, onConfirm }: { t: Messages; onCancel: () => void; onConfirm: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog ref={ref} id="signout-dialog" aria-labelledby="signout-question" onClose={onCancel} className="bg-card rounded-3xl p-6 max-w-sm w-[calc(100%-2rem)] border-2 border-amber-200 shadow-2xl backdrop:bg-slate-950/60">
      <div className="space-y-5 text-center">
        <p id="signout-question" className="text-base font-bold text-ink">{t.signOutConfirm}</p>
        <div className="grid grid-cols-2 gap-3">
          {/* First, so it has focus when the dialog opens. */}
          <button id="signout-cancel-btn" type="button" onClick={onCancel} className="tactile-btn py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-ink border-b-4 border-slate-300 font-display font-bold cursor-pointer">{t.cancel}</button>
          <button id="signout-confirm-btn" type="button" onClick={onConfirm} className="tactile-btn py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white border-b-4 border-rose-800 font-display font-bold cursor-pointer">{t.signOut}</button>
        </div>
      </div>
    </dialog>
  );
}
