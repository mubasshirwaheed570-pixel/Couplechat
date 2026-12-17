import { useEffect, useState } from "react";
import { LogOut, Plus, Trash2, X } from "lucide-react";
import type {
  DelayMode,
  MemoryCategory,
  MemoryItem,
  UserSettings,
} from "../types/chat";

interface SettingsModalProps {
  open: boolean;
  initialTab?: "timing" | "memory" | "history" | "about";
  onClose: () => void;
  settings: UserSettings;
  onSaveSettings: (next: UserSettings) => Promise<void>;
  memories: MemoryItem[];
  onAddMemory: (fact: string, category: MemoryCategory) => Promise<void>;
  onDeleteMemory: (id: string) => Promise<void>;
  onClearAllMemories: () => Promise<void>;
  onClearConversation: () => Promise<void>;
  onOpenCharacterProfile: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  signingIn?: boolean;
  authError?: string | null;
  userEmail: string | null;
  isSignedIn: boolean;
  liveMessageCount: number;
}

const DELAY_OPTIONS: Array<{
  id: DelayMode;
  label: string;
  description: string;
}> = [
  {
    id: "realistic",
    label: "Realistic Timing",
    description:
      "1-3 words: 2-5s · 4-8 words: 4-8s · Normal: 6-12s · Longer: 10-20s · Emotional: 15-30s",
  },
  {
    id: "fast",
    label: "Fast Reply",
    description: "Quick 2-5 second randomized typing delay",
  },
  {
    id: "instant",
    label: "Instant",
    description: "Minimal 0.4-1.2 second pause before replying",
  },
  {
    id: "custom",
    label: "Custom Range",
    description: "Choose your own minimum and maximum seconds",
  },
];

const MOOD_PRESETS = [
  {
    label: "Playful & Teasing",
    text: "Be extra playful, tease MH lightly about homework and KFC, and send two short messages often.",
  },
  {
    label: "Sweet & Caring",
    text: "Be especially warm, caring, and affectionate toward MH, checking in on his day and mood.",
  },
  {
    label: "Moody & Dramatic",
    text: "Act slightly possessive and dramatic like you missed him for two days, calling him Mubasshir until he apologizes sweetly.",
  },
  {
    label: "Study Buddy",
    text: "Keep chats lighthearted around school, Maths practice, and evening music breaks.",
  },
];

const CATEGORY_LABELS: Record<MemoryCategory, string> = {
  user_detail: "User Detail",
  character_fact: "Character Fact",
  preference: "Preference",
  conversation_note: "Conversation Note",
};

export function SettingsModal({
  open,
  initialTab = "timing",
  onClose,
  settings,
  onSaveSettings,
  memories,
  onAddMemory,
  onDeleteMemory,
  onClearAllMemories,
  onClearConversation,
  onOpenCharacterProfile,
  onSignIn,
  onSignOut,
  signingIn = false,
  authError = null,
  userEmail,
  isSignedIn,
  liveMessageCount,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<
    "timing" | "memory" | "history" | "about"
  >(initialTab);
  const [draft, setDraft] = useState<UserSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const [newMemoryFact, setNewMemoryFact] = useState("");
  const [newMemoryCategory, setNewMemoryCategory] =
    useState<MemoryCategory>("user_detail");
  const [addingMemory, setAddingMemory] = useState(false);

  const [confirmClearChat, setConfirmClearChat] = useState(false);
  const [confirmClearMemories, setConfirmClearMemories] = useState(false);
  const [clearingChat, setClearingChat] = useState(false);
  const [clearingMemories, setClearingMemories] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(settings);
      setActiveTab(initialTab);
      setSaveNotice(null);
      setConfirmClearChat(false);
      setConfirmClearMemories(false);
    }
  }, [open, settings, initialTab]);

  if (!open) return null;

  const handleSave = async () => {
    setSaving(true);
    setSaveNotice(null);
    try {
      const safeMin = Math.max(0, Math.min(120, Number(draft.customMinSec) || 0));
      const safeMax = Math.max(
        safeMin,
        Math.min(120, Number(draft.customMaxSec) || safeMin)
      );
      await onSaveSettings({
        ...draft,
        userName: draft.userName.trim() || "Mubasshir",
        customMinSec: safeMin,
        customMaxSec: safeMax,
        personalityInstructions: draft.personalityInstructions.slice(0, 1000),
      });
      setSaveNotice("Settings saved");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newMemoryFact.trim();
    if (trimmed.length < 2) return;
    setAddingMemory(true);
    try {
      await onAddMemory(trimmed.slice(0, 400), newMemoryCategory);
      setNewMemoryFact("");
    } finally {
      setAddingMemory(false);
    }
  };

  const handleConfirmClearChat = async () => {
    setClearingChat(true);
    try {
      await onClearConversation();
      setConfirmClearChat(false);
    } finally {
      setClearingChat(false);
    }
  };

  const handleConfirmClearMemories = async () => {
    setClearingMemories(true);
    try {
      await onClearAllMemories();
      setConfirmClearMemories(false);
    } finally {
      setClearingMemories(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90dvh] bg-[#f0f2f5] rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3 mb-1 shrink-0" />

        <div className="bg-[#008069] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
          <div>
            <h2 id="settings-modal-title" className="text-base font-semibold">
              Chat Settings
            </h2>
            <p className="text-xs text-emerald-100">
              Timing, personality, memory & chat controls
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-white/15 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-1 overflow-x-auto shrink-0">
          {(
            [
              { id: "timing", label: "Timing & Mood" },
              { id: "memory", label: `Memories (${memories.length})` },
              { id: "history", label: "History & Data" },
              { id: "about", label: "AI Info" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 min-h-[40px] transition-colors ${
                activeTab === tab.id
                  ? "bg-[#e7fce3] text-[#008069]"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {activeTab === "timing" && (
            <>
              <div className="bg-white rounded-xl p-4 border border-slate-200/80 space-y-3">
                <label
                  htmlFor="user-name-input"
                  className="block text-sm font-semibold text-slate-900"
                >
                  Your Name in Chat
                </label>
                <input
                  id="user-name-input"
                  type="text"
                  maxLength={60}
                  value={draft.userName}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, userName: e.target.value }))
                  }
                  placeholder="Mubasshir"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#008069]/30 focus:border-[#008069]"
                />
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200/80 space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    AI Response Delay
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Typing indicator appears for a randomized duration inside the selected range.
                  </p>
                </div>

                <div className="space-y-2">
                  {DELAY_OPTIONS.map((opt) => {
                    const active = draft.delayMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, delayMode: opt.id }))
                        }
                        className={`w-full text-left p-3.5 rounded-xl border transition-colors min-h-[44px] ${
                          active
                            ? "border-[#008069] bg-[#f0fdf4]"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-slate-900">
                            {opt.label}
                          </span>
                          <span className="text-xs font-medium text-[#008069]">
                            {active ? "Selected" : ""}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {opt.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {draft.delayMode === "custom" && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <label
                        htmlFor="custom-min-sec"
                        className="block text-xs font-medium text-slate-600 mb-1"
                      >
                        Min seconds (0-120)
                      </label>
                      <input
                        id="custom-min-sec"
                        type="number"
                        min={0}
                        max={120}
                        value={draft.customMinSec}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            customMinSec: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="custom-max-sec"
                        className="block text-xs font-medium text-slate-600 mb-1"
                      >
                        Max seconds (0-120)
                      </label>
                      <input
                        id="custom-max-sec"
                        type="number"
                        min={0}
                        max={120}
                        value={draft.customMaxSec}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            customMaxSec: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200/80 space-y-3">
                <div>
                  <label
                    htmlFor="personality-instructions"
                    className="block text-sm font-semibold text-slate-900"
                  >
                    Personality Instructions
                  </label>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Guide Aamna&apos;s tone or current mood while preserving her profile and age-appropriate boundaries.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {MOOD_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          personalityInstructions: preset.text,
                        }))
                      }
                      className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 transition-colors min-h-[38px]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <textarea
                  id="personality-instructions"
                  rows={3}
                  maxLength={1000}
                  value={draft.personalityInstructions}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      personalityInstructions: e.target.value,
                    }))
                  }
                  placeholder="Optional custom instructions, e.g. 'Be extra playful and remind MH about Maths homework'"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#008069]/30 focus:border-[#008069]"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs font-medium text-[#008069]">
                  {saveNotice || ""}
                </span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="px-5 py-2.5 rounded-xl bg-[#008069] hover:bg-[#016a57] disabled:opacity-60 text-white text-sm font-medium transition-colors min-h-[44px]"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </>
          )}

          {activeTab === "memory" && (
            <>
              <form
                onSubmit={handleCreateMemory}
                className="bg-white rounded-xl p-4 border border-slate-200/80 space-y-3"
              >
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Add Persistent Memory
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Aamna automatically saves new facts from chats, or you can add details manually.
                  </p>
                </div>

                <input
                  type="text"
                  maxLength={400}
                  value={newMemoryFact}
                  onChange={(e) => setNewMemoryFact(e.target.value)}
                  placeholder="e.g. Mubasshir loves evening walks and cold coffee"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#008069]/30 focus:border-[#008069]"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    aria-label="Memory category"
                    value={newMemoryCategory}
                    onChange={(e) =>
                      setNewMemoryCategory(e.target.value as MemoryCategory)
                    }
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 min-h-[44px]"
                  >
                    <option value="user_detail">User Detail</option>
                    <option value="character_fact">Character Fact</option>
                    <option value="preference">Preference</option>
                    <option value="conversation_note">Conversation Note</option>
                  </select>

                  <button
                    type="submit"
                    disabled={addingMemory || newMemoryFact.trim().length < 2}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#008069] hover:bg-[#016a57] disabled:opacity-50 text-white text-sm font-medium transition-colors min-h-[44px]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{addingMemory ? "Adding..." : "Add Memory"}</span>
                  </button>
                </div>
              </form>

              <div className="bg-white rounded-xl p-4 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Saved Memories ({memories.length})
                  </h3>
                  {memories.length > 0 && !confirmClearMemories && (
                    <button
                      type="button"
                      onClick={() => setConfirmClearMemories(true)}
                      className="text-xs font-medium text-rose-600 hover:text-rose-700 px-2 py-1.5 min-h-[40px]"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {confirmClearMemories && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3">
                    <span className="text-xs text-rose-800">
                      Delete all {memories.length} saved memories?
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmClearMemories(false)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 min-h-[36px]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={clearingMemories}
                        onClick={handleConfirmClearMemories}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium min-h-[36px]"
                      >
                        {clearingMemories ? "Deleting..." : "Delete All"}
                      </button>
                    </div>
                  </div>
                )}

                {memories.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">
                    No memories saved yet. As you chat with Aamna, important details appear here.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {memories.map((mem) => (
                      <li
                        key={mem.id}
                        className="py-3 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm text-slate-800 leading-snug break-words">
                            {mem.fact}
                          </p>
                          <p className="text-xs text-slate-500">
                            {CATEGORY_LABELS[mem.category]} ·{" "}
                            {mem.source === "auto" ? "Learned in chat" : "Added manually"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteMemory(mem.id)}
                          aria-label={`Delete memory: ${mem.fact}`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}

          {activeTab === "history" && (
            <>
              <div className="bg-white rounded-xl p-4 border border-slate-200/80 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Sample Conversation History
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Show fictional demo chats from 17 Nov to 17 Dec above live messages.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showSampleHistory}
                  onClick={() =>
                    onSaveSettings({
                      ...settings,
                      showSampleHistory: !settings.showSampleHistory,
                    })
                  }
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                    settings.showSampleHistory ? "bg-[#008069]" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                      settings.showSampleHistory ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Clear Live Conversation
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Deletes {liveMessageCount} saved live message{liveMessageCount === 1 ? "" : "s"} from your database.
                    </p>
                  </div>
                  {!confirmClearChat && (
                    <button
                      type="button"
                      disabled={liveMessageCount === 0}
                      onClick={() => setConfirmClearChat(true)}
                      className="px-4 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-40 text-xs font-medium min-h-[44px] shrink-0"
                    >
                      Clear Chat
                    </button>
                  )}
                </div>

                {confirmClearChat && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3">
                    <span className="text-xs text-rose-800">
                      Permanently delete all live messages?
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmClearChat(false)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 min-h-[36px]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={clearingChat}
                        onClick={handleConfirmClearChat}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium min-h-[36px]"
                      >
                        {clearingChat ? "Clearing..." : "Confirm Clear"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {isSignedIn ? "Cloud Sync Account" : "Storage Mode"}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {isSignedIn
                        ? userEmail || "Authenticated Google Account"
                        : "Saved locally on this browser · Optional cloud sync"}
                    </p>
                  </div>
                  {isSignedIn ? (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 min-h-[44px] shrink-0"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={onSignIn}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#008069] hover:bg-[#016a57] disabled:opacity-60 text-xs font-medium text-white min-h-[44px] shrink-0"
                    >
                      <span>{signingIn ? "Signing in..." : "Google Sign-In"}</span>
                    </button>
                  )}
                </div>
                {authError && !isSignedIn && (
                  <p className="text-xs text-rose-600 leading-snug">{authError}</p>
                )}
              </div>
            </>
          )}

          {activeTab === "about" && (
            <div className="bg-white rounded-xl p-4 border border-slate-200/80 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                About Aamna AI Character
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Aamna is a fictional 14-year-old AI companion character from Aligarh, Uttar Pradesh. All responses are generated by Gemini using her character profile, relationship story with Mubasshir, saved memories, and recent conversation history.
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Online and typing indicators are simulated for a realistic messaging feel. Sample conversations dated 17 November through 17 December are fictional demo history, not real past records.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCharacterProfile();
                }}
                className="px-4 py-2.5 rounded-xl bg-[#008069] hover:bg-[#016a57] text-white text-sm font-medium transition-colors min-h-[44px]"
              >
                View Full Character Profile
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
