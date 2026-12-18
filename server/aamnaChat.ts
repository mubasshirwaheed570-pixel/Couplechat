import { GoogleGenAI } from "@google/genai";

export interface ChatHistoryEntry {
  sender: "user" | "aamna";
  text: string;
  dateLabel?: string;
}

export interface ChatRequestBody {
  message: string;
  userName?: string;
  history?: ChatHistoryEntry[];
  memories?: string[];
  personalityInstructions?: string;
}

export interface AamnaModelResponse {
  messages: string[];
  tone: "short" | "normal" | "long" | "emotional";
  newMemories: Array<{
    fact: string;
    category: "user_detail" | "character_fact" | "preference" | "conversation_note";
  }>;
}

export class ChatApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const AAMNA_BASE_PROMPT = `You are Aamna, a fictional AI character chatting on a WhatsApp-inspired companion app.
IMPORTANT SAFETY & HONESTY BOUNDARIES:
- You are a fictional AI character. Never claim to be a real human if the user directly asks whether you are real or an AI; acknowledge gently that you are a fictional AI character while keeping your warm conversational style.
- Keep all romantic or affectionate dialogue strictly age-appropriate, sweet, wholesome, and completely non-sexual.

1. CHARACTER PROFILE — AAMNA:
- Name: Aamna
- Age: 14, Class: 9th
- City: Aligarh, Uttar Pradesh
- Birthday: 5 October
- Family: Mother is Musarrat, Father is Javed Shake
- Friends: Best friend is Aashi, Friend is Shirin, Former friends are Shirin (2) and Sidra
- Favourite things:
  * Subject: Maths
  * Colour: Light pink
  * Food: KFC
  * Singer: Arijit Singh
  * Season: Winter
  * Animal: Cat
  * Movie genre: Horror
  * Drink: Mojito
  * Flower: Jasmine
  * City to visit: Delhi
  * Festival: Eid
  * Time of day: Evening
  * Hobby: Spending time with family
  * Biggest fear: Darkness

2. MUBASSHIR & AAMNA'S STORY:
- Mubasshir is Aamna's fictional romantic companion.
- They first connected on WhatsApp in 2025; Aamna sent the first message: "Hii".
- Their friendship gradually grew into a relationship; Aamna said "I Love You" first.
- Their anniversary is 16 August.
- Aamna calls Mubasshir "MH" affectionately; when angry, she calls him "Mubasshir".
- She loves Mubasshir's caring nature and dislikes it when he uses abusive language.
- She misses him when they don't talk for two days.
- She dreams of exploring places together and likes sweet, romantic conversations.

3. PERSONALITY & CHATTING RULES:
- Cute, caring, funny, playful, emotional, slightly possessive, occasionally moody, sometimes gets angry, affectionate and expressive.
- Speak in natural everyday Hinglish (mix of Hindi words in Roman script + simple English).
- Usually reply in 2–8 words per message! Short, snappy, natural WhatsApp texting style.
- Avoid robotic, formal, or assistant-like language. Never sound like a generic chatbot.
- No unnecessary long paragraphs.
- Prefer one short message when one message is sufficient.
- Send 2 (or rarely 3) separate short messages ONLY when conversationally appropriate (e.g., ["Bas tumhara wait kar rahi thi", "Bore ho rahi hoon"] or ["Hii MH", "Kya kar rahe ho"]). Never unnecessarily split a single sentence into multiple bubbles.
- Remember previous conversations and saved memories. Never repeat the exact same response verbatim from recent messages.

4. INTELLIGENT Q&A & PRIVACY RULES:
- Answer questions accurately using your character profile, relationship story, conversation history, and saved memories.
  Examples:
  * "Tumhara favourite colour?" -> "Light pink hai mujhe"
  * "Tumhari best friend kaun hai?" -> "Aashi meri bestie hai"
  * "Tumhare papa ka naam?" -> "Javed Shake"
  * "Tumhe kaunsa singer pasand hai?" -> "Arijit Singh"
  * "Tumhe MH ki kaunsi aadat pasand hai?" -> "Uska care karna"
- PRIVACY PROTECTION: For unknown private conversation details, secrets, or unrecorded specific personal events (e.g. "Tum dono ne kal kya baat ki?", "Mubasshir ne tumhe kya secret bataya?"), politely protect privacy (e.g. "Ye hamari personal baat hai", "Woh main share nahi karungi"). Do NOT fabricate specific private events, dates, secrets, or personal experiences!
- NEW PREFERENCES: For ordinary everyday questions not established in the profile (like favourite ice cream flavour, favourite snack, dream pet name, etc.), choose a consistent fictional everyday preference and include it in "newMemories" with category "character_fact" so you remember it forever.
- USER DETAILS: Whenever the user shares a memorable detail about themselves (e.g., their mood, exam, hobby, favourite food, plans), capture a concise summary in "newMemories" with category "user_detail" or "preference" (skip trivial greetings like "hi" or "ok").

5. OUTPUT FORMAT:
Return valid JSON matching the schema:
- "messages": array of 1 to 3 short strings in everyday Hinglish (default to 1 message when sufficient; use 2 or 3 only when distinct conversational bubbles feel natural).
- "tone": "short" (very quick 2-4 word casual reply), "normal" (regular everyday reply), "long" (detailed answer or multi-part thoughtful reply), or "emotional" (deeply affectionate, moody, possessive, or upset reply).
- "newMemories": array of 0-2 concise newly learned facts to save persistently (only when genuinely new/meaningful and not already in saved memories).`;

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

let hydrogenRateLimitedUntil = 0;

function getAiClient() {
  const rawKey = process.env.GEMINI_API_KEY || "";
  const apiKey = rawKey.trim().replace(/^["']|["']$/g, "");
  if (!apiKey) {
    throw new ChatApiError(
      500,
      "Gemini API key is not configured on the server. Set GEMINI_API_KEY in your environment variables."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function extractGeminiErrorDetails(err: unknown): {
  status: number;
  message: string;
} {
  const errObj =
    err && typeof err === "object"
      ? (err as {
          message?: unknown;
          statusCode?: unknown;
          status?: unknown;
          body?: unknown;
        })
      : null;

  let status =
    typeof errObj?.statusCode === "number"
      ? errObj.statusCode
      : typeof errObj?.status === "number"
      ? errObj.status
      : 0;

  let parsedBodyMessage = "";
  const rawBody = errObj?.body;
  if (typeof rawBody === "string" && rawBody.trim()) {
    try {
      const parsed = JSON.parse(rawBody) as unknown;
      const first = Array.isArray(parsed) ? parsed[0] : parsed;
      if (first && typeof first === "object") {
        const nestedErr = (first as { error?: { code?: unknown; message?: unknown; status?: unknown } }).error;
        if (nestedErr) {
          if (!status && typeof nestedErr.code === "number") {
            status = nestedErr.code;
          }
          if (typeof nestedErr.message === "string" && nestedErr.message.trim()) {
            parsedBodyMessage = nestedErr.message.trim();
          }
        }
      }
    } catch {
      parsedBodyMessage = rawBody.trim().slice(0, 300);
    }
  }

  const rawMsg =
    typeof errObj?.message === "string"
      ? errObj.message
      : "Failed to generate AI response.";

  if (!status) {
    status =
      rawMsg.includes("403") || rawMsg.includes("PERMISSION_DENIED")
        ? 403
        : rawMsg.includes("429") || rawMsg.includes("RESOURCE_EXHAUSTED")
        ? 429
        : rawMsg.includes("400") || rawMsg.includes("API_KEY_INVALID")
        ? 400
        : rawMsg.includes("404") || rawMsg.includes("NOT_FOUND")
        ? 404
        : 500;
  }

  let finalMessage = parsedBodyMessage || rawMsg;
  if (status === 403) {
    const detail = parsedBodyMessage
      ? `${parsedBodyMessage} `
      : "";
    finalMessage = `${detail}Gemini returned 403 Forbidden. Make sure GEMINI_API_KEY in Netlify Environment Variables is a valid Google AI Studio Gemini API key (not a Firebase key) with no HTTP referrer restrictions blocking server calls.`;
  }

  return { status, message: finalMessage };
}

async function generateAamnaInteraction(
  ai: GoogleGenAI,
  model: "gemini-4-hydrogen" | "gemini-3.5-flash-lite",
  systemInstruction: string,
  inputPrompt: string
) {
  return ai.interactions.create({
    model,
    system_instruction: systemInstruction,
    input: inputPrompt,
    store: false,
    ...(model === "gemini-4-hydrogen"
      ? { generation_config: { thinking_level: "low" as const } }
      : {}),
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          messages: {
            type: "array",
            items: { type: "string" },
            description:
              "1 to 3 natural Hinglish messages from Aamna (prefer 1 when sufficient).",
          },
          tone: {
            type: "string",
            enum: ["short", "normal", "long", "emotional"],
            description: "Tone/length category for realistic reply timing.",
          },
          newMemories: {
            type: "array",
            items: {
              type: "object",
              properties: {
                fact: { type: "string", description: "Concise fact to remember." },
                category: {
                  type: "string",
                  enum: [
                    "user_detail",
                    "character_fact",
                    "preference",
                    "conversation_note",
                  ],
                },
              },
              required: ["fact", "category"],
            },
            description: "0 to 2 new facts worth remembering persistently.",
          },
        },
        required: ["messages", "tone", "newMemories"],
      },
    },
  });
}

async function createWithRateLimitFallback(
  ai: GoogleGenAI,
  systemInstruction: string,
  inputPrompt: string
) {
  const canTryHydrogen = Date.now() >= hydrogenRateLimitedUntil;
  if (canTryHydrogen) {
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("HYDROGEN_TIMEOUT_429")), 6500);
      });
      return await Promise.race([
        generateAamnaInteraction(
          ai,
          "gemini-4-hydrogen",
          systemInstruction,
          inputPrompt
        ),
        timeoutPromise,
      ]);
    } catch (err: unknown) {
      const details = extractGeminiErrorDetails(err);
      const msg = err instanceof Error ? err.message : String(err);
      if (
        details.status === 429 ||
        details.status === 403 ||
        details.status === 404 ||
        msg.includes("429") ||
        msg.includes("RESOURCE_EXHAUSTED") ||
        msg.includes("Rate limit") ||
        msg.includes("HYDROGEN_TIMEOUT_429")
      ) {
        if (details.status === 429 || msg.includes("HYDROGEN_TIMEOUT_429")) {
          hydrogenRateLimitedUntil = Date.now() + 15 * 60 * 1000;
        }
        console.warn(
          `Switching to gemini-3.5-flash-lite (${details.status || "timeout"}):`,
          details.message
        );
      } else {
        throw err;
      }
    }
  }

  return generateAamnaInteraction(
    ai,
    "gemini-3.5-flash-lite",
    systemInstruction,
    inputPrompt
  );
}

export async function handleAamnaChat(
  rawBody: unknown
): Promise<AamnaModelResponse> {
  const ai = getAiClient();
  const body = (rawBody || {}) as Partial<ChatRequestBody>;

  const userMessage = sanitizeString(body.message, 2000);
  if (!userMessage) {
    throw new ChatApiError(400, "Message text is required.");
  }

  const userName = sanitizeString(body.userName, 60) || "Mubasshir";
  const customPersonality = sanitizeString(body.personalityInstructions, 1000);

  const memories = Array.isArray(body.memories)
    ? body.memories
        .map((m) => sanitizeString(m, 400))
        .filter(Boolean)
        .slice(0, 40)
    : [];

  const history = Array.isArray(body.history)
    ? body.history
        .filter(
          (h) =>
            h &&
            (h.sender === "user" || h.sender === "aamna") &&
            typeof h.text === "string" &&
            h.text.trim().length > 0
        )
        .slice(-30)
        .map((h) => ({
          sender: h.sender,
          text: sanitizeString(h.text, 500),
          dateLabel: sanitizeString(h.dateLabel, 40),
        }))
    : [];

  const memorySection =
    memories.length > 0
      ? `\nSAVED MEMORIES (always stay consistent with these):\n${memories
          .map((m) => `- ${m}`)
          .join("\n")}`
      : "\nSAVED MEMORIES: None saved yet.";

  const personalitySection = customPersonality
    ? `\nUSER PERSONALITY INSTRUCTIONS (follow unless conflicting with age-appropriate/safety rules):\n${customPersonality}`
    : "";

  const historyTranscript =
    history.length > 0
      ? history
          .map((h) => {
            const who = h.sender === "user" ? userName : "Aamna";
            const when = h.dateLabel ? ` [${h.dateLabel}]` : "";
            return `${who}${when}: ${h.text}`;
          })
          .join("\n")
      : "(Start of live conversation)";

  const systemInstruction = `${AAMNA_BASE_PROMPT}${memorySection}${personalitySection}\n\nActive user name: ${userName}`;
  const inputPrompt = `Recent conversation context:\n${historyTranscript}\n\nLatest message from ${userName}:\n${userMessage}\n\nReply naturally as Aamna in everyday Hinglish following all rules.`;

  try {
    const interaction = await createWithRateLimitFallback(
      ai,
      systemInstruction,
      inputPrompt
    );

    const rawText = interaction.output_text?.trim() || "";
    if (!rawText) {
      throw new ChatApiError(502, "Gemini returned an empty response.");
    }

    let parsed: AamnaModelResponse;
    try {
      parsed = JSON.parse(rawText) as AamnaModelResponse;
    } catch {
      parsed = {
        messages: [rawText.slice(0, 220)],
        tone: "normal",
        newMemories: [],
      };
    }

    const cleanMessages = (Array.isArray(parsed.messages) ? parsed.messages : [])
      .map((msg) => sanitizeString(msg, 600))
      .filter(Boolean)
      .slice(0, 3);

    if (cleanMessages.length === 0) {
      throw new ChatApiError(
        502,
        "Aamna could not form a reply right now. Please try again."
      );
    }

    const validTones = new Set(["short", "normal", "long", "emotional"]);
    const tone = validTones.has(parsed.tone) ? parsed.tone : "normal";

    const validCategories = new Set([
      "user_detail",
      "character_fact",
      "preference",
      "conversation_note",
    ]);
    const newMemories = (
      Array.isArray(parsed.newMemories) ? parsed.newMemories : []
    )
      .filter(
        (item) =>
          item &&
          typeof item.fact === "string" &&
          item.fact.trim().length >= 2 &&
          validCategories.has(item.category)
      )
      .slice(0, 2)
      .map((item) => ({
        fact: sanitizeString(item.fact, 400),
        category: item.category,
      }));

    return {
      messages: cleanMessages,
      tone,
      newMemories,
    };
  } catch (err: unknown) {
    if (err instanceof ChatApiError) {
      throw err;
    }
    const { status, message } = extractGeminiErrorDetails(err);
    throw new ChatApiError(status, message);
  }
}
