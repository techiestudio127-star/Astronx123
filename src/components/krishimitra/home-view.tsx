"use client";

import React, { useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Bug,
  Calculator,
  CalendarDays,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSun,
  Droplets,
  FileText,
  FlaskConical,
  GraduationCap,
  Info,
  LineChart,
  MapPin,
  MapPinned,
  Mic,
  Moon,
  ScrollText,
  Snowflake,
  Sprout,
  Siren,
  Stethoscope,
  Sun,
  TriangleAlert,
  Umbrella,
  Wind,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { get, inr, num } from "@/lib/api-client";
import { useI18n, type TKey } from "@/lib/i18n";
import { useAppStore, type View } from "@/lib/stores";
import { cn } from "@/lib/utils";

const TXT = {
  en: {
    greetPrefix: "Hello",
    greetGeneric: "Hello, Farmer!",
    askTitle: "Ask KrishiMitra AI",
    askSub: "Speak in ಕನ್ನಡ / हिंदी / English",
    askHint: "Tap the mic to ask anything about your farm",
    details: "Details",
    weatherError: "Could not load weather. Please try again.",
    humidity: "Humidity",
    rain: "Rain",
    wind: "Wind",
    defaultPlace: "Bengaluru",
    recentCheck: "Recent crop check:",
    lastAdvice: "Last crop advice:",
    quickActions: "Quick Actions",
    farmCount: "Farms",
    landArea: "Land",
    activeCrops: "Active crops",
    totalExpenses: "Total expenses",
    openFarm: "Open My Farm",
    farmCtaTitle: "Get advice for your farm",
    farmCtaDesc: "Save your farm details to get personalized advice.",
    farmsError: "Could not load farm details. Please try again.",
  },
  kn: {
    greetPrefix: "ನಮಸ್ಕಾರ",
    greetGeneric: "ನಮಸ್ಕಾರ ರೈತರೇ!",
    askTitle: "ಕೃಷಿಮಿತ್ರ AI ಗೆ ಕೇಳಿ",
    askSub: "ಕನ್ನಡ / हिंदी / English ನಲ್ಲಿ ಮಾತನಾಡಿ",
    askHint: "ನಿಮ್ಮ ಹೊಲದ ಬಗ್ಗೆ ಏನನ್ನಾದರೂ ಕೇಳಲು ಮೈಕ್ ಒತ್ತಿ",
    details: "ವಿವರಗಳು",
    weatherError: "ಹವಾಮಾನ ಮಾಹಿತಿ ಸಿಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    humidity: "ಆರ್ದ್ರತೆ",
    rain: "ಮಳೆ",
    wind: "ಗಾಳಿ",
    defaultPlace: "ಬೆಂಗಳೂರು",
    recentCheck: "ಇತ್ತೀಚಿನ ಬೆಳೆ ಪರೀಕ್ಷೆ:",
    lastAdvice: "ಕೊನೆಯ ಬೆಳೆ ಸಲಹೆ:",
    quickActions: "ತ್ವರಿತ ಕ್ರಿಯೆಗಳು",
    farmCount: "ಹೊಲಗಳು",
    landArea: "ಭೂಮಿ",
    activeCrops: "ಸಕ್ರಿಯ ಬೆಳೆಗಳು",
    totalExpenses: "ಒಟ್ಟು ಖರ್ಚು",
    openFarm: "ನನ್ನ ಹೊಲ ತೆರೆಯಿರಿ",
    farmCtaTitle: "ವೈಯಕ್ತಿಕ ಸಲಹೆ ಪಡೆಯಿರಿ",
    farmCtaDesc: "ವೈಯಕ್ತಿಕ ಸಲಹೆಗಾಗಿ ನಿಮ್ಮ ಹೊಲದ ವಿವರಗಳನ್ನು ಉಳಿಸಿ.",
    farmsError: "ಹೊಲದ ಮಾಹಿತಿ ಸಿಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
  },
  hi: {
    greetPrefix: "नमस्ते",
    greetGeneric: "नमस्ते किसान!",
    askTitle: "कृषिमित्र AI से पूछें",
    askSub: "कन्नड़ / हिंदी / English में बोलें",
    askHint: "अपने खेत के बारे में पूछने के लिए माइक दबाएं",
    details: "विवरण",
    weatherError: "मौसम जानकारी नहीं मिली. कृपया फिर कोशिश करें.",
    humidity: "नमी",
    rain: "बारिश",
    wind: "हवा",
    defaultPlace: "बेंगलुरु",
    recentCheck: "हाल की फसल जांच:",
    lastAdvice: "पिछली फसल सलाह:",
    quickActions: "त्वरित क्रियाएं",
    farmCount: "खेत",
    landArea: "भूमि",
    activeCrops: "सक्रिय फसलें",
    totalExpenses: "कुल खर्च",
    openFarm: "मेरा खेत खोलें",
    farmCtaTitle: "व्यक्तिगत सलाह पाएं",
    farmCtaDesc: "व्यक्तिगत सलाह के लिए अपने खेत की जानकारी सेव करें.",
    farmsError: "खेत की जानकारी नहीं मिली. कृपया फिर कोशिश करें.",
  },
} as const;

const DEFAULT_LOC = { lat: 12.9716, lon: 77.5946 };

/** Stable no-op subscribe used by the hydration-safe mounted flag. */
const emptySubscribe = () => () => {};

const CONDITION_ICONS: Record<string, LucideIcon> = {
  sun: Sun,
  moon: Moon,
  "cloud-sun": CloudSun,
  "cloud-moon": CloudMoon,
  cloud: Cloud,
  "cloud-fog": CloudFog,
  "cloud-drizzle": CloudDrizzle,
  "cloud-rain": CloudRain,
  "cloud-lightning": CloudLightning,
  snowflake: Snowflake,
};

const ALERT_STYLES: Record<"info" | "warning" | "danger", string> = {
  danger: "border-destructive/30 bg-destructive/10 text-destructive",
  warning: "border-accent bg-accent text-accent-foreground",
  info: "border-primary/20 bg-primary/10 text-primary",
};

const ACTIONS: { view: View; icon: LucideIcon; key: TKey; tint: string }[] = [
  { view: "crop", icon: Sprout, key: "featCrop", tint: "bg-primary/10 text-primary" },
  { view: "disease", icon: Bug, key: "featDisease", tint: "bg-secondary/25 text-primary" },
  { view: "fertilizer", icon: FlaskConical, key: "featFertilizer", tint: "bg-accent/30 text-accent-foreground" },
  { view: "weather", icon: CloudSun, key: "featWeather", tint: "bg-primary/10 text-primary" },
  { view: "market", icon: LineChart, key: "featPrices", tint: "bg-secondary/25 text-primary" },
  { view: "finder", icon: MapPinned, key: "featFinder", tint: "bg-accent/30 text-accent-foreground" },
  { view: "calculator", icon: Calculator, key: "featCalculator", tint: "bg-primary/10 text-primary" },
  { view: "schemes", icon: ScrollText, key: "featSchemes", tint: "bg-secondary/25 text-primary" },
  { view: "calendar", icon: CalendarDays, key: "featCalendar", tint: "bg-accent/30 text-accent-foreground" },
  { view: "learning", icon: GraduationCap, key: "featLearning", tint: "bg-primary/10 text-primary" },
  { view: "emergency", icon: Siren, key: "featEmergency", tint: "bg-destructive/10 text-destructive" },
  { view: "report", icon: FileText, key: "featReport", tint: "bg-secondary/25 text-primary" },
];

interface FarmSummary {
  id: string;
  name: string;
  village: string | null;
  district: string | null;
  landArea: number;
  areaUnit: string;
  latitude: number | null;
  longitude: number | null;
  crops: { id: string; status: string }[];
  expenses: { id: string; amount: number }[];
}

interface FarmsResp {
  farms: FarmSummary[];
}

interface WeatherResp {
  current: {
    temp: number;
    feelsLike: number;
    humidity: number;
    windSpeed: number;
    rainChance: number;
    condition: string;
    conditionIcon: string;
    isDay: boolean;
  };
  alerts: { level: "info" | "warning" | "danger"; title: string; message: string }[];
}

/** Safely read the top diagnosis from the cached lastDisease result. */
function firstDiagnosis(v: unknown): string | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const dx = o.diagnoses;
  if (Array.isArray(dx) && dx.length > 0 && dx[0] && typeof dx[0] === "object") {
    const name = (dx[0] as Record<string, unknown>).name;
    if (typeof name === "string" && name.trim()) return name;
  }
  if (typeof o.diagnosis === "string" && o.diagnosis.trim()) return o.diagnosis;
  return null;
}

/** Safely read the first recommended crop name from the cached lastCropRec result. */
function firstCropName(v: unknown): string | null {
  if (!v || typeof v !== "object") return null;
  const crops = (v as Record<string, unknown>).crops;
  if (Array.isArray(crops) && crops.length > 0 && crops[0] && typeof crops[0] === "object") {
    const name = (crops[0] as Record<string, unknown>).name;
    if (typeof name === "string" && name.trim()) return name;
  }
  return null;
}

function Metric({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-primary/5 px-2.5 py-2">
      <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0">
        <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
        <p className="whitespace-nowrap text-sm font-semibold leading-tight">{value}</p>
      </div>
    </div>
  );
}

export default function HomeView() {
  const { lang, t } = useI18n();
  const s = TXT[lang];
  const user = useAppStore((st) => st.user);
  const sessionChecked = useAppStore((st) => st.sessionChecked);
  const lastDisease = useAppStore((st) => st.lastDisease);
  const lastCropRec = useAppStore((st) => st.lastCropRec);
  const setView = useAppStore((st) => st.setView);

  // Hydration-safe "client mounted" flag; HomeView is client-rendered only,
  // but this keeps the localized date (a live value) out of any SSR pass.
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const dateLocale = lang === "kn" ? "kn-IN" : lang === "hi" ? "hi-IN" : "en-IN";
  const dateStr = mounted
    ? new Date().toLocaleDateString(dateLocale, {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "";

  // Farms (logged-in users only) - shared cache with My Farm view.
  // Waits for the session check so a stale persisted user with a dead
  // cookie never fires a doomed request (mobile "Could not load farm
  // details" bug).
  const farmsQ = useQuery({
    queryKey: ["farms"],
    queryFn: () => get<FarmsResp>("/api/farms"),
    enabled: !!user && sessionChecked,
  });

  // Weather location: first farm's coordinates, else default Bengaluru.
  const farm = farmsQ.data?.farms?.[0];
  const lat = farm?.latitude ?? DEFAULT_LOC.lat;
  const lon = farm?.longitude ?? DEFAULT_LOC.lon;
  const placeName = farm ? farm.village || farm.district || farm.name : s.defaultPlace;

  const weatherQ = useQuery({
    queryKey: ["weather-mini", lat, lon, lang],
    queryFn: () => get<WeatherResp>(`/api/weather?lat=${lat}&lon=${lon}&lang=${lang}`),
    staleTime: 10 * 60 * 1000,
  });

  const diagnosis = firstDiagnosis(lastDisease);
  const cropName = firstCropName(lastCropRec);

  const farms = farmsQ.data?.farms ?? [];
  const totalLand = farms.reduce((acc, f) => acc + (typeof f.landArea === "number" ? f.landArea : 0), 0);
  const landUnit = farms[0]?.areaUnit === "hectare" ? "ha" : "acre";
  const activeCrops = farms.reduce(
    (acc, f) => acc + (f.crops?.filter((c) => c.status === "active").length ?? 0),
    0
  );
  const totalExpenses = farms.reduce(
    (acc, f) => acc + (f.expenses?.reduce((x, e) => x + (typeof e.amount === "number" ? e.amount : 0), 0) ?? 0),
    0
  );
  const stats = [
    { label: s.farmCount, value: String(farms.length) },
    { label: s.landArea, value: `${num(totalLand, 1)} ${landUnit}` },
    { label: s.activeCrops, value: String(activeCrops) },
    { label: s.totalExpenses, value: inr(totalExpenses, true) },
  ];

  const greeting = user ? `${s.greetPrefix}, ${user.name}!` : s.greetGeneric;
  const current = weatherQ.data?.current;
  const WeatherIcon = current ? CONDITION_ICONS[current.conditionIcon] ?? CloudSun : CloudSun;
  const alerts = (weatherQ.data?.alerts ?? []).slice(0, 2);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="space-y-4"
    >
      {/* 1. Greeting */}
      <section aria-label={s.greetGeneric} className="rounded-2xl border bg-card p-4 sm:p-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{greeting}</h1>
        {dateStr ? (
          <p className="mt-1 text-sm text-muted-foreground">{dateStr}</p>
        ) : (
          <Skeleton className="mt-1.5 h-4 w-44" />
        )}
      </section>

      {/* 2. Big voice card */}
      <section
        aria-label={s.askTitle}
        className="rounded-2xl bg-gradient-to-br from-primary to-primary/80 p-6 text-center text-primary-foreground shadow-md"
      >
        <h2 className="text-lg font-bold sm:text-xl">{s.askTitle}</h2>
        <button
          type="button"
          onClick={() => setView("assistant")}
          aria-label={s.askTitle}
          className="mx-auto mt-5 flex h-20 w-20 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg transition-transform hover:scale-105 active:scale-95"
        >
          <Mic className="h-9 w-9" aria-hidden />
        </button>
        <p className="mt-3 text-sm text-primary-foreground/85">{s.askSub}</p>
        <p className="mt-1 text-xs text-primary-foreground/70">{s.askHint}</p>
      </section>

      {/* 3. Weather mini card */}
      <section aria-label={t("featWeather")} className="rounded-2xl border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">{t("featWeather")}</h2>
          <Button
            variant="ghost"
            size="sm"
            className="min-h-11 px-3 text-sm font-semibold text-primary"
            onClick={() => setView("weather")}
          >
            {s.details}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Button>
        </div>

        {weatherQ.isLoading ? (
          <div className="mt-2 space-y-2" aria-hidden>
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : weatherQ.isError || !current ? (
          <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5">
            <p className="text-sm text-destructive">{s.weatherError}</p>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 shrink-0 px-3"
              onClick={() => weatherQ.refetch()}
            >
              {t("retry")}
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-1 flex items-center gap-1.5 text-sm">
              <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden />
              <span className="font-semibold">{placeName}</span>
              <span className="text-muted-foreground" aria-hidden>
                ·
              </span>
              <span className="truncate text-muted-foreground">{current.condition}</span>
            </div>
            <div className="mt-2 flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                <WeatherIcon className="h-9 w-9 text-primary" aria-hidden />
              </div>
              <p className="text-4xl font-bold tracking-tight">{Math.round(current.temp)}°</p>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Metric icon={Droplets} label={s.humidity} value={`${Math.round(current.humidity)}%`} />
              <Metric icon={Umbrella} label={s.rain} value={`${Math.round(current.rainChance)}%`} />
              <Metric icon={Wind} label={s.wind} value={`${Math.round(current.windSpeed)} km/h`} />
            </div>
            {alerts.length > 0 && (
              <div className="mt-3 space-y-2">
                {alerts.map((a, i) => (
                  <div
                    key={`${a.level}-${i}`}
                    className={cn("flex items-start gap-2 rounded-xl border px-3 py-2 text-xs", ALERT_STYLES[a.level])}
                  >
                    {a.level === "info" ? (
                      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    ) : (
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    )}
                    <div>
                      <p className="font-bold leading-snug">{a.title}</p>
                      <p className="leading-snug opacity-90">{a.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* 4. Smart tips (only when the farmer has past AI results) */}
      {(diagnosis || cropName) && (
        <section aria-label={s.quickActions} className="divide-y divide-border/60 rounded-2xl border bg-card">
          {diagnosis && (
            <button
              type="button"
              onClick={() => setView("disease")}
              className="flex w-full items-center gap-3 p-3.5 text-left transition-colors hover:bg-accent/50"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary/25 text-primary">
                <Stethoscope className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 text-sm">
                <span className="font-semibold">{s.recentCheck}</span> {diagnosis}
              </span>
              <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            </button>
          )}
          {cropName && (
            <button
              type="button"
              onClick={() => setView("crop")}
              className="flex w-full items-center gap-3 p-3.5 text-left transition-colors hover:bg-accent/50"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/30 text-accent-foreground">
                <Sprout className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 text-sm">
                <span className="font-semibold">{s.lastAdvice}</span> {cropName}
              </span>
              <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            </button>
          )}
        </section>
      )}

      {/* 5. Quick actions grid */}
      <section aria-label={s.quickActions}>
        <h2 className="text-base font-bold sm:text-lg">{s.quickActions}</h2>
        <div
          role="group"
          aria-label={s.quickActions}
          className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4"
        >
          {ACTIONS.map((a) => (
            <button
              key={a.view}
              type="button"
              onClick={() => setView(a.view)}
              aria-label={t(a.key)}
              className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border border-border/70 bg-card p-3 text-center transition-all hover:border-primary/40 hover:shadow-md active:scale-[0.98]"
            >
              <span className={cn("flex h-11 w-11 items-center justify-center rounded-full", a.tint)}>
                <a.icon className="h-6 w-6" aria-hidden />
              </span>
              <span className="text-xs font-medium leading-snug">{t(a.key)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 6. My Farm card */}
      {user ? (
        <section aria-label={t("navFarm")} className="rounded-2xl border bg-card p-4">
          <h2 className="text-base font-bold">{t("navFarm")}</h2>
          {farmsQ.isLoading ? (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-hidden>
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : farmsQ.isError ? (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5">
              <p className="text-sm text-destructive">{s.farmsError}</p>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11 shrink-0 px-3"
                onClick={() => farmsQ.refetch()}
              >
                {t("retry")}
              </Button>
            </div>
          ) : (
            <>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {stats.map((st) => (
                  <div key={st.label} className="rounded-xl bg-primary/5 px-3 py-2.5">
                    <p className="text-lg font-bold leading-tight text-primary">{st.value}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{st.label}</p>
                  </div>
                ))}
              </div>
              <Button className="mt-3 min-h-11 w-full text-sm" onClick={() => setView("farm")}>
                {s.openFarm}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
            </>
          )}
        </section>
      ) : (
        <section aria-label={s.farmCtaTitle} className="rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Sprout className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold">{s.farmCtaTitle}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.farmCtaDesc}</p>
              <div className="mt-3 flex gap-2">
                <Button className="min-h-11 flex-1" onClick={() => setView("profile")}>
                  {t("login")}
                </Button>
                <Button variant="outline" className="min-h-11 flex-1" onClick={() => setView("profile")}>
                  {t("register")}
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}
    </motion.div>
  );
}
