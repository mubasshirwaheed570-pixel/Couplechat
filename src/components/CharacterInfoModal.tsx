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
            <div className="min-w-0">
              <h2 id="character-modal-title" className="text-base font-semibold truncate">
                {AAMNA_PROFILE.name}
              </h2>
              <p className="text-xs text-emerald-100 truncate">
                Fictional AI Character · Simulated Profile
              </p>
            </div>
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

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 flex flex-col items-center text-center space-y-2.5">
            <Avatar size="lg" />
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                {AAMNA_PROFILE.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                AI Character · Age {AAMNA_PROFILE.age} · {AAMNA_PROFILE.grade} · {AAMNA_PROFILE.city}
              </p>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
              {AAMNA_PROFILE.bio}
            </p>
            <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200/70 rounded-lg px-3 py-2">
              Aamna is a fictional AI companion powered by Gemini. Responses and status indicators are simulated.
            </p>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200/80 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">
              Identity & Family
            </h4>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Birthday</dt>
                <dd className="font-medium text-slate-800">{AAMNA_PROFILE.birthday}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">City</dt>
                <dd className="font-medium text-slate-800">{AAMNA_PROFILE.city}</dd>
              </div>
              {AAMNA_PROFILE.family.map((item) => (
                <div key={item.label}>
                  <dt className="text-xs text-slate-500">{item.label}</dt>
                  <dd className="font-medium text-slate-800">{item.value}</dd>
                </div>
              ))}
              {AAMNA_PROFILE.friends.map((item) => (
                <div key={item.label}>
                  <dt className="text-xs text-slate-500">{item.label}</dt>
                  <dd className="font-medium text-slate-800">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200/80 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">
              Mubasshir & Aamna&apos;s Story
            </h4>
            <ul className="space-y-2 text-sm text-slate-700 leading-relaxed">
              {AAMNA_PROFILE.storyHighlights.map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <span className="text-[#008069] font-semibold mt-0.5" aria-hidden="true">
                    ·
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200/80 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">
              Favourite Things
            </h4>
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
