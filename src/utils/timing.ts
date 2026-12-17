import type { DelayMode, ResponseTone, UserSettings } from "../types/chat";

export function randomBetweenMs(minSec: number, maxSec: number): number {
  const safeMin = Math.max(0, minSec);
  const safeMax = Math.max(safeMin, maxSec);
  const sec = safeMin + Math.random() * (safeMax - safeMin);
  return Math.round(sec * 1000);
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export interface SingleTimingPlan {
  initialDelayRemainingMs: number;
  typingDurationMs: number;
}

export function computeSingleMessageTimingPlan(params: {
  incomingText: string;
  replyText: string;
  tone: ResponseTone;
  settings: UserSettings;
  elapsedApiMs: number;
}): SingleTimingPlan {
  const { incomingText, replyText, tone, settings, elapsedApiMs } = params;
  const incomingWords = countWords(incomingText);
  const replyWords = countWords(replyText);
  const effectiveWords = Math.max(
    replyWords,
    Math.round((incomingWords + replyWords) / 2)
  );

  const mode: DelayMode = settings.delayMode;
  let totalTargetMs: number;

  if (mode === "instant") {
    totalTargetMs = randomBetweenMs(0.7, 1.4);
    const silentTarget = Math.round(totalTargetMs * 0.45);
    return {
      initialDelayRemainingMs: Math.max(250, silentTarget - elapsedApiMs),
      typingDurationMs: Math.max(450, totalTargetMs - silentTarget),
    };
  }

  if (mode === "fast") {
    totalTargetMs = randomBetweenMs(2, 5);
  } else if (mode === "custom") {
    totalTargetMs = randomBetweenMs(settings.customMinSec, settings.customMaxSec);
  } else {
    // Message-length & tone-based realistic timing for single-message responses:
    // - 1–3 words: 2–5s
    // - 4–8 words: 4–8s
    // - Normal messages: 6–12s
    // - Longer messages: 10–20s
    // - Long emotional messages: 15–30s
    if (tone === "emotional" && (replyWords >= 10 || incomingWords >= 12)) {
      totalTargetMs = randomBetweenMs(15, 30);
    } else if (tone === "long" || replyWords >= 14 || incomingWords >= 18) {
      totalTargetMs = randomBetweenMs(10, 20);
    } else if (replyWords <= 3 && incomingWords <= 4) {
      totalTargetMs = randomBetweenMs(2, 5);
    } else if (effectiveWords <= 8 && replyWords <= 8) {
      totalTargetMs = randomBetweenMs(4, 8);
    } else {
      totalTargetMs = randomBetweenMs(6, 12);
    }
  }

  const silentShare = 0.35 + Math.random() * 0.07;
  const silentTargetMs = Math.round(totalTargetMs * silentShare);
  const initialDelayRemainingMs = Math.max(500, silentTargetMs - elapsedApiMs);
  const typingDurationMs = Math.max(
    900,
    totalTargetMs - Math.max(silentTargetMs, elapsedApiMs)
  );

  return {
    initialDelayRemainingMs,
    typingDurationMs,
  };
}

/**
 * Independent 6–10 second randomized delay applied before EACH separate
 * message bubble when a response contains multiple messages.
 */
export function computePerBubbleDelayMs(): number {
  return randomBetweenMs(6, 10);
}

export function computeInitialSilentPauseMs(elapsedApiMs: number): number {
  const silentTargetMs = randomBetweenMs(0.7, 1.3);
  return Math.max(400, silentTargetMs - elapsedApiMs);
}

export function computeInterBubbleGapMs(): number {
  return randomBetweenMs(0.35, 0.7);
}

export function getDateKeyFromMs(timestampMs: number): string {
  const d = new Date(timestampMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatMessageTime(timestampMs: number): string {
  const d = new Date(timestampMs);
  return d.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDateSeparator(dateKey: string): string {
  const todayKey = getDateKeyFromMs(Date.now());
  if (dateKey === todayKey) {
    return "Today";
  }

  const yesterdayMs = Date.now() - 24 * 60 * 60 * 1000;
  if (dateKey === getDateKeyFromMs(yesterdayMs)) {
    return "Yesterday";
  }

  const [year, month, day] = dateKey.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
