import { X } from "lucide-react";
import { AAMNA_PROFILE } from "../data/characterProfile";
import { Avatar } from "./Avatar";

interface CharacterInfoModalProps {
  open: boolean;
  onClose: () => void;
}

export function CharacterInfoModal({ open, onClose }: CharacterInfoModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="character-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88dvh] bg-[#f0f2f5] rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 mb-1 shrink-0" />

        <div className="bg-[#008069] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar size="sm" />
            <h2 id="character-modal-title" className="text-base font-semibold truncate">
              {AAMNA_PROFILE.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close character profile"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-white/15 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/80 space-y-3.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Favourite Things
            </h3>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 text-sm">
              {AAMNA_PROFILE.favourites.map((item) => (
                <div key={item.label}>
                  <dt className="text-xs text-slate-500">{item.label}</dt>
                  <dd className="font-medium text-slate-800">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
