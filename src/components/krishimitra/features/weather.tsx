"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Sun, Moon, CloudSun, CloudMoon, Cloud, CloudFog, CloudDrizzle, CloudRain,
  CloudRainWind, Snowflake, CloudLightning, MapPin, Droplets, Wind, Umbrella,
  AlertTriangle, Info, Sprout, Search, LocateFixed, RefreshCw, WifiOff,
  CloudSunRain,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useAppStore } from "@/lib/stores";
import { get } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/* ---------------------------------- types --------------------------------- */

interface GeoResult {
  name: string;
  lat: number;
  lon: number;
  admin1?: string;
  country?: string;
}

interface WeatherAlert {
  level: "info" | "warning" | "danger";
  title: string;
  message: string;
}

interface WeatherData {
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
  daily: {
    date: string;
    minTemp: number;
    maxTemp: number;
    rainChance: number;
    condition: string;
    conditionIcon: string;
  }[];
  alerts: WeatherAlert[];
  farmingTips: string[];
  source: string;
  fetchedAt: string;
}

interface Loc {
  name: string;
  lat: number;
  lon: number;
}

const DEFAULT_LOC: Loc = { name: "Bengaluru", lat: 12.9716, lon: 77.5946 };

/* ------------------------------- icon mapping ------------------------------ */

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  sun: Sun,
  moon: Moon,
  "cloud-sun": CloudSun,
  "cloud-moon": CloudMoon,
  cloud: Cloud,
  "cloud-fog": CloudFog,
  "cloud-drizzle": CloudDrizzle,
  "cloud-rain": CloudRain,
  "cloud-rain-wind": CloudRainWind,
  snowflake: Snowflake,
  "cloud-lightning": CloudLightning,
};

function WeatherIcon({ icon, className }: { icon?: string; className?: string }) {
  const Cmp = (icon && ICON_MAP[icon]) || CloudSun;
  return <Cmp className={className} />;
}

/* ---------------------------------- text ---------------------------------- */

const TXT = {
  en: {
    heading: "Weather & Alerts",
    searchPlaceholder: "Search village, town or district...",
    useMyLocation: "Use my location",
    myLocation: "My location",
    updated: "Updated",
    feelsLike: "Feels like",
    humidity: "Humidity",
    wind: "Wind",
    rainChance: "Rain chance",
    forecast7: "Weather forecast",
    today: "Today",
    farmingTips: "Farming tips",
    noResults: "No places found",
    gettingLocation: "Getting your location...",
    located: "Location set",
    geoDenied: "Location permission denied. Please search your place instead.",
    geoUnavailable: "Location not available on this device. Please search instead.",
    offlineMsg: "Weather needs internet. Your saved farm data still works offline.",
    errorMsg: "Could not load weather right now. Please try again.",
  },
  kn: {
    heading: "ಹವಾಮಾನ ಎಚ್ಚರಿಕೆ",
    searchPlaceholder: "ಹಳ್ಳಿ, ಪಟ್ಟಣ ಅಥವಾ ಜಿಲ್ಲೆ ಹುಡುಕಿ...",
    useMyLocation: "ನನ್ನ ಸ್ಥಳ ಬಳಸಿ",
    myLocation: "ನನ್ನ ಸ್ಥಳ",
    updated: "ಅಪ್‌ಡೇಟ್",
    feelsLike: "ಅನಿಸುವ ತಾಪಮಾನ",
    humidity: "ಆರ್ದ್ರತೆ",
    wind: "ಗಾಳಿ",
    rainChance: "ಮಳೆ ಸಾಧ್ಯತೆ",
    forecast7: "ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ",
    today: "ಇಂದು",
    farmingTips: "ಕೃಷಿ ಸಲಹೆಗಳು",
    noResults: "ಯಾವುದೇ ಸ್ಥಳ ಸಿಗಲಿಲ್ಲ",
    gettingLocation: "ನಿಮ್ಮ ಸ್ಥಳ ಪತ್ತೆ ಮಾಡಲಾಗುತ್ತಿದೆ...",
    located: "ಸ್ಥಳ ಸಿದ್ಧವಾಗಿದೆ",
    geoDenied: "ಸ್ಥಳದ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬದಲಾಗಿ ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಹುಡುಕಿ.",
    geoUnavailable: "ಈ ಸಾಧನದಲ್ಲಿ ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ. ಬದಲಾಗಿ ಹುಡುಕಿ.",
    offlineMsg: "ಹವಾಮಾನಕ್ಕೆ ಇಂಟರ್ನೆಟ್ ಬೇಕು. ನಿಮ್ಮ ಉಳಿಸಿದ ಹೊಲದ ಮಾಹಿತಿ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿಯೂ ಕೆಲಸ ಮಾಡುತ್ತದೆ.",
    errorMsg: "ಹವಾಮಾನ ತರಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮರುಪ್ರಯತ್ನಿಸಿ.",
  },
  hi: {
    heading: "मौसम व चेतावनी",
    searchPlaceholder: "गाँव, कस्बा या जिला खोजें...",
    useMyLocation: "मेरा स्थान उपयोग करें",
    myLocation: "मेरा स्थान",
    updated: "अपडेट",
    feelsLike: "महसूस होता है",
    humidity: "नमी",
    wind: "हवा",
    rainChance: "बारिश की संभावना",
    forecast7: "मौसम पूर्वानुमान",
    today: "आज",
    farmingTips: "कृषि सुझाव",
    noResults: "कोई जगह नहीं मिली",
    gettingLocation: "आपकी लोकेशन पता की जा रही है...",
    located: "लोकेशन सेट है",
    geoDenied: "लोकेशन की अनुमति नहीं मिली। कृपया अपनी जगह खोजें।",
    geoUnavailable: "इस डिवाइस पर लोकेशन उपलब्ध नहीं है। कृपया खोजें।",
    offlineMsg: "मौसम के लिए इंटरनेट चाहिए। आपका सेव किया गया खेत डेटा ऑफ़लाइन भी काम करता है।",
    errorMsg: "मौसम लोड नहीं हो सका। कृपया फिर कोशिश करें।",
  },
} as const;

/* -------------------------------- component -------------------------------- */

export default function WeatherView() {
  const { lang, t } = useI18n();
  const s = TXT[lang];
  const online = useAppStore((st) => st.online);

  const [loc, setLoc] = useState<Loc>(DEFAULT_LOC);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [updatedTime, setUpdatedTime] = useState("");
  const searchRef = useRef<HTMLDivElement | null>(null);

  /* persist chosen location */
  useEffect(() => {
    try {
      const raw = localStorage.getItem("km-weather-loc");
      if (raw) {
        const parsed = JSON.parse(raw) as Loc;
        if (parsed && typeof parsed.lat === "number" && typeof parsed.lon === "number" && parsed.name) {
          setLoc(parsed);
        }
      }
    } catch {
      /* ignore corrupted storage */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("km-weather-loc", JSON.stringify(loc));
    } catch {
      /* ignore quota errors */
    }
  }, [loc]);

  /* debounce search input 400ms */
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  /* close suggestion list on outside click */
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  /* geocode search */
  const geo = useQuery({
    queryKey: ["weather-geocode", debouncedQ],
    queryFn: () => get<{ results: GeoResult[] }>(`/api/weather/geocode?q=${encodeURIComponent(debouncedQ)}`),
    enabled: debouncedQ.length >= 2,
    staleTime: 5 * 60_000,
  });

  /* weather data */
  const weather = useQuery({
    queryKey: ["weather", loc.lat, loc.lon, lang],
    queryFn: () => get<WeatherData>(`/api/weather?lat=${loc.lat}&lon=${loc.lon}&lang=${lang}`),
    staleTime: 10 * 60_000,
  });

  /* live "Updated hh:mm" clock (client only, avoids SSR mismatch) */
  useEffect(() => {
    const tick = () => setUpdatedTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    tick();
    const interval = setInterval(tick, 60_000);
    return () => clearInterval(interval);
  }, [weather.dataUpdatedAt]);

  const daily = weather.data?.daily ?? [];

  const dayNames = useMemo(
    () =>
      daily.map((d, i) => {
        if (i === 0) return s.today;
        const date = new Date(d.date.length <= 10 ? `${d.date}T12:00:00` : d.date);
        return Number.isNaN(date.getTime())
          ? d.date
          : date.toLocaleDateString(undefined, { weekday: "short" });
      }),
    [daily, s.today]
  );

  function chooseResult(r: GeoResult) {
    setLoc({ name: r.name, lat: r.lat, lon: r.lon });
    setSearchInput("");
    setDebouncedQ("");
    setShowResults(false);
    toast.success(`${r.name}${r.admin1 ? `, ${r.admin1}` : ""}`);
  }

  function useMyLocation() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      toast.error(s.geoUnavailable);
      return;
    }
    toast.loading(s.gettingLocation, { id: "km-geo" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        toast.dismiss("km-geo");
        setLoc({
          name: s.myLocation,
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
        });
        setSearchInput("");
        toast.success(s.located);
      },
      (err) => {
        toast.dismiss("km-geo");
        if (err.code === err.PERMISSION_DENIED) toast.error(s.geoDenied);
        else toast.error(s.geoUnavailable);
      },
      { timeout: 10_000, maximumAge: 5 * 60_000 }
    );
  }

  const geoResults = geo.data?.results ?? [];

  return (
    <section aria-labelledby="weather-heading" className="flex flex-col gap-4">
      <h1 id="weather-heading" className="text-xl font-bold sm:text-2xl">{s.heading}</h1>

      {/* -------------------------- location bar -------------------------- */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div ref={searchRef} className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                type="search"
                inputMode="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setShowResults(true);
                }}
                onFocus={() => setShowResults(true)}
                placeholder={s.searchPlaceholder}
                aria-label={s.searchPlaceholder}
                className="h-11 pl-9 text-base"
              />
              {showResults && searchInput.trim().length >= 2 ? (
                <div className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-border bg-popover shadow-md">
                  {geo.isLoading ? (
                    <div className="flex flex-col gap-2 p-3">
                      <Skeleton className="h-9 w-full" />
                      <Skeleton className="h-9 w-3/4" />
                    </div>
                  ) : geo.error ? (
                    <p className="p-3 text-sm text-muted-foreground">{s.errorMsg}</p>
                  ) : geoResults.length === 0 ? (
                    <p className="p-3 text-sm text-muted-foreground">{s.noResults}</p>
                  ) : (
                    <ul>
                      {geoResults.slice(0, 8).map((r, i) => (
                        <li key={`${r.lat},${r.lon},${i}`}>
                          <button
                            type="button"
                            onClick={() => chooseResult(r)}
                            className="flex min-h-11 w-full flex-col items-start px-3 py-2 text-left hover:bg-accent/30"
                          >
                            <span className="text-sm font-medium">{r.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {[r.admin1, r.country].filter(Boolean).join(", ")}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>
            <Button
              type="button"
              variant="outline"
              className="h-11 gap-2 text-base"
              onClick={useMyLocation}
            >
              <LocateFixed className="h-5 w-5" aria-hidden />
              {s.useMyLocation}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ------------------------- header / meta -------------------------- */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 text-base font-semibold">
          <MapPin className="h-5 w-5 text-primary" aria-hidden />
          <span>{loc.name}</span>
        </div>
        {weather.data?.source ? (
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30">
            {weather.data.source}
          </Badge>
        ) : null}
        {updatedTime && !weather.isLoading ? (
          <span className="text-xs text-muted-foreground">
            {s.updated} {updatedTime}
          </span>
        ) : null}
      </div>

      {/* ---------------- offline / error / loading / data ---------------- */}
      {!online ? (
        <ErrorRetryCard
          icon={<WifiOff className="h-8 w-8 text-muted-foreground" aria-hidden />}
          message={s.offlineMsg}
          onRetry={() => weather.refetch()}
          retryLabel={t("retry")}
        />
      ) : weather.isLoading ? (
        <LoadingSkeleton />
      ) : weather.error ? (
        <ErrorRetryCard
          icon={<CloudSunRain className="h-8 w-8 text-muted-foreground" aria-hidden />}
          message={s.errorMsg}
          onRetry={() => weather.refetch()}
          retryLabel={t("retry")}
        />
      ) : weather.data ? (
        <>
          {/* alerts */}
          {weather.data.alerts.map((a, i) => (
            <div
              key={i}
              role="alert"
              className={cn(
                "flex items-start gap-3 rounded-lg border p-3",
                a.level === "danger" && "border-destructive bg-destructive/10 text-destructive",
                a.level === "warning" && "border-accent bg-accent/20 text-accent-foreground",
                a.level === "info" && "border-border bg-secondary/15 text-primary"
              )}
            >
              {a.level === "info" ? (
                <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              )}
              <div>
                <p className="font-bold">{a.title}</p>
                <p className="text-sm">{a.message}</p>
              </div>
            </div>
          ))}

          {/* current conditions */}
          <Card>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center gap-4">
                <WeatherIcon icon={weather.data.current.conditionIcon} className="h-14 w-14 shrink-0 text-primary" aria-hidden />
                <div>
                  <p className="text-5xl font-bold leading-none">{Math.round(weather.data.current.temp)}°C</p>
                  <p className="mt-2 text-sm text-muted-foreground">{weather.data.current.condition}</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat icon={CloudSun} label={s.feelsLike} value={`${Math.round(weather.data.current.feelsLike)}°C`} />
                <Stat icon={Droplets} label={s.humidity} value={`${Math.round(weather.data.current.humidity)}%`} />
                <Stat icon={Wind} label={s.wind} value={`${Math.round(weather.data.current.windSpeed)} km/h`} />
                <Stat icon={Umbrella} label={s.rainChance} value={`${Math.round(weather.data.current.rainChance)}%`} />
              </div>
            </CardContent>
          </Card>

          {/* 7-day forecast */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{s.forecast7}</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div
                className="fc-grid flex gap-3 overflow-x-auto pb-1 md:grid md:overflow-visible"
                style={{ "--fc-cols": Math.max(daily.length, 1) } as React.CSSProperties}
              >
                {daily.map((d, i) => (
                  <div
                    key={d.date}
                    className="flex min-w-[86px] shrink-0 flex-col items-center gap-1.5 rounded-lg border border-border/60 bg-muted/30 p-3 text-center md:min-w-0"
                  >
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {dayNames[i]}
                    </span>
                    <WeatherIcon icon={d.conditionIcon} className="h-7 w-7 text-primary" aria-hidden />
                    <span className="text-sm font-bold">{Math.round(d.maxTemp)}°</span>
                    <span className="text-xs text-muted-foreground">{Math.round(d.minTemp)}°</span>
                    <span className="flex items-center gap-0.5 text-xs text-primary">
                      <Umbrella className="h-3 w-3" aria-hidden />
                      {Math.round(d.rainChance)}%
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* farming tips */}
          {weather.data.farmingTips.length > 0 ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sprout className="h-5 w-5 text-primary" aria-hidden />
                  {s.farmingTips}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <ul className="list-disc space-y-1.5 pl-5 text-sm">
                  {weather.data.farmingTips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

/* --------------------------------- helpers -------------------------------- */

function Stat({
  icon: Icon, label, value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-muted/40 p-3">
      <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-bold">{value}</p>
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-44 w-full rounded-xl" />
    </div>
  );
}

function ErrorRetryCard({
  icon, message, onRetry, retryLabel,
}: {
  icon: React.ReactNode;
  message: string;
  onRetry: () => void;
  retryLabel: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
        {icon}
        <p className="text-sm text-muted-foreground">{message}</p>
        <Button type="button" variant="outline" className="min-h-11 gap-2" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden />
          {retryLabel}
        </Button>
      </CardContent>
    </Card>
  );
}
