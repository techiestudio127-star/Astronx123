# KrishiMitra AI – Your Intelligent Farming Partner

> **From Seed to Market** – An AI-powered agriculture platform for Indian farmers.
> Kannada (default) · Hindi · English, voice-first, mobile-first, PWA.

"Your Farm. Your Future. Powered by AI."

KrishiMitra AI is a complete digital farming assistant that guides farmers through the
full agricultural journey — soil-aware crop selection, AI plant disease detection,
fertilizer/IPM advice, live weather with farming alerts, mandi price intelligence,
nearby market finder, profit calculator, government schemes, and a trilingual voice
assistant.

---

## Quick Start

```bash
# 1. Install dependencies
bun install

# 2. Configure environment (already present in this sandbox)
#    .env -> DATABASE_URL=file:/home/z/my-project/db/custom.db
#    Optional: DATA_GOV_API_KEY=<key from data.gov.in>  (enables LIVE mandi prices)

# 3. Push the database schema
bun run db:push

# 4. Run the dev server (port 3000)
bun run dev
```

Open the app (use the Preview Panel in the sandbox). A demo account exists for judges:

| Field | Value |
|---|---|
| Phone | 9845012345 |
| PIN | 4321 |
| Name | Ramesh Kumar |

Or simply explore as a guest — AI tools work without login; login only adds saving
(farms, crops, expenses, tasks, disease reports, chat history, saved markets).

## Tech Stack

- **Next.js 16 (App Router) + TypeScript** – single-route SPA shell (`src/app/page.tsx`)
  with client-side view switching (16 views), API routes as the backend.
- **Tailwind CSS 4 + shadcn/ui** – agriculture theme (deep green / leaf green / warm
  yellow), light & dark mode, mobile-first, 44px touch targets.
- **Prisma + SQLite** – Farmer, Farm, CropRecord, Expense, DiseaseReport, FarmTask,
  ChatMessage, SavedMarket models (`prisma/schema.prisma`).
- **Auth** – phone + 4-digit PIN, httpOnly session cookie (`src/lib/auth.ts`).
- **AI via z-ai-web-dev-sdk (server-side only)** – LLM chat & crop/fertilizer advisory,
  VLM disease detection, TTS speech synthesis, ASR speech recognition.
- **Open-Meteo** – real weather + geocoding (no API key needed).
- **PWA** – `public/manifest.webmanifest` + `public/sw.js` (offline shell caching).
- **recharts** – profit/scenario/price-trend charts.

## Modules (all functional)

1. **AI Crop Recommendation** – form (district, soil, pH, area, irrigation, season,
   budget) → top-3 crops with cost/yield/revenue/profit ranges, risks, tips,
   comparison chart, explicit assumptions + disclaimers.
2. **AI Disease Detection** – camera/gallery upload → VLM diagnosis with confidence,
   symptoms, causes, immediate actions, prevention, expert-consultation warning,
   image-quality warnings; reports saved per farm.
3. **Fertilizer & Pesticide Advisor** – organic-first, IPM, safety & environmental
   guidance; never invents dosages (refers to product labels / agriculture officer).
4. **Live Weather & Farming Alerts** – Open-Meteo current + 7-day forecast, derived
   alerts (spray warnings, heatwave, heavy rain, irrigation, harvest windows).
5. **Market Price Intelligence** – mandi prices with source badge; demo dataset is
   clearly labelled (set `DATA_GOV_API_KEY` for live AGMARKNET/data.gov.in prices),
   30-day trend chart, clearly-labelled indicative outlook.
6. **Nearby Market Finder** – 30+ Karnataka APMC/mandi/FPO records, distance sort,
   Google Maps directions links, price+distance guidance (never price-only).
7. **Profit Calculator** – expense breakdown, break-even price, best/expected/worst
   scenarios, charts, plain-language explanations.
8. **Voice Assistant** – mic button, SpeechRecognition (kn-IN/hi-IN/en-IN) with
   MediaRecorder→ASR fallback, TTS playback with browser-synthesis fallback,
   conversation history (saved when logged in), text input always available.
9. **Government Schemes** – PM-KISAN, PMFBY, KCC, Soil Health Card, PMKSY, e-NAM,
   3 Karnataka schemes; eligibility/benefits/documents/apply steps + official links +
   "last verified" note.
10. **My Farm Dashboard** – farms, crops, expenses, tasks, disease reports with full
    CRUD persistence; multiple farms supported.
11. **Hackathon extras** – Farming Calendar (18 crop templates + task reminders),
    Farmer Learning Centre (8 trilingual tutorials with read-aloud), Emergency
    Assistance (verified helplines with tel: links), printable Farm Report
    (browser "Save as PDF").

## API Overview

| Route | Purpose |
|---|---|
| `POST /api/auth/register|login|logout`, `GET /api/auth/me` | Phone+PIN auth |
| `/api/farms`, `/api/crops`, `/api/expenses`, `/api/tasks` | Farm data CRUD |
| `/api/disease-reports`, `/api/saved-markets`, `/api/chat` | Reports, markets, assistant history |
| `POST /api/ai/crop-recommend|disease-detect|fertilizer` | AI engines |
| `POST /api/ai/tts`, `POST /api/ai/asr` | Voice |
| `GET /api/weather`, `GET /api/weather/geocode` | Live weather |
| `GET /api/market/prices`, `GET /api/market/markets` | Mandi data |

## Offline & Low-Internet Support

- PWA installable (Profile → Install app; Android Chrome → Add to Home screen).
- Service worker caches the app shell; previously loaded pages reopen offline.
- Last AI crop advice / disease results are cached in localStorage and viewable offline.
- Offline indicator in the header; features needing internet say so honestly
  (weather, live AI, market prices) — nothing pretends to be live when it isn't.

## Deployment Notes

- Set `DATABASE_URL` (file path to SQLite db) in the environment.
- Optional `DATA_GOV_API_KEY` for live mandi prices (data.gov.in AGMARKNET resource).
- `bun run build` then `bun run start` for production (standalone output).
- AI keys are managed by the platform SDK server-side; never exposed to the client.

## Honest-Data Policy

- Weather comes from Open-Meteo (shown with source + update time).
- Mandi prices show their true source; without an API key the dataset is labelled
  **Demo data – for demonstration**.
- AI outputs are always labelled as estimates; profits are never guaranteed;
  uncertain disease predictions surface warnings instead of fake certainty.
