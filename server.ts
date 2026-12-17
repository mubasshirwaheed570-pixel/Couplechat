import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { ChatApiError, handleAamnaChat } from "./server/aamnaChat.ts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const result = await handleAamnaChat(req.body);
      return res.json(result);
    } catch (err: unknown) {
      console.error("Gemini /api/chat error:", err);
      if (err instanceof ChatApiError) {
        return res.status(err.status).json({ error: err.message });
      }
      const message =
        err instanceof Error ? err.message : "Failed to generate AI response.";
      return res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production" && !process.env.SERVE_DIST) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Aamna AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
