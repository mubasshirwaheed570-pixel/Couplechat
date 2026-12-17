# Aamna AI

A WhatsApp-inspired, mobile-first AI companion chat web application built with React, Vite, Tailwind CSS, Firebase (Authentication & Firestore), and the Google Gemini API.

> **Note:** Aamna is a fictional AI character, and historical chat records included in the initial thread are fictional sample history.

## Project Architecture

- **Frontend (`src/`)**: React 19 + Vite + Tailwind CSS v4 SPA using Firebase Auth (Google Sign-In) and Cloud Firestore for persistent messages, memories, and personality settings.
- **Shared AI Handler (`server/aamnaChat.ts`)**: Server-side Gemini handler using `@google/genai` Interactions API with automatic fallback from `gemini-4-hydrogen` to `gemini-3.5-flash-lite`.
- **AI Studio / Local Full-Stack Server (`server.ts`)**: Express server on port `3000` serving `/api/chat`, `/api/health`, and Vite middleware (or `dist/` in production).
- **Netlify Serverless Backend (`netlify/functions/`)**: Netlify Functions (`chat.ts`, `health.ts`) configured via `netlify.toml` so `/api/chat` and `/api/health` work automatically when hosted on Netlify without running a persistent Node server.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Gemini API key:
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY` inside `.env`.
3. Start the development server on `http://localhost:3000`:
   ```bash
   npm run dev
   ```
4. Type-check and build for production:
   ```bash
   npm run lint
   npm run build
   ```

## Deploying to GitHub & Netlify

### 1. Push to GitHub

The repository already includes a `.gitignore` configured to exclude `node_modules/`, `dist/`, `.env*` (keeping `.env.example`), and `.netlify/`.

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### 2. Deploy on Netlify

1. Go to **Netlify -> Add new site -> Import an existing project** and select your GitHub repository.
2. Netlify will automatically read `netlify.toml`:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Functions directory**: `netlify/functions`
3. Add required **Environment variables** under **Site configuration -> Environment variables**:
   - `GEMINI_API_KEY` = your Google Gemini API key (keep this server-side only; never prefix with `VITE_`).
4. Deploy the site.

> **Troubleshooting 404 Page Not Found on Netlify:**
> - Ensure `netlify.toml`, `package.json`, and `public/_redirects` are at the root of your GitHub repository (not inside a subfolder).
> - In **Netlify -> Site configuration -> Build & deploy -> Build settings**, verify **Build command** is `npm run build` and **Publish directory** is `dist`.
> - If deploying manually via Netlify Drop/CLI without Git, run `npm run build` first and deploy the `dist/` folder (which now includes `dist/_redirects`).

### 3. Authorize Your Netlify Domain in Firebase

Because Google Sign-In uses Firebase Authentication, you must allow your live Netlify domain:

1. Open **Firebase Console -> Authentication -> Settings -> Authorized domains**.
2. Click **Add domain** and enter your Netlify hostname (for example, `your-site-name.netlify.app` or your custom domain).

## Security Notes

- `GEMINI_API_KEY` is only read on the server (`server.ts` and `netlify/functions/chat.ts`) and is never bundled into frontend JavaScript.
- Firestore access is restricted per authenticated user via `firestore.rules`.
