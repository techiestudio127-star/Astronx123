<div align="center">

# 🌾 KrishiMitra AI — Deliverables Package

### The Intelligent Farming Assistant for  Farmers

A production-ready, multilingual (English · ಕನ್ನಡ · हिन्दी) farming companion web app built  
An AI-powered, multilingual farming companion designed to help farmers make more informed day-to-day agricultural decisions.

KrishiMitra AI brings practical farming tools, AI-assisted guidance, market information, weather insights, and government-scheme information together in one web application. It is designed with the needs of farmers in Karnataka and the wider Indian agricultural context in mind.


</div>

---

## What's in this folder

| File / Folder | What it is |
|---|---|
| **`krishimitra-source.zip`** | Complete, structured source code of the app (760 KB). Contains `README.md`, `.env.example`, `prisma/schema.prisma`, full `src/` tree, and all config files — ready to unzip and run. |
| **`KrishiMitra-20-Questions-Answers.pdf`** | Project Q&A document with **20 questions from basic to advanced** — exactly what can be asked in a project review / viva / demo, each with a model answer. |
| **`krishimitra-source/`** | The same source code, unzipped, for browsing directly. |
| **`krishimitra-qa-cover.html`** | Browser-renderable cover page used to generate the QA PDF. |
| **`README.md`** | This file — package guide + full project documentation. |

### Quick start (from the ZIP)

```bash
unzip krishimitra-source.zip -d krishimitra
cd krishimitra
bun install
cp .env.example .env          # set DATABASE_URL=file:./db/custom.db
bun run db:push
bun run dev                   # → http://localhost:3000
```

*(Optional: add a free `DATA_GOV_API_KEY` from data.gov.in to enable the direct AGMARKNET price source. Without it, the keyless Web Live Digest is used automatically.)*

---

# Full Documentation

## Table of Contents

1. [Overview](#1-overview)
2. [Feature Highlights](#2-feature-highlights)
3. [Technology Stack](#3-technology-stack)
4. [Architecture](#4-architecture)
5. [Project Structure](#5-project-structure)
6. [Environment Variables](#6-environment-variables)
7. [Database Schema](#7-database-schema)
8. [API Reference](#8-api-reference)
9. [Live Data Engines](#9-live-data-engines)
10. [Data Honesty Policy](#10-data-honesty-policy)
11. [Available Scripts](#11-available-scripts)
12. [Deployment](#12-deployment)
13. [Troubleshooting](#13-troubleshooting)
14. [License](#14-license)

---

## 1. Overview

**KrishiMitra** ("Farmer's Friend") is a single-page progressive web application built for farmers in Karnataka, India. It solves three real problems:

| Problem | KrishiMitra's Answer |
|---|---|
| Farmers can't see today's real mandi prices | Hourly auto-synced **AGMARKNET** live prices with permanent daily history |
| New government schemes are hard to discover | **Daily auto-discovery** of newly announced schemes (web search + LLM structuring), plus a curated trilingual baseline |
| Generic advice ignores the farmer's own farm | Every tool is driven by the **Farm Profile** — crops, soil, irrigation, location — and updates instantly when the profile changes |

Everything the farmer sees is either **real recorded data** or a **clearly-labelled estimate** — fabricated values are never presented as live data (see [Data Honesty Policy](#10-data-honesty-policy)).

---

## 2. Feature Highlights

### Core Modules

| Module | What it does |
|---|---|
| **Authentication** | Phone number + 4–6 digit PIN. PINs are scrypt-hashed with a per-user random salt (`scrypt$<salt>$<hash>`), HTTP-only session cookies, automatic lockout after 5 failed login attempts. |
| **My Farm** | Full CRUD for farm profiles, crops, expenses and tasks. Tracks sowing → harvest lifecycle and computes **profit per crop** (expected revenue − recorded expenses). |
| **Farm Report** | Printable farm report containing an **antique / vintage "Farm Profile Survey Chart"** — a parchment-styled survey map (compass rose, ornate border, aged paper aesthetic) that renders the farmer's **live Farm Profile data**. Editing the profile instantly re-renders the map. Every field the farmer has not filled in shows the exact placeholder: *"Data is not provided by farmer."* |
| **Market Prices** | **Live, daily-updated APMC mandi prices** (min / max / modal, ₹ per quintal) for Karnataka markets. Prices sync **hourly** and accumulate into a permanent daily history. Source is always shown: `AGMARKNET (data.gov.in)` or `Web digest (<host>)`. |
| **Govt Schemes** | Curated trilingual baseline (PM-KISAN, PMFBY, KCC, e-NAM, PMKSY, …) **plus daily auto-discovery** of newly announced schemes — deduped by slug + fuzzy name match, stored with their real source URL. |
| **Weather** | Real 7-day forecast with farming alerts via a multi-provider fallback chain (Open-Meteo → MET Norway → wttr.in). On total failure the API returns **502 with a retry UI** — never invented weather. |
| **Nearby Markets** | **Zero-search, crop-driven APMC finder.** Results load automatically and are **ranked from the farmer's Farm Profile crops**: APMC yards that genuinely trade those crops (with live demand recorded by the daily price sync) sit at the top, followed by other crop matches, then remaining yards by distance. |
| **AI Advisory** | Disease Detection (photo → vision diagnosis), Crop Recommendation, Fertilizer Advisor, and **AgriBot** — a multilingual conversational agronomist. All AI runs **server-side** via `z-ai-web-dev-sdk`; outputs are badged **"AI estimate"**. |
| **Voice** | Text-to-Speech (reads advice aloud) and Automatic Speech Recognition (voice input) — accessible for low-literacy users. |
| **More Tools** | Profit calculator, crop-wise farm calendar, learning centre (best practices), emergency helplines (Kisan Call Centre 1800-180-1551, etc.). |

### Experience

- **Trilingual UI** — English, ಕನ್ನಡ (Kannada), हिन्दी (Hindi) — switchable at runtime.
- **Dark mode** via `next-themes`.
- **PWA** — installable on the phone home screen, offline shell, service worker.
- **Mobile-first responsive** layouts with a sticky footer and safe-area support.

---

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Framework | **Next.js 16** (App Router, Route Handlers, Instrumentation API) |
| Language | **TypeScript 5** (strict) |
| UI |  **HTML** + **Tailwind CSS 4** + **shadcn/ui** (New York) + **Radix UI** primitives + **Lucide** icons  |
| Animation | **Framer Motion** |
| Database | **SQLite** via **Prisma ORM 6** |
| Client state | **Zustand** |
| Server state | **TanStack Query** (React Query) |
| Forms | **react-hook-form** + **zod** validation |
| AI / Voice | `z-ai-web-dev-sdk` (LLM chat, vision, TTS, ASR) — **server-side only** |
| Weather data | Open-Meteo → MET Norway → wttr.in (fallback chain) |
| Mandi prices | AGMARKNET via data.gov.in (optional API key) or keyless Web Live Digest |
| Runtime | Bun (dev + production), Node-compatible |

---

## 4. Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│  Browser (SPA)                                                   │
│  React 19 · Zustand · TanStack Query · PWA service worker        │
└──────────────────────────┬───────────────────────────────────────┘
                           │  fetch (relative /api/*)
┌──────────────────────────▼───────────────────────────────────────┐
│  Next.js 16 Server                                               │
│                                                                  │
│  Route Handlers (REST API)          Instrumentation Scheduler    │
│  ├─ auth (register/login/me)        runs once on server boot:    │
│  ├─ farms · crops · expenses        ├─ price sync  → hourly      │
│  ├─ tasks · disease-reports         └─ scheme sync → daily       │
│  ├─ market (prices/overview/…)                                   │
│  ├─ schemes (+ sync)                Sync Engines (lib/)          │
│  ├─ weather (+ geocode)             ├─ price-sync.ts             │
│  ├─ ai (vision/crop/fert/tts/asr)   │    AGMARKNET or Web Digest │
│  └─ chat (AgriBot)                  └─ scheme-sync.ts            │
│                                          web search + LLM        │
│  lib/auth.ts (scrypt PIN + sessions)                             │
└──────────────────────────┬───────────────────────────────────────┘
                           │  Prisma ORM
┌──────────────────────────▼───────────────────────────────────────┐
│  SQLite (db/custom.db) — Farmer, Farm, Crop, Expense, Task,      │
│  DiseaseReport, ChatMessage, SavedMarket, PriceRecord,           │
│  Scheme, SyncState                                               │
└──────────────────────────────────────────────────────────────────┘
```

**Key design decisions**

- **Profile-driven everything.** Farm Report, Nearby Markets ranking, and AI advisory all read the live Farm Profile from the database — an update anywhere re-renders/re-ranks instantly (no static snapshots).
- **Background auto-sync.** `src/instrumentation.ts` starts a scheduler at server boot. Prices refresh hourly (stale-gated, 1 h fresh window); schemes refresh daily (24 h window). Failed syncs retry sooner (10 min) instead of waiting a full cycle.
- **Single-route SPA.** The entire app lives at `/` with in-app view navigation — simple to deploy behind any static + server host.

---

## 5. Project Structure

```
krishimitra/
├── prisma/
│   └── schema.prisma            # Database schema (11 models, SQLite)
├── db/                          # SQLite database file (created by db:push)
├── public/
│   ├── manifest.webmanifest     # PWA manifest
│   ├── sw.js                    # Service worker
│   └── icons…                   # App icons + hero artwork
├── src/
│   ├── app/
│   │   ├── page.tsx             # Single-page app entry
│   │   ├── layout.tsx           # Root layout (fonts, providers, theme)
│   │   ├── globals.css          # Tailwind 4 theme tokens
│   │   ├── error.tsx / global-error.tsx
│   │   └── api/                 # REST route handlers
│   │       ├── auth/            #   register · login · logout · me
│   │       ├── farms/           #   farm profiles (+ [id])
│   │       ├── crops/           #   crop records (+ [id])
│   │       ├── expenses/        #   expense entries (+ [id])
│   │       ├── tasks/           #   farm tasks (+ [id])
│   │       ├── disease-reports/ #   AI diagnosis history (+ [id])
│   │       ├── saved-markets/   #   bookmarked markets (+ [id])
│   │       ├── market/          #   prices · overview · markets · sync
│   │       ├── schemes/         #   list · sync
│   │       ├── weather/         #   forecast · geocode
│   │       ├── ai/              #   disease-detect · crop-recommend ·
│   │       │                    #   fertilizer · tts · asr
│   │       └── chat/            #   AgriBot conversation
│   ├── components/
│   │   ├── krishimitra/         # App views
│   │   │   ├── landing.tsx      #   marketing landing page
│   │   │   ├── auth-card.tsx    #   login / registration
│   │   │   ├── app-root.tsx     #   shell + navigation
│   │   │   ├── home-view.tsx    #   dashboard
│   │   │   ├── farm-view.tsx    #   My Farm (profile/crops/expenses/tasks)
│   │   │   ├── market-view.tsx  #   Market Prices + Govt Schemes
│   │   │   ├── profile-view.tsx #   settings / language / logout
│   │   │   ├── assistant-view.tsx    # AgriBot chat
│   │   │   └── features/        #   weather · report · market-finder ·
│   │   │                        #   schemes · disease-detect · crop-recommend ·
│   │   │                        #   fertilizer · calculator · calendar ·
│   │   │                        #   learning · emergency
│   │   └── ui/                  # shadcn/ui component library
│   ├── lib/
│   │   ├── auth.ts              # scrypt PIN hashing, sessions, lockout
│   │   ├── db.ts                # Prisma client singleton
│   │   ├── price-sync.ts        # Live mandi price sync engine (hourly)
│   │   ├── scheme-sync.ts       # Daily govt-scheme discovery engine
│   │   ├── scheme-seed.ts       # Curated trilingual scheme baseline
│   │   ├── market-demo.ts       # Labelled reference estimates + sanity bands
│   │   ├── karnataka.ts         # Districts + APMC market reference data
│   │   ├── crop-match.ts        # Crop ↔ APMC commodity matching + ranking
│   │   ├── i18n.tsx             # Trilingual dictionary + provider
│   │   ├── stores.ts            # Zustand stores (auth/session, UI)
│   │   └── api-client.ts        # Typed fetch wrapper
│   └── instrumentation.ts       # Server-boot auto-sync scheduler
├── package.json
├── .env.example                 # Environment variable template
└── README.md
```

---

## 6. Environment Variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `DATABASE_URL` | **Yes** | — | SQLite connection string, e.g. `file:./db/custom.db` |
| `DATA_GOV_API_KEY` | No | — | Enables the direct **AGMARKNET (data.gov.in)** price source. Without it, the keyless **Web Live Digest** (web search + page reading + LLM extraction, sanity-band validated) is used automatically. |

No other secrets are required — AI features (vision, LLM, TTS, ASR) run through the bundled `z-ai-web-dev-sdk`.

---

## 7. Database Schema

11 models — application data and live-data bookkeeping:

| Model | Purpose | Key fields |
|---|---|---|
| `Farmer` | Account | phone (unique), pinHash, language, sessionToken |
| `Farm` | Farm profile | name, village, district, landArea + unit, soilType, soilPh, irrigation, lat/lng |
| `CropRecord` | Crop on a farm | cropName, variety, sowing/harvest dates, status, expectedYield, expectedPrice |
| `Expense` | Cost entry | category (seed/fertilizer/pesticide/labour/…), amount, date |
| `FarmTask` | To-do | title, category, dueDate, done |
| `DiseaseReport` | AI diagnosis history | cropName, imageData, diagnosis, confidence, severity |
| `ChatMessage` | AgriBot history | role, content, language |
| `SavedMarket` | Bookmarked markets | name, district, address |
| `PriceRecord` | One mandi price row | crop, market, min/max/modal, **priceDate**, **source** — unique on (crop, market, priceDate) → permanent daily history |
| `Scheme` | Govt scheme entry | slug (dedupe key), trilingual name/short/details, level, website, source, sourceUrl, autoAdded |
| `SyncState` | Sync bookkeeping | key, lastSyncAt, lastStatus, lastResult |

All farmer-owned rows cascade-delete with their Farmer; price and scheme rows are shared cache data.

---

## 8. API Reference

All endpoints are under `/api`, accept/return JSON, and (where auth applies) require the `km_session` cookie.

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account (name, phone, PIN, language) |
| POST | `/api/auth/login` | Login (phone + PIN) — 5-failure lockout |
| POST | `/api/auth/logout` | Clear session |
| GET | `/api/auth/me` | Current farmer + farms summary |

### Farm management (all with `+ /:id` variants for update/delete)
| Method | Endpoint | Description |
|---|---|---|
| GET / POST | `/api/farms` | List / create farm profiles |
| GET / POST | `/api/crops` | List / create crop records (`?farmId=`) |
| GET / POST | `/api/expenses` | List / create expenses (`?farmId=`) |
| GET / POST | `/api/tasks` | List / create tasks (`?farmId=`) |
| GET / POST | `/api/disease-reports` | Diagnosis history / save a report |
| GET / POST | `/api/saved-markets` | Bookmarked markets |

### Live data
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/market/prices` | Latest prices + daily history for a crop/market |
| GET | `/api/market/overview` | Dashboard summary (trending crops, top markets) |
| GET | `/api/market/markets` | APMC yard list with crop-trade + live-demand ranking |
| POST | `/api/market/sync` | Force a price sync cycle |
| GET | `/api/schemes` | Scheme list (baseline + auto-discovered) |
| POST | `/api/schemes/sync` | Force a scheme discovery cycle |
| GET | `/api/weather?lat=&lon=` | 7-day forecast (502 on total failure — no fake data) |
| GET | `/api/weather/geocode?q=` | Place name → coordinates |

### AI (server-side only)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/ai/disease-detect` | Photo → crop disease diagnosis |
| POST | `/api/ai/crop-recommend` | Profile + soil → recommended crops |
| POST | `/api/ai/fertilizer` | Crop + soil → fertilizer guidance |
| POST | `/api/ai/tts` | Text → spoken audio |
| POST | `/api/ai/asr` | Audio → transcription |
| POST | `/api/chat` | AgriBot conversation (LLM, multilingual) |

---

## 9. Live Data Engines

### Market Prices (`src/lib/price-sync.ts`)

- Scheduled **hourly** by `src/instrumentation.ts` (stale-gated: skips if the last successful sync is < 1 h old; failed syncs retry after 10 minutes).
- Source chain:
  1. **AGMARKNET (data.gov.in)** — used when `DATA_GOV_API_KEY` is set.
  2. **Web Live Digest** (keyless fallback) — web search + page reading + LLM extraction, with strict sanity bands and per-row source recording.
- Every observation is appended to `PriceRecord` keyed `(crop, market, priceDate)` — building a **permanent daily price history**, not just a snapshot.
- The UI labels every row with its real source and date. Reference estimates (used only before live data arrives) are **never** displayed as live.

### Govt Schemes (`src/lib/scheme-sync.ts`)

- Seeded once with a curated trilingual baseline (PM-KISAN, PMFBY, KCC, e-NAM, PMKSY, …).
- **Daily discovery cycle**: web search for newly announced schemes → LLM structuring (eligibility, benefits, documents, apply steps) → dedupe by slug + fuzzy name → stored with `autoAdded: true` and its real source URL.
- Manual trigger available via `POST /api/schemes/sync`.

---

## 10. Data Honesty Policy

KrishiMitra follows strict rules so farmers are never misled:

1. **Every price/scheme row records its source and date** — shown in the UI.
2. **Live vs. estimate is always distinguishable.** Reference estimates are clearly labelled and never presented as live market data.
3. **No fabricated weather.** If all weather providers fail, the API returns **502** and the UI shows a retry state.
4. **AI outputs are badged "AI estimate"** with advisory disclaimers.
5. **Missing farmer data shows the exact placeholder** — *"Data is not provided by farmer"* — in the Farm Report / Farm Profile Survey Chart.
6. **Profile updates propagate instantly** — the Farm Map, Nearby Markets ranking and advisories always reflect the current Farm Profile.

---

## 11. Available Scripts

| Command | Description |
|---|---|
| `bun run dev` | Development server on port 3000 |
| `bun run build` | Production build (standalone output) |
| `bun run start` | Serve the production build |
| `bun run lint` | ESLint (Next.js rules) |
| `bun run db:push` | Push Prisma schema to SQLite |
| `bun run db:generate` | Generate Prisma Client |
| `bun run db:migrate` | Create/apply a dev migration |
| `bun run db:reset` | Reset the database |

---

## 12. Deployment

1. Provision a host with Node/Bun and persistent disk (for the SQLite file).
2. Set `DATABASE_URL` to a persistent path — e.g. `file:/data/krishimitra.db`.
3. *(Optional)* set `DATA_GOV_API_KEY` for the direct AGMARKNET source.
4. `bun install && bun run db:push && bun run build && bun run start`.
5. Verify the boot logs show `[krishimitra-sync] prices: …` and `[krishimitra-sync] schemes: …` — this confirms the auto-sync scheduler is alive.

The scheduler runs inside the Next.js server process, so **no external cron is required**. If you run multiple instances, run syncs on one instance only (or trigger them via `POST /api/market/sync` / `POST /api/schemes/sync`).

---

## 13. Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| Prices show "reference estimate" | Live source not reachable yet — add `DATA_GOV_API_KEY`, or wait for the Web Digest sync; force via `POST /api/market/sync`. |
| `Error: Environment variable not found: DATABASE_URL` | Copy `.env.example` → `.env` and set the path. |
| Weather shows retry state | All upstream providers unreachable from your network; the app intentionally refuses to show invented weather. Retry later. |
| Login says "too many attempts" | 5-failure lockout active — wait for the lockout window to expire. |
| Empty DB / new install | Run `bun run db:push`, then restart the server so the scheduler seeds schemes and prices. |

---

## 14. License

Released for educational and portfolio use. Market data courtesy of **AGMARKNET / data.gov.in**; weather data courtesy of **Open-Meteo / MET Norway / wttr.in**.

---

<div align="center">

**Built with care for the farmers of Karnataka. 🌾**

</div>
