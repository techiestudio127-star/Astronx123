# KrishiMitra AI – Shared Contracts (for all agents)

IMPORTANT RULES FOR ALL AGENTS:
- NEVER edit: src/app/page.tsx, src/app/layout.tsx, src/app/globals.css, src/lib/stores.ts,
  src/lib/i18n.tsx, src/lib/api-client.ts, src/lib/auth.ts, src/lib/karnataka.ts,
  src/components/krishimitra/app-root.tsx, src/components/krishimitra/providers.tsx
- ONLY create/edit the files assigned to you.
- TypeScript strict. Use existing shadcn/ui components in src/components/ui.
- No emojis in code. No TODO placeholders. No fake buttons.
- Use `"use client"` at top of every view component.
- Styling: Tailwind classes with shadcn tokens (bg-primary, text-muted-foreground, etc).
  Agriculture theme is already set: primary=deep green, secondary=leaf green, accent=warm yellow.
- Icons: lucide-react only.
- Currency helper: `import { inr, num } from "@/lib/api-client"` (inr(12345) => "₹12,345", inr(x,true) => "₹12.3K").
- API calls: `import { get, post, patch, del, api, compressImage, ApiError } from "@/lib/api-client"`.
- i18n: `import { useI18n, pick } from "@/lib/i18n"`. In components:
  ```tsx
  const { lang, t } = useI18n();
  // global keys: t("save"), t("cancel"), t("back"), t("loading"), t("delete"), t("add"),
  // t("offline"), t("online"), t("login"), t("register"), t("logout"), t("disclaimerAI"),
  // t("featCrop"), t("featDisease"), t("featFertilizer"), t("featWeather"), t("featPrices"),
  // t("featFinder"), t("featCalculator"), t("featSchemes"), t("featCalendar"),
  // t("featLearning"), t("featEmergency"), t("featReport")
  // Module text: define inline trilingual dicts:
  const TXT = {
    en: { title: "..." },
    kn: { title: "..." },
    hi: { title: "..." },
  } as const;
  const s = TXT[lang];
  ```
- Navigation: `import { useAppStore, type View } from "@/lib/stores"` – `const setView = useAppStore(s => s.setView); setView("crop")`.
- Current farmer: `const user = useAppStore(s => s.user)` (null = guest). `const online = useAppStore(s => s.online)`.
- Toasts: `import { toast } from "sonner"` (available).
- Loading states: use shadcn Skeleton or spinner div `animate-spin rounded-full border-4 border-primary border-t-transparent`.
- Each view component must be the DEFAULT export of its file with the exact name in its spec.
- Every async action needs loading + error + empty states. Show actionable error text in current language.
- Mobile-first: large touch targets (min-h-11), big readable text (base 16px), cards p-4/p-6, gap-4/gap-6.
- Charts: recharts (`import { BarChart, ... } from "recharts"`).

## STORES (src/lib/stores.ts)
```ts
type View = "home"|"farm"|"assistant"|"market"|"profile"|"crop"|"disease"|"fertilizer"|
  "weather"|"calculator"|"finder"|"schemes"|"calendar"|"learning"|"emergency"|"report";
interface FarmerInfo { id: string; name: string; phone: string; language: Lang }
useAppStore: { lang, setLang, entered, setEntered, view, setView, user, setUser, online, setOnline,
  lastCropRec, setLastCropRec, lastDisease, setLastDisease }
```

## DATABASE MODELS (Prisma, SQLite via `import { db } from "@/lib/db"`)
- Farmer { id, name, phone (unique), pinHash, language, sessionToken }
- Farm { id, farmerId, name, village, district, state, landArea, areaUnit("acre"|"hectare"), soilType?, soilPh?, irrigation?, latitude?, longitude?, createdAt, updatedAt }
- CropRecord { id, farmId, cropName, variety?, sowingDate?, harvestDate?, status("planned"|"active"|"harvested"), expectedYield?, expectedPrice?, notes?, createdAt }
- Expense { id, farmId, category("seed"|"fertilizer"|"pesticide"|"labour"|"irrigation"|"transport"|"equipment"|"other"), amount, note?, date, createdAt }
- DiseaseReport { id, farmId?, cropName, imageData?(data-url), diagnosis, confidence?, severity?, recommendations?(JSON string), createdAt }
- FarmTask { id, farmId, title, category("sowing"|"irrigation"|"fertilizer"|"pest"|"harvest"|"general"), dueDate?, done, createdAt }
- ChatMessage { id, farmerId, role("user"|"assistant"), content, language, createdAt }
- SavedMarket { id, farmerId, name, district, address?, createdAt }

## API CONTRACT (all JSON; auth via httpOnly cookie `km_session`)

### Auth
- POST /api/auth/register  {name, phone(10-13 digits), pin(4-6 digits), language("kn"|"hi"|"en")}
  => 200 {farmer: FarmerInfo}  (sets cookie)
  => 400 {error} invalid; 409 {error} phone_exists
- POST /api/auth/login     {phone, pin} => {farmer} | 401 {error: "invalid_credentials"}
- POST /api/auth/logout    => {ok: true}
- GET  /api/auth/me        => {farmer: FarmerInfo|null}

### Farms (require login, else 401 {error:"auth_required"})
- GET    /api/farms => {farms: (Farm & {crops: CropRecord[], expenses: Expense[], tasks: FarmTask[], diseaseReports: DiseaseReport[]})[]}
- POST   /api/farms {name, village?, district?, state?, landArea, areaUnit, soilType?, soilPh?, irrigation?, latitude?, longitude?} => {farm}
- GET    /api/farms/[id] => {farm with includes}
- PATCH  /api/farms/[id] (same fields optional) => {farm}
- DELETE /api/farms/[id] => {ok: true}

### Crop records
- POST   /api/crops {farmId, cropName, variety?, sowingDate?(ISO), harvestDate?(ISO), status, expectedYield?, expectedPrice?, notes?} => {crop}
- PATCH  /api/crops/[id] => {crop}
- DELETE /api/crops/[id] => {ok:true}

### Expenses
- POST   /api/expenses {farmId, category, amount>0, note?, date?(ISO)} => {expense}
- DELETE /api/expenses/[id] => {ok:true}

### Tasks
- POST   /api/tasks {farmId, title, category?, dueDate?(ISO)} => {task}
- PATCH  /api/tasks/[id] {done?, title?, dueDate?} => {task}
- DELETE /api/tasks/[id] => {ok:true}

### Disease reports
- GET    /api/disease-reports => {reports} (for logged-in farmer, newest first)
- POST   /api/disease-reports {farmId?, cropName, imageData?(<=2MB data-url), diagnosis, confidence?, severity?, recommendations?(JSON string)} => {report}
- DELETE /api/disease-reports/[id] => {ok:true}

### Chat (assistant history)
- GET  /api/chat => {messages: [{id, role, content, language, createdAt}]} (guest: {messages: []})
- POST /api/chat {message, language, context?} => {reply}  (AI answer via LLM; saves both msgs if logged in)
- DELETE /api/chat => {ok:true} (clears history)

### AI (all may take 5-30s; always show loading)
- POST /api/ai/crop-recommend {state, district, village?, soilType?, soilPh?, landArea, areaUnit,
        irrigation("rainfed"|"canal"|"borewell"|"drip"|"sprinkler"), season("kharif"|"rabi"|"summer"),
        budget, language} =>
  200 { crops: [{ name, nameKn, nameHi, why, durationDays, seedCost, fertilizerNeeds, waterNeeds,
        estExpenses, yieldLow, yieldHigh, yieldUnit, revenueLow, revenueHigh, profitLow, profitHigh,
        risks: string[], tips: string[], suitability: number(0-100) } x3],
        assumptions: string[], disclaimer: string }
  Errors => 502 {error}
- POST /api/ai/disease-detect {imageDataUrl(jpeg/png, client-compressed), cropName, language} =>
  200 { qualityWarning?: string,
        diagnoses: [{ name, type("disease"|"pest"|"deficiency"|"damage"), confidence(0-1),
        symptoms: string[], causes: string[], actions: string[], prevention: string[],
        severity("low"|"medium"|"high"), consultExpert: boolean }],
        disclaimer: string }
  Errors => 502 {error}
- POST /api/ai/fertilizer {crop, stage("sowing"|"vegetative"|"flowering"|"fruiting"|"harvest"),
        soilType?, soilPh?, issue?, soilTestInfo?, organicFirst(boolean), language} =>
  200 { organic: [{name, how, when}], chemical: [{name, how, when, caution?}],
        pestControl: [{name, how, when}], ipm: string[], safety: string[], environmental: string[],
        disclaimer: string }
  Errors => 502 {error}
- POST /api/ai/fertilizer is organic-first when organicFirst=true (organic items listed before chemical).

### Weather (real API: Open-Meteo)
- GET /api/weather?lat=..&lon=..&lang=kn|hi|en =>
  200 { current: {temp, feelsLike, humidity, windSpeed, rainChance, condition, conditionIcon, isDay},
        daily: [{date, minTemp, maxTemp, rainChance, condition, conditionIcon} x7],
        alerts: [{level("info"|"warning"|"danger"), title, message} x0..n],
        farmingTips: string[], source: "Open-Meteo", fetchedAt: ISO }
  Errors => 400/502 {error}
- GET /api/weather/geocode?q=<place> => {results: [{name, lat, lon, admin1, country}]}

### Voice (AI agent owns these)
- POST /api/ai/tts {text(<=2000 chars), language("kn"|"hi"|"en")} =>
  200 { audioBase64: string, mime: "audio/wav"|"audio/mpeg" } on success
  200 { fallback: true } when SDK TTS cannot speak the language -> client uses browser speechSynthesis
  Errors => 502 {error}
- POST /api/ai/asr {audioBase64, mimeType("audio/webm"|"audio/mp4"|"audio/wav"), language} =>
  200 { text: string } | 400 {error: "no_speech"} | 502 {error}

### Market
- GET /api/market/prices?crop=<name>&district=<district>&lang=.. =>
  200 { source: "demo"|"data.gov.in", fetchedAt: ISO, priceDate: "YYYY-MM-DD", isLive: boolean,
        note: string,
        prices: [{crop, market, district, min, max, modal, unit:"₹/quintal"}],
        history: [{date, modal} x~30 for the selected crop averaged],
        crops: string[] (available crop list) }
  When !isLive the UI MUST show the note + "Demo data" badge; never present as live.
- GET /api/market/markets?lat=&lon=&district=&crop= =>
  200 { markets: [{id, name, district, type, lat, lon, address, crops: string[], distanceKm?}] }
  (sorted by distance when lat/lon given; else filtered by district)
