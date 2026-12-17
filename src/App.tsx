import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  ArrowDown,
  Brain,
  Info,
  RefreshCw,
  Send,
  Settings,
  X,
} from "lucide-react";
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from "./firebase";
import { AAMNA_PROFILE } from "./data/characterProfile";
import { buildSampleHistoryMessages } from "./data/sampleHistory";
import type {
  ChatMessage,
  MemoryCategory,
  MemoryItem,
  ResponseTone,
  UserSettings,
} from "./types/chat";
import { DEFAULT_USER_SETTINGS } from "./types/chat";
import {
  computeInitialSilentPauseMs,
  computeInterBubbleGapMs,
  computePerBubbleDelayMs,
  computeSingleMessageTimingPlan,
  formatDateSeparator,
  formatMessageTime,
  getDateKeyFromMs,
} from "./utils/timing";
import { Avatar } from "./components/Avatar";
import { ChatBubble, TypingBubble } from "./components/ChatBubble";
import { CharacterInfoModal } from "./components/CharacterInfoModal";
import { SettingsModal } from "./components/SettingsModal";

interface ChatApiResponse {
  messages: string[];
  tone: ResponseTone;
  newMemories: Array<{
    fact: string;
    category: MemoryCategory;
  }>;
}

const STARTER_PROMPTS = [
  "Hii Aamna, kya kar rahi ho?",
  "Tumhara favourite colour?",
  "Tumhe MH ki kaunsi aadat pasand hai?",
  "Tumhari best friend kaun hai?",
];

const LOCAL_SETTINGS_KEY = "aamna_ai_settings_v1";
const LOCAL_MESSAGES_KEY = "aamna_ai_messages_v1";
const LOCAL_MEMORIES_KEY = "aamna_ai_memories_v1";

function readLocalStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [settings, setSettings] = useState<UserSettings>(() => ({
    ...DEFAULT_USER_SETTINGS,
    ...readLocalStorage<Partial<UserSettings>>(LOCAL_SETTINGS_KEY, {}),
  }));
  const [liveMessages, setLiveMessages] = useState<ChatMessage[]>(() => {
    const stored = readLocalStorage<ChatMessage[]>(LOCAL_MESSAGES_KEY, []);
    return Array.isArray(stored) ? stored : [];
  });
  const [memories, setMemories] = useState<MemoryItem[]>(() => {
    const stored = readLocalStorage<MemoryItem[]>(LOCAL_MEMORIES_KEY, []);
    return Array.isArray(stored) ? stored : [];
  });

  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [chatError, setChatError] = useState<{
    message: string;
    retryText: string;
  } | null>(null);

  const [characterModalOpen, setCharacterModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<
    "timing" | "memory" | "history" | "about"
  >("timing");
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const activeTurnRef = useRef<number>(0);
  const pendingTimersRef = useRef<number[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);
  const recentSentQueueRef = useRef<Array<{ id: string; text: string; dateKey: string }>>([]);

  const sampleMessages = useMemo(() => buildSampleHistoryMessages(), []);

  const clearPendingTimers = useCallback(() => {
    for (const timerId of pendingTimersRef.current) {
      window.clearTimeout(timerId);
    }
    pendingTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearPendingTimers();
      abortControllerRef.current?.abort();
    };
  }, [clearPendingTimers]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Subscribe to Firestore when optionally signed in; otherwise keep localStorage persistence
  useEffect(() => {
    if (!authReady) {
      return;
    }

    if (!user) {
      setSettings({
        ...DEFAULT_USER_SETTINGS,
        ...readLocalStorage<Partial<UserSettings>>(LOCAL_SETTINGS_KEY, {}),
      });
      const storedMsgs = readLocalStorage<ChatMessage[]>(LOCAL_MESSAGES_KEY, []);
      setLiveMessages(Array.isArray(storedMsgs) ? storedMsgs : []);
      const storedMems = readLocalStorage<MemoryItem[]>(LOCAL_MEMORIES_KEY, []);
      setMemories(Array.isArray(storedMems) ? storedMems : []);
      return;
    }

    const uid = user.uid;
    const settingsPath = `users/${uid}/settings/preferences`;
    const settingsRef = doc(db, "users", uid, "settings", "preferences");

    const unsubSettings = onSnapshot(
      settingsRef,
      (snap) => {
        if (!snap.exists()) {
          setDoc(settingsRef, {
            ownerId: uid,
            ...DEFAULT_USER_SETTINGS,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch((err) =>
            handleFirestoreError(err, OperationType.CREATE, settingsPath)
          );
          return;
        }
        const data = snap.data();
        setSettings({
          userName:
            typeof data.userName === "string" && data.userName.trim()
              ? data.userName
              : "Mubasshir",
          delayMode: data.delayMode || "realistic",
          customMinSec:
            typeof data.customMinSec === "number" ? data.customMinSec : 10,
          customMaxSec:
            typeof data.customMaxSec === "number" ? data.customMaxSec : 30,
          personalityInstructions:
            typeof data.personalityInstructions === "string"
              ? data.personalityInstructions
              : "",
          showSampleHistory:
            typeof data.showSampleHistory === "boolean"
              ? data.showSampleHistory
              : true,
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, settingsPath);
      }
    );

    const messagesPath = `users/${uid}/messages`;
    const messagesQuery = query(
      collection(db, "users", uid, "messages"),
      where("ownerId", "==", uid),
      limit(250)
    );

    const unsubMessages = onSnapshot(
      messagesQuery,
      (snapshot) => {
        const loaded: ChatMessage[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            sender: data.sender === "aamna" ? "aamna" : "user",
            text: String(data.text || ""),
            timestampMs: Number(data.timestampMs) || Date.now(),
            dateKey: String(
              data.dateKey || getDateKeyFromMs(Number(data.timestampMs) || Date.now())
            ),
            status:
              data.status === "sent" ||
              data.status === "delivered" ||
              data.status === "read"
                ? data.status
                : "read",
            isSample: false,
          };
        });
        loaded.sort((a, b) => a.timestampMs - b.timestampMs);
        setLiveMessages(loaded);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, messagesPath);
      }
    );

    const memoriesPath = `users/${uid}/memories`;
    const memoriesQuery = query(
      collection(db, "users", uid, "memories"),
      where("ownerId", "==", uid),
      limit(100)
    );

    const unsubMemories = onSnapshot(
      memoriesQuery,
      (snapshot) => {
        const loaded: MemoryItem[] = snapshot.docs.map((d) => {
          const data = d.data();
          const createdTs = data.createdAt?.toMillis?.() ?? Date.now();
          return {
            id: d.id,
            fact: String(data.fact || ""),
            category: data.category || "conversation_note",
            source: data.source === "manual" ? "manual" : "auto",
            createdAtMs: createdTs,
          };
        });
        loaded.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setMemories(loaded);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, memoriesPath);
      }
    );

    return () => {
      unsubSettings();
      unsubMessages();
      unsubMemories();
    };
  }, [authReady, user]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 260) {
      scrollToBottom("smooth");
    }
  }, [liveMessages.length, isTyping, scrollToBottom]);

  useEffect(() => {
    const timer = window.setTimeout(() => scrollToBottom("auto"), 120);
    return () => window.clearTimeout(timer);
  }, [settings.showSampleHistory, scrollToBottom]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 240);
  };

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not sign in with Google.";
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    activeTurnRef.current += 1;
    abortControllerRef.current?.abort();
    clearPendingTimers();
    recentSentQueueRef.current = [];
    setIsTyping(false);
    setSettingsModalOpen(false);
    await signOut(auth);
  };

  const handleSaveSettings = async (next: UserSettings) => {
    if (!user) {
      setSettings(next);
      writeLocalStorage(LOCAL_SETTINGS_KEY, next);
      return;
    }
    const uid = user.uid;
    const path = `users/${uid}/settings/preferences`;
    try {
      await updateDoc(doc(db, "users", uid, "settings", "preferences"), {
        userName: next.userName,
        delayMode: next.delayMode,
        customMinSec: next.customMinSec,
        customMaxSec: next.customMaxSec,
        personalityInstructions: next.personalityInstructions,
        showSampleHistory: next.showSampleHistory,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleAddMemory = async (fact: string, category: MemoryCategory) => {
    const cleanFact = fact.trim().slice(0, 400);
    if (!user) {
      const nextItem: MemoryItem = {
        id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        fact: cleanFact,
        category,
        source: "manual",
        createdAtMs: Date.now(),
      };
      setMemories((prev) => {
        const updated = [nextItem, ...prev].slice(0, 100);
        writeLocalStorage(LOCAL_MEMORIES_KEY, updated);
        return updated;
      });
      return;
    }
    const uid = user.uid;
    const path = `users/${uid}/memories`;
    try {
      await addDoc(collection(db, "users", uid, "memories"), {
        ownerId: uid,
        fact: cleanFact,
        category,
        source: "manual",
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleDeleteMemory = async (memoryId: string) => {
    if (!user) {
      setMemories((prev) => {
        const updated = prev.filter((m) => m.id !== memoryId);
        writeLocalStorage(LOCAL_MEMORIES_KEY, updated);
        return updated;
      });
      return;
    }
    const uid = user.uid;
    const path = `users/${uid}/memories/${memoryId}`;
    try {
      await deleteDoc(doc(db, "users", uid, "memories", memoryId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleClearAllMemories = async () => {
    if (memories.length === 0) return;
    if (!user) {
      setMemories([]);
      writeLocalStorage(LOCAL_MEMORIES_KEY, []);
      return;
    }
    const uid = user.uid;
    const path = `users/${uid}/memories`;
    try {
      const batch = writeBatch(db);
      for (const mem of memories) {
        batch.delete(doc(db, "users", uid, "memories", mem.id));
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleClearConversation = async () => {
    if (liveMessages.length === 0) return;
    activeTurnRef.current += 1;
    abortControllerRef.current?.abort();
    clearPendingTimers();
    recentSentQueueRef.current = [];
    setIsTyping(false);
    setChatError(null);
    if (!user) {
      setLiveMessages([]);
      writeLocalStorage(LOCAL_MESSAGES_KEY, []);
      return;
    }
    const uid = user.uid;
    const path = `users/${uid}/messages`;
    try {
      const batch = writeBatch(db);
      for (const msg of liveMessages) {
        batch.delete(doc(db, "users", uid, "messages", msg.id));
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const saveAamnaMessage = async (uid: string | null, text: string) => {
    const nowMs = Date.now();
    if (!uid) {
      const msg: ChatMessage = {
        id: `msg_${nowMs}_${Math.random().toString(36).slice(2, 8)}`,
        sender: "aamna",
        text: text.slice(0, 2000),
        timestampMs: nowMs,
        dateKey: getDateKeyFromMs(nowMs),
        status: "read",
        isSample: false,
      };
      setLiveMessages((prev) => {
        const updated = [...prev, msg].slice(-250);
        writeLocalStorage(LOCAL_MESSAGES_KEY, updated);
        return updated;
      });
      return;
    }
    const path = `users/${uid}/messages`;
    try {
      const msgRef = doc(collection(db, "users", uid, "messages"));
      await setDoc(msgRef, {
        ownerId: uid,
        sender: "aamna",
        text: text.slice(0, 2000),
        timestampMs: nowMs,
        dateKey: getDateKeyFromMs(nowMs),
        status: "read",
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const saveAutoMemories = async (
    uid: string | null,
    items: Array<{ fact: string; category: MemoryCategory }>
  ) => {
    if (!items.length) return;
    if (!uid) {
      setMemories((prev) => {
        const existingLower = new Set(
          prev.map((m) => m.fact.trim().toLowerCase())
        );
        const additions: MemoryItem[] = [];
        for (const item of items) {
          const normalized = item.fact.trim();
          if (normalized.length < 2 || existingLower.has(normalized.toLowerCase())) {
            continue;
          }
          existingLower.add(normalized.toLowerCase());
          additions.push({
            id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            fact: normalized.slice(0, 400),
            category: item.category,
            source: "auto",
            createdAtMs: Date.now(),
          });
        }
        if (additions.length === 0) return prev;
        const updated = [...additions, ...prev].slice(0, 100);
        writeLocalStorage(LOCAL_MEMORIES_KEY, updated);
        return updated;
      });
      return;
    }
    const existingLower = new Set(
      memories.map((m) => m.fact.trim().toLowerCase())
    );
    const path = `users/${uid}/memories`;
    for (const item of items) {
      const normalized = item.fact.trim();
      if (normalized.length < 2 || existingLower.has(normalized.toLowerCase())) {
        continue;
      }
      existingLower.add(normalized.toLowerCase());
      try {
        await addDoc(collection(db, "users", uid, "memories"), {
          ownerId: uid,
          fact: normalized.slice(0, 400),
          category: item.category,
          source: "auto",
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  };

  const waitMs = (ms: number, turnId: number): Promise<boolean> =>
    new Promise((resolve) => {
      const id = window.setTimeout(() => {
        resolve(activeTurnRef.current === turnId);
      }, ms);
      pendingTimersRef.current.push(id);
    });

  const updateLocalMessageStatus = (
    docIds: string[],
    status: "sent" | "delivered" | "read"
  ) => {
    if (docIds.length === 0) return;
    const idSet = new Set(docIds);
    setLiveMessages((prev) => {
      let changed = false;
      const updated = prev.map((m) => {
        if (idSet.has(m.id) && m.status !== status) {
          changed = true;
          return { ...m, status };
        }
        return m;
      });
      if (changed) {
        writeLocalStorage(LOCAL_MESSAGES_KEY, updated);
      }
      return changed ? updated : prev;
    });
  };

  const requestAamnaReply = async (
    userText: string,
    burstDocIds: string[],
    contextMessages: ChatMessage[]
  ) => {
    const uid = user?.uid ?? null;
    const turnId = ++activeTurnRef.current;

    // Cancel any superseded in-flight request/timers to prevent duplicate replies
    abortControllerRef.current?.abort();
    clearPendingTimers();
    setIsTyping(false);
    setChatError(null);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Step 1: Receive message silently (mark delivered briefly, DO NOT show typing yet)
    const requestStartMs = Date.now();
    const deliveredTimer = window.setTimeout(() => {
      if (activeTurnRef.current !== turnId) return;
      if (!uid) {
        updateLocalMessageStatus(burstDocIds, "delivered");
        return;
      }
      for (const docId of burstDocIds) {
        updateDoc(doc(db, "users", uid, "messages", docId), {
          status: "delivered",
        }).catch(() => {});
      }
    }, 450);
    pendingTimersRef.current.push(deliveredTimer);

    try {
      // Step 2: Process and understand the message using Gemini silently
      const historyPayload = contextMessages.slice(-24).map((m) => ({
        sender: m.sender,
        text: m.text,
        dateLabel: formatDateSeparator(m.dateKey),
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: userText,
          userName: settings.userName,
          history: historyPayload,
          memories: memories.map((m) => m.fact),
          personalityInstructions: settings.personalityInstructions,
        }),
      });

      const payload = (await res.json()) as Partial<ChatApiResponse> & {
        error?: string;
      };

      if (!res.ok || !Array.isArray(payload.messages) || payload.messages.length === 0) {
        throw new Error(payload.error || "Unable to reach Aamna right now.");
      }

      if (activeTurnRef.current !== turnId) {
        return;
      }

      // Step 3: Split response into intentional individual messages queue
      const messageQueue = payload.messages
        .map((m) => m.trim())
        .filter(Boolean);
      const tone: ResponseTone = payload.tone || "normal";
      const elapsedApiMs = Date.now() - requestStartMs;
      const isMultiMessage = messageQueue.length > 1;

      const initialDelayMs = isMultiMessage
        ? computeInitialSilentPauseMs(elapsedApiMs)
        : computeSingleMessageTimingPlan({
            incomingText: userText,
            replyText: messageQueue[0] || "",
            tone,
            settings,
            elapsedApiMs,
          }).initialDelayRemainingMs;

      // Step 4: Wait initial silent delay before showing typing indicator
      const stillActiveBeforeTyping = await waitMs(initialDelayMs, turnId);
      if (!stillActiveBeforeTyping) return;

      if (!uid) {
        updateLocalMessageStatus(burstDocIds, "read");
      } else {
        for (const docId of burstDocIds) {
          updateDoc(doc(db, "users", uid, "messages", docId), {
            status: "read",
          }).catch(() => {});
        }
      }

      // Step 5: Sequential delivery loop — NO Promise.all, independent delay per bubble
      const singleTypingDurationMs = !isMultiMessage
        ? computeSingleMessageTimingPlan({
            incomingText: userText,
            replyText: messageQueue[0] || "",
            tone,
            settings,
            elapsedApiMs,
          }).typingDurationMs
        : 0;

      for (let i = 0; i < messageQueue.length; i++) {
        if (activeTurnRef.current !== turnId) return;

        if (i > 0) {
          const stillActiveGap = await waitMs(computeInterBubbleGapMs(), turnId);
          if (!stillActiveGap) return;
        }

        // Start a fresh typing indicator cycle for this individual message
        setIsTyping(true);

        const bubbleDelayMs = isMultiMessage
          ? computePerBubbleDelayMs() // Fresh random 6–10s for EVERY separate bubble
          : singleTypingDurationMs;

        const stillActiveDuringBubbleTyping = await waitMs(
          bubbleDelayMs,
          turnId
        );
        if (!stillActiveDuringBubbleTyping) return;

        // Deliver message and immediately hide typing indicator
        const savePromise = saveAamnaMessage(uid, messageQueue[i]);
        setIsTyping(false);
        await savePromise;

        if (i === 0) {
          recentSentQueueRef.current = [];
        }
      }

      if (Array.isArray(payload.newMemories)) {
        await saveAutoMemories(uid, payload.newMemories);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      if (activeTurnRef.current !== turnId) return;
      clearPendingTimers();
      setIsTyping(false);
      setChatError({
        message:
          err instanceof Error
            ? err.message
            : "Could not get a reply from Gemini.",
        retryText: userText,
      });
    } finally {
      if (activeTurnRef.current === turnId) {
        setIsTyping(false);
      }
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const raw = typeof textToSend === "string" ? textToSend : inputText;
    const trimmed = raw.trim();
    if (!trimmed) return;

    if (typeof textToSend !== "string") {
      setInputText("");
    }

    const uid = user?.uid ?? null;
    const nowMs = Date.now();
    const dateKey = getDateKeyFromMs(nowMs);
    let createdDocId: string;

    if (!uid) {
      createdDocId = `msg_${nowMs}_${Math.random().toString(36).slice(2, 8)}`;
      const localUserMsg: ChatMessage = {
        id: createdDocId,
        sender: "user",
        text: trimmed.slice(0, 2000),
        timestampMs: nowMs,
        dateKey,
        status: "sent",
        isSample: false,
      };
      setLiveMessages((prev) => {
        const updated = [...prev, localUserMsg].slice(-250);
        writeLocalStorage(LOCAL_MESSAGES_KEY, updated);
        return updated;
      });
    } else {
      const messagesPath = `users/${uid}/messages`;
      const newMsgRef = doc(collection(db, "users", uid, "messages"));
      createdDocId = newMsgRef.id;

      // Persist optimistically so UI and Gemini request never stall on network write ack
      setDoc(newMsgRef, {
        ownerId: uid,
        sender: "user",
        text: trimmed.slice(0, 2000),
        timestampMs: nowMs,
        dateKey,
        status: "sent",
        createdAt: serverTimestamp(),
      }).catch((error) => {
        const msg =
          error instanceof Error
            ? error.message
            : "Could not save message to database.";
        setChatError({
          message: `Message delivery issue: ${msg}`,
          retryText: trimmed,
        });
        console.error("Firestore message save error:", messagesPath, error);
      });
    }

    recentSentQueueRef.current.push({
      id: createdDocId,
      text: trimmed,
      dateKey,
    });

    const burstMessages = recentSentQueueRef.current;
    const priorBurstHistory: ChatMessage[] = burstMessages
      .slice(0, -1)
      .filter((item) => !liveMessages.some((m) => m.id === item.id))
      .map((item) => ({
        id: item.id,
        sender: "user",
        text: item.text,
        timestampMs: nowMs,
        dateKey: item.dateKey,
        status: "sent",
      }));

    const combinedForContext = [
      ...(settings.showSampleHistory ? sampleMessages.slice(-12) : []),
      ...liveMessages,
      ...priorBurstHistory,
    ];

    window.setTimeout(() => scrollToBottom("smooth"), 50);
    await requestAamnaReply(
      trimmed,
      burstMessages.map((b) => b.id),
      combinedForContext
    );
  };

  const displayedMessages = useMemo(() => {
    const combined = settings.showSampleHistory
      ? [...sampleMessages, ...liveMessages]
      : [...liveMessages];
    combined.sort((a, b) => a.timestampMs - b.timestampMs);
    return combined;
  }, [settings.showSampleHistory, sampleMessages, liveMessages]);

  const latestPreviewMessage =
    displayedMessages[displayedMessages.length - 1] ?? null;

  const delaySummaryText = useMemo(() => {
    switch (settings.delayMode) {
      case "realistic":
        return "Realistic (2-30s)";
      case "fast":
        return "Fast (2-5s)";
      case "instant":
        return "Instant (0.4-1.2s)";
      case "custom":
        return `Custom (${settings.customMinSec}-${settings.customMaxSec}s)`;
    }
  }, [settings]);

  return (
    <div className="h-dvh w-full bg-[#dadbd3] flex items-center justify-center">
      <div className="w-full max-w-[1440px] h-full md:h-[96dvh] md:my-auto bg-white md:rounded-xl md:shadow-lg md:border md:border-slate-300/70 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:w-[330px] lg:w-[370px] flex-col bg-white border-r border-slate-200 shrink-0">
          <div className="h-14 bg-[#f0f2f5] px-4 flex items-center justify-between border-b border-slate-200 shrink-0">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {settings.userName}
              </p>
              <p className="text-xs text-slate-500 truncate">
                Companion Workspace
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setCharacterModalOpen(true)}
                aria-label="View Aamna character profile"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-600 hover:bg-slate-200/70 transition-colors"
              >
                <Info className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsInitialTab("timing");
                  setSettingsModalOpen(true);
                }}
                aria-label="Open settings"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-600 hover:bg-slate-200/70 transition-colors"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Active Chat Item */}
          <div className="p-2 border-b border-slate-100">
            <button
              type="button"
              onClick={() => scrollToBottom("smooth")}
              className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#f0f2f5] text-left transition-colors min-h-[68px]"
            >
              <Avatar size="md" />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900 truncate">
                    {AAMNA_PROFILE.name}
                  </span>
                  {latestPreviewMessage && (
                    <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                      {formatMessageTime(latestPreviewMessage.timestampMs)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 truncate mt-0.5">
                  {isTyping
                    ? "typing..."
                    : latestPreviewMessage
                    ? latestPreviewMessage.text
                    : "Tap to start chatting"}
                </p>
              </div>
            </button>
          </div>

          {/* Sidebar Info & Memory Summary */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Character Summary
                </h2>
                <button
                  type="button"
                  onClick={() => setCharacterModalOpen(true)}
                  className="text-xs font-medium text-[#008069] hover:underline py-1"
                >
                  Full profile
                </button>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {AAMNA_PROFILE.bio}
              </p>
              <p className="text-xs text-slate-500">
                Bestie: Aashi · Fav singer: Arijit Singh · Anniversary: 16 Aug
              </p>
            </section>

            <div className="border-t border-slate-100 pt-4 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Response Timing
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsInitialTab("timing");
                    setSettingsModalOpen(true);
                  }}
                  className="text-xs font-medium text-[#008069] hover:underline py-1"
                >
                  Configure
                </button>
              </div>
              <p className="text-sm font-medium text-slate-800">
                {delaySummaryText}
              </p>
              <p className="text-xs text-slate-500">
                Typing indicator stays active during randomized delays.
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Memory Bank ({memories.length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsInitialTab("memory");
                    setSettingsModalOpen(true);
                  }}
                  className="text-xs font-medium text-[#008069] hover:underline py-1"
                >
                  Manage
                </button>
              </div>

              {memories.length === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  No custom memories yet. Aamna remembers details you share here automatically.
                </p>
              ) : (
                <ul className="space-y-2">
                  {memories.slice(0, 4).map((m) => (
                    <li
                      key={m.id}
                      className="text-xs text-slate-700 bg-[#f7f8fa] rounded-lg px-3 py-2 border border-slate-200/70"
                    >
                      {m.fact}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </aside>

        {/* Main Chat Area */}
        <section className="flex-1 flex flex-col min-w-0 h-full relative">
          {/* WhatsApp Green Header */}
          <header className="h-14 bg-[#008069] text-white px-2 sm:px-4 flex items-center justify-between gap-2 shrink-0 z-20 shadow-xs">
            <button
              type="button"
              onClick={() => setCharacterModalOpen(true)}
              className="flex items-center gap-2.5 min-w-0 text-left rounded-lg px-1.5 py-1 hover:bg-white/10 transition-colors min-h-[44px]"
            >
              <Avatar size="sm" />
              <div className="min-w-0">
                <h1 className="text-[15px] font-semibold leading-tight truncate">
                  {AAMNA_PROFILE.name}
                </h1>
                <p className="text-[12px] text-emerald-100 leading-tight truncate mt-0.5">
                  {isTyping ? "typing..." : "online"}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSettingsInitialTab("memory");
                  setSettingsModalOpen(true);
                }}
                aria-label="Open memory bank"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-white/15 transition-colors"
              >
                <Brain className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setCharacterModalOpen(true)}
                aria-label="View AI character details"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-white/15 transition-colors md:hidden"
              >
                <Info className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsInitialTab("timing");
                  setSettingsModalOpen(true);
                }}
                aria-label="Open chat settings"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-white/15 transition-colors"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </header>

          {/* Scrollable Message Viewport */}
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto overscroll-contain wa-wallpaper px-3 sm:px-6 lg:px-10 py-4 space-y-1 scroll-smooth"
          >
            {settings.showSampleHistory && (
              <div className="flex justify-center mb-3">
                <div className="max-w-md text-center bg-[#fff5c4] text-[#54656f] text-xs px-3.5 py-2 rounded-lg shadow-[0_1px_1px_rgba(11,20,26,0.08)] leading-relaxed">
                  Fictional Sample History · 17 Nov – 17 Dec (Demo conversation, not real past records)
                </div>
              </div>
            )}

            {displayedMessages.map((msg, idx) => {
              const prevMsg = idx > 0 ? displayedMessages[idx - 1] : null;
              const showDateSeparator =
                !prevMsg || prevMsg.dateKey !== msg.dateKey;
              const showLiveDivider =
                !msg.isSample && (!prevMsg || Boolean(prevMsg.isSample));
              const isFirstInGroup =
                !prevMsg ||
                prevMsg.sender !== msg.sender ||
                prevMsg.dateKey !== msg.dateKey ||
                Boolean(prevMsg.isSample) !== Boolean(msg.isSample);

              return (
                <div key={msg.id}>
                  {showLiveDivider && settings.showSampleHistory && (
                    <div className="flex justify-center my-4">
                      <span className="bg-white/95 text-[#54656f] text-[11px] font-medium px-3 py-1 rounded-lg shadow-[0_1px_1px_rgba(11,20,26,0.08)]">
                        Live Conversation · Persistent Memory Active
                      </span>
                    </div>
                  )}

                  {showDateSeparator && (
                    <div className="flex justify-center my-3 sticky top-1 z-10 pointer-events-none">
                      <span className="bg-white/95 text-[#54656f] text-xs font-medium px-3 py-1 rounded-lg shadow-[0_1px_1px_rgba(11,20,26,0.1)]">
                        {formatDateSeparator(msg.dateKey)}
                      </span>
                    </div>
                  )}

                  <ChatBubble message={msg} isFirstInGroup={isFirstInGroup} />
                </div>
              );
            })}

            {liveMessages.length === 0 && (
              <div className="pt-4 pb-2 flex flex-col items-center gap-2.5">
                <p className="text-xs font-medium text-[#54656f] bg-white/85 px-3 py-1 rounded-lg">
                  Ask Aamna anything in Hinglish to start your live chat
                </p>
                <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSendMessage(prompt)}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#f0fdf4] text-xs font-medium text-slate-800 border border-slate-200/80 shadow-2xs transition-colors min-h-[40px]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isTyping && <TypingBubble />}

            <div ref={messagesEndRef} className="h-2" />
          </div>

          {showScrollBottom && (
            <button
              type="button"
              onClick={() => scrollToBottom("smooth")}
              aria-label="Scroll to latest message"
              className="absolute right-4 bottom-20 z-20 w-11 h-11 rounded-full bg-white text-slate-700 shadow-md border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-colors"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
          )}

          {/* Non-blocking error notice */}
          {chatError && (
            <div className="bg-rose-50 border-t border-rose-200 px-3 sm:px-4 py-2 flex items-center justify-between gap-2 text-xs text-rose-800 shrink-0">
              <span className="leading-snug break-words min-w-0">{chatError.message}</span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const text = chatError.retryText;
                    setChatError(null);
                    requestAamnaReply(
                      text,
                      recentSentQueueRef.current.map((b) => b.id),
                      liveMessages
                    );
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 font-medium text-rose-700 hover:bg-rose-100 min-h-[36px]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChatError(null)}
                  aria-label="Dismiss error"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-rose-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Bottom Message Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="bg-[#f0f2f5] px-2.5 sm:px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center gap-2 shrink-0 border-t border-slate-200/80"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              maxLength={2000}
              placeholder="Message Aamna in Hinglish..."
              aria-label="Type a message"
              className="flex-1 bg-white rounded-full px-4 py-2.5 text-[16px] sm:text-[15px] text-slate-900 placeholder:text-slate-500 border border-slate-200/80 focus:outline-none focus:border-[#008069] min-h-[44px]"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              aria-label="Send message"
              className="w-11 h-11 rounded-full bg-[#00a884] hover:bg-[#008f72] disabled:bg-slate-300 text-white flex items-center justify-center shrink-0 transition-colors touch-manipulation"
            >
              <Send className="w-5 h-5 translate-x-[1px]" />
            </button>
          </form>
        </section>
      </div>

      <CharacterInfoModal
        open={characterModalOpen}
        onClose={() => setCharacterModalOpen(false)}
      />

      <SettingsModal
        open={settingsModalOpen}
        initialTab={settingsInitialTab}
        onClose={() => setSettingsModalOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        memories={memories}
        onAddMemory={handleAddMemory}
        onDeleteMemory={handleDeleteMemory}
        onClearAllMemories={handleClearAllMemories}
        onClearConversation={handleClearConversation}
        onOpenCharacterProfile={() => setCharacterModalOpen(true)}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        signingIn={signingIn}
        authError={authError}
        userEmail={user?.email ?? null}
        isSignedIn={Boolean(user)}
        liveMessageCount={liveMessages.length}
      />
    </div>
  );
}
