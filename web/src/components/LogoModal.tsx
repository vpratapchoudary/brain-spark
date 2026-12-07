import { Download, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

const CHECKERBOARD = {
  backgroundImage:
    "linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)",
  backgroundSize: "20px 20px",
  backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0",
};

export function LogoModal({ onClose, onDownload }: { onClose: () => void; onDownload: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-card rounded-3xl p-6 sm:p-8 max-w-md w-full border-2 border-amber-200 shadow-2xl space-y-5 animate-pop-in">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-xl text-ink">Brain Spark Emblem</h3>
            <p className="text-xs font-medium text-muted">Transparent PNG vector export</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="rounded-2xl p-8 flex items-center justify-center border-2 border-slate-200" style={CHECKERBOARD}>
          <div className="w-40 h-40 animate-float-slow">
            <BrandLogo className="w-full h-full" />
          </div>
        </div>
        <button id="download-logo-png-btn" type="button" onClick={onDownload} className="tactile-btn w-full py-3.5 px-5 rounded-2xl bg-sun hover:bg-sunDeep text-white font-display font-bold text-base border-b-4 border-amber-700 flex items-center justify-center gap-2 cursor-pointer">
          <Download className="w-5 h-5" />
          <span>Download Transparent PNG</span>
        </button>
      </div>
    </div>
  );
}
