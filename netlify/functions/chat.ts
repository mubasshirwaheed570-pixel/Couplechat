import { ChatApiError, handleAamnaChat } from "../../server/aamnaChat.ts";

const MAX_BODY_BYTES = 100 * 1024;

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed. Use POST." }, 405);
  }

  const contentLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: "Request body exceeds 100KB limit." }, 413);
  }

  let parsedBody: unknown;
  try {
    const rawText = await req.text();
    if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
      return jsonResponse({ error: "Request body exceeds 100KB limit." }, 413);
    }
    parsedBody = rawText ? JSON.parse(rawText) : {};
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  try {
    const result = await handleAamnaChat(parsedBody);
    return jsonResponse(result, 200);
  } catch (err: unknown) {
    console.error("Netlify /api/chat error:", err);
    if (err instanceof ChatApiError) {
      return jsonResponse({ error: err.message }, err.status);
    }
    const message =
      err instanceof Error ? err.message : "Failed to generate AI response.";
    return jsonResponse({ error: message }, 500);
  }
}
