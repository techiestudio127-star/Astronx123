# KrishiMitra AI

> **An AI-powered, multilingual farming companion designed to help farmers make more informed day-to-day agricultural decisions.**

KrishiMitra AI brings practical farming tools, AI-assisted guidance, market information, weather insights, and government-scheme information together in one web application. It is designed with the needs of farmers in Karnataka and the wider Indian agricultural context in mind.

---

## Table of Contents

- [1. Project Overview](#1-project-overview)
- [2. Problem Statement](#2-problem-statement)
- [3. Our Solution](#3-our-solution)
- [4. Key Features](#4-key-features)
- [5. Technology Stack](#5-technology-stack)
- [6. System Architecture](#6-system-architecture)
- [7. Market Price Data and Sources](#7-market-price-data-and-sources)
- [8. Backend API Overview](#8-backend-api-overview)
- [9. Database Design](#9-database-design)
- [10. Getting Started](#10-getting-started)
- [11. Environment Configuration](#11-environment-configuration)
- [12. Available Scripts](#12-available-scripts)
- [13. Security and Responsible Use](#13-security-and-responsible-use)
- [14. Current Limitations](#14-current-limitations)
- [15. Future Enhancements](#15-future-enhancements)
- [16. Project Structure](#16-project-structure)
- [17. Team](#17-team)
- [18. Disclaimer](#18-disclaimer)

---

## 1. Project Overview

Agriculture involves decisions about crop selection, soil conditions, irrigation, pest and disease management, market prices, weather, and access to government support. Relevant information can be difficult to find, understand, and use when it is spread across different platforms.

**KrishiMitra AI** is a unified digital farming companion that helps bring these essential resources into a single, accessible interface.

The application combines AI-assisted agricultural guidance with farm-management tools and external data services. Its interface supports **English, Kannada, and Hindi**, helping make digital agricultural information more accessible to a wider range of users.

### Project at a Glance

| Area | Details |
|---|---|
| Project | KrishiMitra AI |
| Domain | Agriculture Technology (AgriTech) |
| Application type | Full-stack web application |
| Primary audience | Farmers, with a focus on Karnataka and India |
| Languages | English, Kannada, Hindi |
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | Next.js API routes |
| Database | SQLite with Prisma ORM |
| AI integration | Z-AI Web Dev SDK |
| Market information | AGMARKNET / data.gov.in integration with fallback sources |
| Weather information | Open-Meteo, MET Norway, wttr.in |

---

## 2. Problem Statement

Farmers often need to consult multiple sources to answer everyday agricultural questions. This creates several challenges:

- **Scattered information:** Crop guidance, weather updates, mandi prices, and government schemes are available through different services.
- **Language barriers:** Technical information may not be easy to understand in a farmer's preferred language.
- **Uncertain decisions:** Choosing crops, managing expenses, and planning irrigation require several pieces of information.
- **Limited accessibility:** Farmers may need simpler, more direct ways to access digital agricultural resources.
- **Time-consuming research:** Finding relevant market information and government support can take considerable effort.

There is a need for a unified, farmer-friendly platform that makes useful agricultural information easier to access and understand.

---

## 3. Our Solution

KrishiMitra AI addresses these challenges through a single application with four main capabilities:

1. **AI-powered agricultural assistance** for crop recommendations, preliminary disease analysis, fertilizer guidance, and farming questions.
2. **Farm management tools** for maintaining farm details, recording crops and expenses, and organizing agricultural tasks.
3. **Agricultural information services** for mandi prices, market discovery, weather forecasts, and government schemes.
4. **Accessible interaction** through multilingual content, voice input/output support, and a responsive interface.

The goal is not to replace agricultural experts. It is to make useful information and practical digital tools easier for farmers to access.

---

## 4. Key Features

### 4.1 AI Crop Recommendation

Provides crop suggestions based on information supplied by the farmer, such as:

- Location and season
- Soil characteristics
- Irrigation availability
- Land area
- Available cultivation budget

The AI response can include suitability explanations, crop duration, estimated cultivation expenses, expected yield ranges, and indicative revenue/profit estimates.

**Value:** Helps farmers compare possible crop choices before planning cultivation.

### 4.2 AI Crop Disease Detection

Allows a user to submit a crop image for AI-assisted analysis.

The response can include:

- Possible disease, pest, deficiency, or damage identification
- Confidence information
- Symptoms and possible causes
- Suggested actions
- Prevention guidance
- Severity indication

**Value:** Provides an initial indication that can help farmers decide when to seek further agricultural assistance.

### 4.3 Fertilizer and Crop Care Guidance

Generates crop-stage-aware guidance covering:

- Organic fertilizer options
- Chemical fertilizer considerations
- Pest-control suggestions
- Integrated Pest Management (IPM)
- Application timing
- Safety and environmental precautions

The application avoids presenting invented chemical dosages and advises users to follow product labels or consult agricultural officers.

### 4.4 AI Farming Assistant

An AI-based conversational assistant for agricultural questions.

It is designed to provide simple, practical guidance on topics such as:

- Crop cultivation
- Plant diseases and pests
- Fertilizer management
- Weather-related farming decisions
- Market information
- Government schemes

Conversation history is stored for authenticated farmers.

### 4.5 Live and Historical Mandi Price Information

The market module presents crop-wise price information, including:

- Minimum price
- Maximum price
- Modal price
- Market and district
- Price date
- Price source
- Available historical observations

The application includes a synchronization mechanism that stores market observations in the database and builds a local price history over time.

**Important:** Data availability depends on the upstream source and synchronization status. When live records are unavailable, the application can use clearly identified reference/demo data. Such values should not be interpreted as verified live mandi quotations.

See [Market Price Data and Sources](#7-market-price-data-and-sources) for the data flow.

### 4.6 Weather Forecast and Farming Alerts

Provides weather information using location coordinates or place search.

The weather service can provide:

- Current weather conditions
- Forecast information
- Rain probability
- Temperature and humidity details
- Farming-related alerts and recommendations

Examples of generated farming alerts include:

- Rain-related spraying precautions
- Heavy-rain preparation
- Heat-related irrigation suggestions
- Strong-wind spraying precautions
- Suitable harvest windows

### 4.7 Government Schemes

Helps farmers explore relevant central and Karnataka government agricultural schemes.

Scheme information can include:

- Scheme overview
- Eligibility information
- Benefits
- Required documents
- Application steps
- Official website or source link

The application starts with a curated scheme dataset and includes a discovery and synchronization process for identifying additional scheme information.

Users should verify eligibility and application requirements through the relevant official government portal.

### 4.8 Farm Management

Authenticated farmers can maintain farm-related information, including:

- Farm name and location
- Village and district
- Land area and unit
- Soil type and pH
- Irrigation method
- Crop records
- Sowing and harvest information

### 4.9 Expense Tracking

Allows farmers to record farm expenses by category, including:

- Seeds
- Fertilizers
- Pesticides
- Labour
- Irrigation
- Transport
- Equipment
- Other expenses

This helps maintain a basic record of cultivation costs.

### 4.10 Farm Task Calendar

Allows farmers to organize agricultural activities and track tasks such as:

- Sowing
- Irrigation
- Fertilizer application
- Pest management
- Harvesting
- General farm activities

Tasks can include due dates and completion status.

### 4.11 Nearby Market Finder

Helps users explore agricultural markets using location coordinates and crop information.

The market finder can:

- Calculate approximate distance from supplied coordinates
- Match farmer-selected crops with market crop information
- Prioritize relevant APMC markets
- Display available recent market-demand/price observations

Market matching and ranking are based on the application's configured market dataset and stored price records. It is not a guarantee of current stock, buying demand, or the best selling price.

### 4.12 Farming Calculator

Provides a dedicated calculator feature for common farming-related calculations through the application's calculator interface.

### 4.13 Learning Resources

Includes a learning section designed to make agricultural knowledge easier to explore.

### 4.14 Emergency and Advisory Information

Provides an emergency-focused section for quick access to relevant farming guidance and information.

### 4.15 Farmer Reports

Includes a report section for presenting farmer/farm-related information through the application interface.

### 4.16 Multilingual and Voice Support

The application supports:

- English
- Kannada
- Hindi
- Voice-to-text input through the speech recognition endpoint
- Text-to-speech audio generation through the TTS endpoint
- Browser speech-synthesis fallback when server-side audio generation is unavailable

### 4.17 Responsive Interface and Theme Support

The frontend includes a responsive application layout, navigation, language selection, online/offline status indication, and light/dark theme switching.

---

## 5. Technology Stack

| Layer | Technologies | Purpose |
|---|---|---|
| Frontend framework | Next.js 16 | Application framework and routing |
| UI library | React 19 | Component-based interface |
| Language | TypeScript | Type-safe application development |
| Styling | Tailwind CSS 4 | Responsive styling |
| UI components | Radix UI, shadcn-style components, Lucide | Accessible interface components and icons |
| State management | Zustand | Client-side application state |
| Data fetching | TanStack React Query | Server-state and data-fetching support |
| Backend | Next.js Route Handlers | Application APIs and server-side logic |
| ORM | Prisma | Database access and data modelling |
| Database | SQLite | Persistent application data |
| AI services | Z-AI Web Dev SDK | AI chat, agricultural assistance, and audio capabilities |
| Weather | Open-Meteo, MET Norway, wttr.in | Weather and geocoding data |
| Market data | AGMARKNET / data.gov.in | Agricultural market-price data |
| Validation | Zod and application-level validation | Input validation |
| Build/runtime | Bun and Next.js | Dependency management and application execution |

---

## 6. System Architecture

KrishiMitra AI follows a full-stack architecture in which the frontend communicates with server-side API routes. The backend validates requests, interacts with AI or external data providers when required, and reads or writes application data through Prisma.

```mermaid
flowchart TD
    A["Farmer / User"] --> B["KrishiMitra AI Web Interface"]
    B --> C["Next.js Frontend"]
    C --> D["Next.js API Route Handlers"]

    D --> E["AI Services - Z-AI SDK"]
    D --> F["Market Data Service"]
    D --> G["Weather Providers"]
    D --> H["Prisma ORM"]

    F --> I["AGMARKNET / data.gov.in"]
    F --> J["Fallback Data Retrieval"]
    G --> K["Open-Meteo"]
    G --> L["MET Norway"]
    G --> M["wttr.in"]

    H --> N[("SQLite Database")]

    E --> D
    I --> F
    J --> F
    K --> G
    L --> G
    M --> G
    N --> H

    D --> C
    C --> B
```

### Architecture Layers

**1. Presentation Layer**

- Next.js and React components
- Responsive farmer dashboard
- Feature-specific screens
- Multilingual interface

**2. Application Layer**

- Next.js API route handlers
- Request validation
- Authentication and session handling
- Business logic and data transformation

**3. Intelligence and External Services Layer**

- AI-powered agricultural responses
- Market data retrieval and synchronization
- Weather provider integration
- Geocoding and scheme discovery

**4. Persistence Layer**

- Prisma ORM
- SQLite database
- Farmer, farm, crop, expense, task, chat, market-price, and scheme records

---

## 7. Market Price Data and Sources

Market price information is an important part of KrishiMitra AI. The backend contains a dedicated synchronization engine in:

`src/lib/price-sync.ts`

### Primary Data Source

**AGMARKNET agricultural market data through the Government of India's data.gov.in platform.**

- Platform: [data.gov.in](https://www.data.gov.in/)
- API documentation: [data.gov.in API documentation](https://www.data.gov.in/help/how-use-datagov-in-apis)
- AGMARKNET resource ID configured in the project: `35985678-0d79-46b4-9ed6-209f61a40a8d`

The synchronization engine attempts to retrieve commodity and mandi observations from the configured AGMARKNET resource.

### Retrieval and Fallback Flow

The source code implements a multi-step retrieval strategy:

1. **Direct API request:** Attempts to fetch AGMARKNET records from data.gov.in using the configured API key.
2. **Page-reader fallback:** Attempts to access the same API resource through the SDK's page-reader functionality when direct server access is unsuccessful.
3. **Web-based data retrieval:** Uses web search and page-reading functionality to find mandi-price information, then uses AI-assisted extraction to structure the results.
4. **Gap-fill retrieval:** Performs additional targeted searches for selected crops that were not included in the broader retrieval results.

The first successful retrieval path is used for the synchronization run.

### How Prices Are Stored

Retrieved observations are normalized into a common structure containing:

- Crop
- Market
- District
- State
- Minimum price
- Maximum price
- Modal price
- Unit
- Price date
- Source

The records are stored in the `PriceRecord` database model.

The synchronization engine is designed to:

- Run periodically, approximately hourly.
- Retry failed synchronization sooner than the normal hourly interval.
- Avoid duplicate records for the same crop, market, and price date.
- Preserve previous observations to support historical views.
- Track synchronization status and the last result.

### Important Data Transparency

The application also contains reference/demo market data in `src/lib/market-demo.ts`.

When actual stored market observations are not available, some market views can return reference/demo values. These are not equivalent to verified live government market quotations.

For a demonstration, distinguish between:

- **Live/stored observation:** A record retrieved and stored by the synchronization process.
- **Reference/demo value:** A fallback value used when a corresponding live record is unavailable.

Always check the displayed source, price date, and live-data status before presenting a figure as current.

---

## 8. Backend API Overview

The backend uses Next.js Route Handlers under `src/app/api/`.

| API Endpoint | Method | Purpose |
|---|---|---|
| `/api/auth/register` | POST | Register a farmer |
| `/api/auth/login` | POST | Authenticate a farmer |
| `/api/auth/logout` | POST | End the current session |
| `/api/auth/me` | GET | Retrieve the current farmer session |
| `/api/farms` | GET, POST | List and create farms |
| `/api/farms/[id]` | GET, PATCH, DELETE | Manage an individual farm |
| `/api/crops` | POST | Create a crop record |
| `/api/crops/[id]` | GET, PATCH, DELETE | Manage an individual crop record |
| `/api/expenses` | GET, POST | Retrieve and create farm expenses |
| `/api/expenses/[id]` | DELETE | Delete an expense |
| `/api/tasks` | POST | Create a farm task |
| `/api/tasks/[id]` | PATCH, DELETE | Update or delete a task |
| `/api/chat` | GET, POST, DELETE | Retrieve chat history, send a message, or clear chat history |
| `/api/ai/crop-recommend` | POST | Generate AI crop recommendations |
| `/api/ai/disease-detect` | POST | Analyze a crop image |
| `/api/ai/fertilizer` | POST | Generate fertilizer and crop-care guidance |
| `/api/ai/asr` | POST | Convert submitted audio to text |
| `/api/ai/tts` | POST | Generate speech audio from text |
| `/api/weather` | GET | Retrieve weather information |
| `/api/weather/geocode` | GET | Search for a place and its coordinates |
| `/api/market/prices` | GET, POST | Retrieve market-price information or invoke the route's POST action |
| `/api/market/overview` | GET | Retrieve market-price overview data |
| `/api/market/sync` | GET, POST | Access market synchronization functionality |
| `/api/market/markets` | GET | Retrieve and rank configured markets |
| `/api/saved-markets` | GET, POST | Retrieve and save farmer market preferences |
| `/api/saved-markets/[id]` | DELETE | Remove a saved market |
| `/api/schemes` | GET | Retrieve government schemes |
| `/api/schemes/sync` | GET, POST | Access scheme synchronization functionality |
| `/api/disease-reports` | GET, POST | Retrieve and create disease reports |
| `/api/disease-reports/[id]` | DELETE | Delete a disease report |
| `/api/route` | GET | Application route-related endpoint |

> The table summarizes the endpoint purposes. Refer to the corresponding route handler for exact request parameters, response structures, authentication requirements, and supported methods.

---

## 9. Database Design

KrishiMitra AI uses **SQLite with Prisma ORM**. The schema is defined in:

`prisma/schema.prisma`

### Main Data Models

| Model | Responsibility |
|---|---|
| `Farmer` | Farmer profile, phone number, PIN hash, language, and session token |
| `Farm` | Farm location, land area, soil details, and irrigation information |
| `CropRecord` | Crop name, variety, sowing/harvest dates, status, and yield estimates |
| `Expense` | Farm expense category, amount, date, and notes |
| `DiseaseReport` | Crop disease analysis report and recommendations |
| `FarmTask` | Agricultural tasks, due dates, categories, and completion status |
| `ChatMessage` | Farmer and AI assistant conversation history |
| `SavedMarket` | Farmer's saved market preferences |
| `PriceRecord` | Crop-wise mandi price observations and historical records |
| `Scheme` | Government scheme details and source information |
| `SyncState` | Synchronization status and last-run information |

### Relationships

- One farmer can maintain multiple farms.
- One farm can contain multiple crop records.
- One farm can contain multiple expense records.
- One farm can contain multiple agricultural tasks.
- One farmer can have multiple chat messages.
- One farmer can save multiple markets.
- A disease report can optionally be associated with a farm.

The database uses foreign-key relationships and configured deletion behavior to maintain related records.

---

## 10. Getting Started

Follow these steps to run the project locally.

### Prerequisites

Install the following:

- [Bun](https://bun.sh/) (recommended runtime and package manager for this project)
- [Git](https://git-scm.com/)
- A code editor such as [Visual Studio Code](https://code.visualstudio.com/)

### Step 1: Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <YOUR_PROJECT_DIRECTORY>
```

Replace the placeholders with your actual GitHub repository URL and project directory.

### Step 2: Install Dependencies

```bash
bun install
```

### Step 3: Configure Environment Variables

Create a `.env` file in the project root.

```env
DATABASE_URL="file:./db/custom.db"
DATA_GOV_API_KEY="YOUR_DATA_GOV_IN_API_KEY"
```

`DATA_GOV_API_KEY` is used by the direct data.gov.in market-data retrieval path. The market synchronization code also contains fallback retrieval paths.

The Z-AI SDK must be available and correctly configured in the execution environment for AI and SDK-backed services to work. Configure its credentials or platform runtime according to the environment in which the application is deployed.

Do not commit API keys, credentials, or private environment files to GitHub.

### Step 4: Generate the Prisma Client

```bash
bunx prisma generate
```

### Step 5: Initialize the Database

For a new local development database:

```bash
bunx prisma db push
```

The project also provides a `db:push` script. Review the Prisma schema and database contents before using commands that can alter or remove existing data.

### Step 6: Start the Development Server

```bash
bun run dev
```

Open the application at:

[http://localhost:3000](http://localhost:3000)

### Step 7: Create a Production Build

```bash
bun run build
```

Start the production server using:

```bash
bun run start
```

---

## 11. Environment Configuration

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Prisma SQLite database connection string |
| `DATA_GOV_API_KEY` | Recommended for direct market API access | API key for the data.gov.in retrieval path |
| Z-AI SDK runtime credentials/configuration | Required for SDK-backed AI features | Must be configured according to the installed Z-AI SDK/platform environment |
| `NODE_ENV` | Runtime-dependent | Controls development/production behavior |

### Example `.env`

```env
DATABASE_URL="file:./db/custom.db"
DATA_GOV_API_KEY="YOUR_DATA_GOV_IN_API_KEY"
```

The repository's local `.env` file is environment-specific. Do not copy machine-specific absolute paths into a new deployment without checking where the database should be stored.

---

## 12. Available Scripts

The following scripts are defined in `package.json`:

| Command | Description |
|---|---|
| `bun run dev` | Start the Next.js development server on port 3000 |
| `bun run build` | Build the application and prepare standalone static assets |
| `bun run start` | Start the production standalone server |
| `bun run lint` | Run ESLint |
| `bun run db:push` | Push the Prisma schema to the configured database |
| `bun run db:generate` | Generate the Prisma Client |
| `bun run db:migrate` | Run Prisma development migrations |
| `bun run db:reset` | Reset the development database |

**Note:** `db:push` and especially `db:reset` can affect existing database data. Use them carefully.

---

## 13. Security and Responsible Use

The project includes several application-level security measures:

- Farmer PINs are stored as salted scrypt hashes for the current password/PIN format.
- Login verification uses constant-time comparison for scrypt hashes.
- Session tokens are generated using cryptographically secure random bytes.
- Session cookies use `HttpOnly` and `SameSite` settings, with `Secure` enabled in production.
- Login attempts are rate-limited in the application process after repeated failures.
- API inputs are checked and constrained in relevant route handlers.
- Server-side AI and external-service calls are handled through backend routes rather than requiring provider credentials in frontend code.

### Responsible AI Usage

AI-generated recommendations and image analysis are informational and may not always be correct. Farmers should confirm important decisions with qualified agricultural experts, especially before applying pesticides or chemical fertilizers.

---

## 14. Current Limitations

The following points are important when evaluating or deploying the current implementation:

1. **External service dependency:** AI, weather, market retrieval, and scheme discovery depend on the availability and behavior of external services.
2. **Market data freshness:** Live market records depend on successful synchronization. Reference/demo values may be used when live records are missing.
3. **AI accuracy:** Crop recommendations and disease analysis are AI-generated suggestions, not guaranteed diagnoses or outcomes.
4. **Weather coverage:** Forecast availability and accuracy depend on the selected location and upstream weather providers.
5. **Database deployment:** The current Prisma schema is configured for SQLite. Production deployments with multiple application instances should evaluate an appropriate shared database and persistence strategy.
6. **Background synchronization:** The market and scheme synchronization mechanisms depend on the server runtime and their configured execution paths. A production deployment should verify that scheduled work runs reliably.
7. **Authentication hardening:** The current login-attempt limiter is process-local. A multi-instance production deployment should use shared rate-limiting storage and additional operational security controls.

---

## 15. Future Enhancements

Potential improvements include:

- Add more regional languages and localized agricultural content.
- Expand verified government and agricultural data integrations.
- Improve market coverage and provide clearer data provenance for every price observation.
- Add configurable notifications for weather alerts and farm tasks.
- Improve offline access and synchronization for low-connectivity environments.
- Add richer farm analytics and season-wise expense reports.
- Integrate additional verified agricultural advisory datasets.
- Strengthen production monitoring, automated testing, and deployment workflows.
- Evaluate a scalable shared database for larger deployments.

---

## 16. Project Structure

A simplified view of the repository:

```text
.
├── prisma/
│   └── schema.prisma
├── public/
│   ├── logo.svg
│   └── application assets
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── ai/
│   │   │   ├── auth/
│   │   │   ├── farms/
│   │   │   ├── crops/
│   │   │   ├── market/
│   │   │   ├── weather/
│   │   │   ├── schemes/
│   │   │   ├── expenses/
│   │   │   ├── tasks/
│   │   │   └── chat/
│   │   ├── page.tsx
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── krishimitra/
│   │   │   ├── features/
│   │   │   ├── app-root.tsx
│   │   │   ├── home-view.tsx
│   │   │   ├── farm-view.tsx
│   │   │   ├── market-view.tsx
│   │   │   └── assistant-view.tsx
│   │   └── ui/
│   ├── hooks/
│   └── lib/
│       ├── auth.ts
│       ├── db.ts
│       ├── price-sync.ts
│       ├── scheme-sync.ts
│       ├── market-demo.ts
│       └── stores.ts
├── db/
├── package.json
├── bun.lock
├── next.config.ts
└── README.md
```

---

## 17. Team

**KrishiMitra AI — Project Team**

- **Mohammed umes R - Team leader**
- **Huzaifa: Member-1**
- **Mohammadsaad: Member-2**
- **Saqib :Member_3**

---

## 18. Disclaimer

KrishiMitra AI is an agricultural information and assistance platform. It is not a substitute for professional agronomists, government agricultural officers, laboratory testing, or official market notifications.

AI-generated outputs are suggestions and should be independently verified before making high-impact farming decisions. Market prices may be delayed, incomplete, or reference/demo values when live source records are unavailable. Always check the source and observation date.

---

<p align="center">
  <strong>KrishiMitra AI</strong><br />
  <em>Bringing smarter agricultural assistance closer to farmers.</em>
</p>
