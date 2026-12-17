export type MessageSender = "user" | "aamna";
export type MessageStatus = "sent" | "delivered" | "read";
export type DelayMode = "realistic" | "fast" | "instant" | "custom";
export type ResponseTone = "short" | "normal" | "long" | "emotional";
export type MemoryCategory =
  | "user_detail"
  | "character_fact"
  | "preference"
  | "conversation_note";

export interface ChatMessage {
  id: string;
  sender: MessageSender;
  text: string;
  timestampMs: number;
  dateKey: string;
  status: MessageStatus;
  isSample?: boolean;
}

export interface MemoryItem {
  id: string;
  fact: string;
  category: MemoryCategory;
  source: "auto" | "manual";
  createdAtMs: number;
}

export interface UserSettings {
  userName: string;
  delayMode: DelayMode;
  customMinSec: number;
  customMaxSec: number;
  personalityInstructions: string;
  showSampleHistory: boolean;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  userName: "Mubasshir",
  delayMode: "realistic",
  customMinSec: 10,
  customMaxSec: 30,
  personalityInstructions: "",
  showSampleHistory: true,
};
