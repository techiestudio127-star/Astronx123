"use client";

/**
 * Nearby Markets - zero-search, crop-driven finder.
 *
 * The old district/crop pickers + Search button are gone. Results load
 * automatically and are ranked from the farmer's Farm Profile crops:
 * APMC yards that genuinely trade those crops (with live AGMARKNET demand
 * recorded by the daily sync) sit at the top, then other crop matches,
 * then the remaining APMC yards by distance.
 */

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  MapPin, MapPinned, LocateFixed, Navigation, LineChart,
  Truck, WifiOff, Store, SearchX, Sprout, Flame, Trophy, CircleUserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useAppStore } from "@/lib/stores";
import { get } from "@/lib/api-client";
import { distanceKm, directionsUrl } from "@/lib/karnataka";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/* ---------------------------------- types --------------------------------- */

interface LiveDemandRow {
  crop: string;
  market: string;
  district: string;
  priceDate: string;
  modal: number;
  min: number;
  max: number;
  unit: string;
  source: string;
}

interface MarketItem {
  id: string;
  name: string;
  district: string;
  type: string;
  lat: number;
  lon: number;
  address: string;
  crops: string[];
  distanceKm?: number;
  matchedCrops: string[];
  matchScore: number;
  rankGroup: "A" | "B" | "C";
  liveDemand: LiveDemandRow[];
}

interface ProfileCrop {
  cropName: string;
  status: string;
}

interface ProfileFarm {
  id: string;
  district?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  crops: ProfileCrop[];
}

const TXT = {
  en: {
    heading: "Nearby Markets",
    intro: "Ranked automatically from your Farm Profile crops - APMC yards trading your crops come first, with live mandi demand shown where recorded.",
    yourCrops: "Crops from your Farm Profile",
    noCropsProvided: "data is not provided by farmer",
    locLabel: "Distance from",
    locFarm: "your farm profile",
    locDevice: "your current location",
    locNone: "location not set - distances hidden",
    useMyLocation: "Use my location",
    gettingLocation: "Getting your location...",
    located: "Location set",
    geoDenied: "Location permission denied. Distances stay hidden.",
    geoUnavailable: "Location not available on this device. Distances stay hidden.",
    bestMatch: "Best for your crops",
    tradesYour: "Trades your crops",
    liveDemand: "Live demand",
    liveDemandRow: (crop: string, modal: string, unit: string, date: string) =>
      `${crop}: ${modal} ${unit} on ${date}`,
    matchesFound: (n: number) => `${n} markets trade your crops`,
    resultsCount: "markets found",
    guestNote: "Log in and add your crops in My Farm - then markets that trade YOUR crops rank to the top automatically.",
    goFarm: "My Farm",
    nearest: "Nearest market",
    weighNote: "Weigh price AND transport cost before choosing.",
    directions: "Directions",
    checkPrices: "Check prices",
    km: "km",
    offlineMsg: "Market search needs internet. Please connect and try again.",
    errorMsg: "Could not load markets. Please try again.",
    empty: "No markets found. Please try again.",
  },
  kn: {
    heading: "ಹತ್ತಿರದ ಮಾರುಕಟ್ಟೆಗಳು",
    intro: "ನಿಮ್ಮ ಹೊಲದ ಪ್ರೊಫೈಲ್ ಬೆಳೆಗಳ ಪ್ರಕಾರ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಕ್ರಮ - ನಿಮ್ಮ ಬೆಳೆಗಳನ್ನು ಖರೀದಿಸುವ APMC ಠಾಣೆಗಳು ಮೊದಲು ಬರುತ್ತವೆ, ದಾಖಲಾದ ನೇರ ಬೇಡಿಕೆ ಜೊತೆ.",
    yourCrops: "ನಿಮ್ಮ ಹೊಲದ ಪ್ರೊಫೈಲ್ ಬೆಳೆಗಳು",
    noCropsProvided: "data is not provided by farmer",
    locLabel: "ದೂರ ಇಂದ",
    locFarm: "ನಿಮ್ಮ ಹೊಲದ ಪ್ರೊಫೈಲ್",
    locDevice: "ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಸ್ಥಳ",
    locNone: "ಸ್ಥಳ ಸೆಟ್ ಆಗಿಲ್ಲ - ದೂರ ತೋರಿಸಲಾಗುವುದಿಲ್ಲ",
    useMyLocation: "ನನ್ನ ಸ್ಥಳ ಬಳಸಿ",
    gettingLocation: "ನಿಮ್ಮ ಸ್ಥಳ ಪತ್ತೆ ಮಾಡಲಾಗುತ್ತಿದೆ...",
    located: "ಸ್ಥಳ ಸಿದ್ಧವಾಗಿದೆ",
    geoDenied: "ಸ್ಥಳದ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದೂರ ತೋರಿಸಲಾಗುವುದಿಲ್ಲ.",
    geoUnavailable: "ಈ ಸಾಧನದಲ್ಲಿ ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ. ದೂರ ತೋರಿಸಲಾಗುವುದಿಲ್ಲ.",
    bestMatch: "ನಿಮ್ಮ ಬೆಳೆಗಳಿಗೆ ಅತ್ಯುತ್ತಮ",
    tradesYour: "ನಿಮ್ಮ ಬೆಳೆಗಳನ್ನು ಖರೀದಿಸುತ್ತದೆ",
    liveDemand: "ನೇರ ಬೇಡಿಕೆ",
    liveDemandRow: (crop: string, modal: string, unit: string, date: string) =>
      `${crop}: ${modal} ${unit}, ${date}`,
    matchesFound: (n: number) => `${n} ಮಾರುಕಟ್ಟೆಗಳು ನಿಮ್ಮ ಬೆಳೆಗಳನ್ನು ಖರೀದಿಸುತ್ತವೆ`,
    resultsCount: "ಮಾರುಕಟ್ಟೆಗಳು ಸಿಂದವೆ",
    guestNote: "ನನ್ನ ಹೊಲದಲ್ಲಿ ಲಾಗಿನ್ ಮಾಡಿ ಮತ್ತು ಬೆಳೆಗಳನ್ನು ಸೇರಿಸಿ - ನಿಮ್ಮ ಬೆಳೆಗಳನ್ನು ಖರೀದಿಸುವ ಮಾರುಕಟ್ಟೆಗಳು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಮೊದಲು ಬರುತ್ತವೆ.",
    goFarm: "ನನ್ನ ಹೊಲ",
    nearest: "ಹತ್ತಿರದ ಮಾರುಕಟ್ಟೆ",
    weighNote: "ಆಯ್ಕೆ ಮಾಡುವ ಮೊದಲು ಬೆಲೆ ಮತ್ತು ಸಾಗಣೆ ವೆಚ್ಚ ಎರಡನ್ನೂ ಪರಿಗಣಿಸಿ.",
    directions: "ದಾರಿ",
    checkPrices: "ಬೆಲೆ ನೋಡಿ",
    km: "ಕಿ.ಮೀ.",
    offlineMsg: "ಮಾರುಕಟ್ಟೆ ಹುಡುಕಾಟಕ್ಕೆ ಇಂಟರ್ನೆಟ್ ಬೇಕು. ಸಂಪರ್ಕಿಸಿ ಮತ್ತು ಪ್ರಯತ್ನಿಸಿ.",
    errorMsg: "ಮಾರುಕಟ್ಟೆಗಳನ್ನು ತರಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮರುಪ್ರಯತ್ನಿಸಿ.",
    empty: "ಮಾರುಕಟ್ಟೆಗಳು ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮರುಪ್ರಯತ್ನಿಸಿ.",
  },
  hi: {
    heading: "नज़दीकी मंडियाँ",
    intro: "आपके फार्म प्रोफ़ाइल की फसलों के हिसाब से अपने आप क्रम - आपकी फसलें खरीदने वाले APMC मंडी सबसे ऊपर, दर्ज लाइव मांग के साथ।",
    yourCrops: "आपके फार्म प्रोफ़ाइल की फसलें",
    noCropsProvided: "data is not provided by farmer",
    locLabel: "दूरी किससे",
    locFarm: "आपके फार्म प्रोफ़ाइल से",
    locDevice: "आपकी मौजूदा लोकेशन से",
    locNone: "लोकेशन सेट नहीं - दूरी नहीं दिखेगी",
    useMyLocation: "मेरा स्थान उपयोग करें",
    gettingLocation: "आपकी लोकेशन पता की जा रही है...",
    located: "लोकेशन सेट है",
    geoDenied: "लोकेशन की अनुमति नहीं मिली। दूरी नहीं दिखेगी।",
    geoUnavailable: "इस डिवाइस पर लोकेशन उपलब्ध नहीं है। दूरी नहीं दिखेगी।",
    bestMatch: "आपकी फसलों के लिए सर्वोत्तम",
    tradesYour: "आपकी फसलें खरीदती है",
    liveDemand: "लाइव मांग",
    liveDemandRow: (crop: string, modal: string, unit: string, date: string) =>
      `${crop}: ${modal} ${unit}, ${date}`,
    matchesFound: (n: number) => `${n} मंडियाँ आपकी फसलें खरीदती हैं`,
    resultsCount: "मंडियाँ मिलीं",
    guestNote: "मेरा खेत में लॉगिन करें और फसलें जोड़ें - आपकी फसलें खरीदने वाली मंडियाँ अपने आप सबसे ऊपर आ जाएँगी।",
    goFarm: "मेरा खेत",
    nearest: "नज़दीकी मंडी",
    weighNote: "चुनने से पहले भाव और ढुलाई लागत दोनों देखें।",
    directions: "रास्ता",
    checkPrices: "भाव देखें",
    km: "कि.मी.",
    offlineMsg: "मंडी खोज के लिए इंटरनेट चाहिए। कनेक्ट होकर फिर कोशिश करें।",
    errorMsg: "मंडियाँ लोड नहीं हो सकीं। कृपया फिर कोशिश करें।",
    empty: "कोई मंडी नहीं मिली। कृपया फिर कोशिश करें।",
  },
} as const;

function typeBadgeClass(type: string): string {
  switch (type) {
    case "APMC":
      return "bg-secondary/20 text-secondary-foreground border-transparent";
    case "Procurement":
      return "bg-accent/40 text-accent-foreground border-transparent";
    case "FPO":
      return "bg-transparent text-foreground";
    default:
      return "bg-muted text-muted-foreground border-transparent";
  }
}

export default function MarketFinderView({ embedded }: { embedded?: boolean }) {
  const { lang, t } = useI18n();
  const s = TXT[lang];
  const online = useAppStore((st) => st.online);
  const user = useAppStore((st) => st.user);

  const [deviceLoc, setDeviceLoc] = useState<{ lat: number; lon: number } | null>(null);

  /* ---- farm profile drives the ranking (crops + coordinates) ----
   * Shares the ["farms"] key with FarmView, which invalidates it after
   * EVERY farm/crop mutation - so any profile update re-ranks the list
   * automatically (true dynamic sync, never a stale snapshot). */
  const farmsQ = useQuery({
    queryKey: ["farms"],
    queryFn: () => get<{ farms: ProfileFarm[] }>("/api/farms"),
    enabled: !!user,
    staleTime: 0,
    retry: false,
  });

  const farm = farmsQ.data?.farms?.[0] ?? null;

  /** unique crop names from the Farm Profile, in profile order */
  const farmCrops = useMemo(
    () =>
      Array.from(
        new Set(
          (farm?.crops ?? [])
            .map((c) => c.cropName.trim())
            .filter(Boolean)
        )
      ),
    [farm]
  );

  /** farm coordinates win; device location is a manual refinement */
  const loc =
    deviceLoc ??
    (farm?.latitude != null && farm?.longitude != null
      ? { lat: farm.latitude, lon: farm.longitude }
      : null);

  const marketsQ = useQuery({
    queryKey: ["market-markets", farmCrops.join("|"), loc?.lat ?? null, loc?.lon ?? null],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (farmCrops.length > 0) qs.set("crops", farmCrops.join(","));
      if (loc) {
        qs.set("lat", String(loc.lat));
        qs.set("lon", String(loc.lon));
      }
      return get<{ markets: MarketItem[] }>(`/api/market/markets?${qs.toString()}`);
    },
    // guests load immediately; logged-in farmers wait for their profile so
    // crops land in the very first request (no double fetch, no stale rank)
    enabled: !user || !farmsQ.isPending,
    staleTime: 5 * 60_000,
  });

  const items = marketsQ.data?.markets ?? [];
  const matchCount = items.filter((m) => m.rankGroup !== "C").length;

  /** nearest market when a location is known (defensive client-side fallback) */
  const nearest = useMemo(() => {
    if (!loc || items.length === 0) return null;
    return items.reduce((best, m) => {
      const d = m.distanceKm ?? distanceKm(loc.lat, loc.lon, m.lat, m.lon);
      const bestD = best.distanceKm ?? distanceKm(loc.lat, loc.lon, best.lat, best.lon);
      return d < bestD ? m : best;
    }, items[0]);
  }, [items, loc]);

  function useMyLocation() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      toast.error(s.geoUnavailable);
      return;
    }
    toast.loading(s.gettingLocation, { id: "km-geo-finder" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        toast.dismiss("km-geo-finder");
        setDeviceLoc({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
        });
        toast.success(s.located);
      },
      (err) => {
        toast.dismiss("km-geo-finder");
        if (err.code === err.PERMISSION_DENIED) toast.error(s.geoDenied);
        else toast.error(s.geoUnavailable);
      },
      { timeout: 10_000, maximumAge: 5 * 60_000 }
    );
  }

  const locText = deviceLoc ? s.locDevice : farm?.latitude != null ? s.locFarm : s.locNone;

  return (
    <section aria-labelledby="finder-heading" className={cn("flex flex-col gap-4", embedded ? "" : "py-2")}>
      {!embedded ? (
        <div>
          <h1 id="finder-heading" className="text-xl font-bold sm:text-2xl">{s.heading}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{s.intro}</p>
        </div>
      ) : (
        <h1 id="finder-heading" className="sr-only">{s.heading}</h1>
      )}

      {/* crop strip - straight from the Farm Profile, always in sync */}
      <Card className="border-0 shadow-none bg-muted/20">
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex items-start gap-2">
            <Sprout className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {s.yourCrops}
              </p>
              {farmCrops.length > 0 ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {farmCrops.map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-sm italic text-muted-foreground">{s.noCropsProvided}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
            <p className="text-xs text-muted-foreground">
              {s.locLabel}: <span className={cn("font-semibold", loc ? "text-foreground" : "text-muted-foreground")}>{locText}</span>
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-9 gap-1.5 text-sm"
              onClick={useMyLocation}
            >
              <LocateFixed className="h-4 w-4" aria-hidden />
              {s.useMyLocation}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* guest nudge - ranking personalises itself once crops exist */}
      {!user ? (
        <div className="flex items-start gap-3 rounded-lg border border-dashed border-border bg-muted/30 p-3">
          <CircleUserRound className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
          <p className="flex-1 text-sm text-muted-foreground">{s.guestNote}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-9 shrink-0 text-sm"
            onClick={() => useAppStore.getState().setView("farm")}
          >
            {s.goFarm}
          </Button>
        </div>
      ) : null}

      {/* nearest-market banner (only with a location) */}
      {nearest ? (
        <div className="flex items-start gap-3 rounded-lg border border-secondary/40 bg-secondary/15 p-3">
          <Truck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
          <p className="text-sm">
            <span className="font-bold text-primary">
              {s.nearest}: {nearest.name} ({nearest.distanceKm ?? distanceKm(loc!.lat, loc!.lon, nearest.lat, nearest.lon)} {s.km}).
            </span>{" "}
            <span className="text-foreground/80">{s.weighNote}</span>
          </p>
        </div>
      ) : null}

      {/* states */}
      {!online ? (
        <StateCard
          icon={<WifiOff className="h-8 w-8 text-muted-foreground" aria-hidden />}
          message={s.offlineMsg}
        />
      ) : marketsQ.isPending ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : marketsQ.isError ? (
        <StateCard
          icon={<Store className="h-8 w-8 text-muted-foreground" aria-hidden />}
          message={s.errorMsg}
          retry
          onRetry={() => marketsQ.refetch()}
          retryLabel={t("retry")}
        />
      ) : items.length === 0 ? (
        <StateCard
          icon={<SearchX className="h-8 w-8 text-muted-foreground" aria-hidden />}
          message={s.empty}
        />
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            {matchCount > 0 && farmCrops.length > 0 ? (
              <>
                <span className="font-semibold text-primary">{s.matchesFound(matchCount)}</span>
                {" · "}
                {items.length} {s.resultsCount}
              </>
            ) : (
              <>{items.length} {s.resultsCount}</>
            )}
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {items.map((m, i) => (
              <MarketCard
                key={m.id}
                market={m}
                rank={i + 1}
                userLoc={loc}
                s={s}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function MarketCard({
  market: m, rank, userLoc, s,
}: {
  market: MarketItem;
  rank: number;
  userLoc: { lat: number; lon: number } | null;
  s: (typeof TXT)["en" | "kn" | "hi"];
}) {
  const dist =
    m.distanceKm ?? (userLoc ? distanceKm(userLoc.lat, userLoc.lon, m.lat, m.lon) : null);
  const topDemand = m.liveDemand[0];

  return (
    <Card className={cn(
      "flex flex-col gap-3",
      m.rankGroup === "A" && "border-secondary/60 ring-1 ring-secondary/40"
    )}>
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
            <div>
              <p className="text-base font-bold leading-tight">{m.name}</p>
              <p className="text-xs text-muted-foreground">{m.district}</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5">
              {dist != null ? (
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                  {dist} {s.km}
                </span>
              ) : null}
              <Badge className={cn("text-xs", typeBadgeClass(m.type))}>{m.type}</Badge>
            </div>
            {m.rankGroup === "A" ? (
              <Badge className="gap-1 bg-primary text-primary-foreground text-xs">
                <Trophy className="h-3 w-3" aria-hidden />
                {s.bestMatch} #{rank}
              </Badge>
            ) : m.rankGroup === "B" ? (
              <Badge variant="outline" className="gap-1 border-primary/40 text-xs text-primary">
                <Sprout className="h-3 w-3" aria-hidden />
                {s.tradesYour}
              </Badge>
            ) : null}
          </div>
        </div>

        {m.address ? <p className="text-xs text-muted-foreground">{m.address}</p> : null}

        {/* crops this market is genuinely known for - matched ones first */}
        {m.matchedCrops.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {m.matchedCrops.map((c) => (
              <span
                key={c}
                className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary"
              >
                {c}
              </span>
            ))}
            {m.crops
              .filter((c) => !m.matchedCrops.includes(c))
              .slice(0, 4)
              .map((c) => (
                <span
                  key={c}
                  className="rounded-full bg-secondary/15 px-2 py-0.5 text-[11px] font-medium text-secondary-foreground"
                >
                  {c}
                </span>
              ))}
          </div>
        ) : m.crops.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {m.crops.slice(0, 5).map((c) => (
              <span
                key={c}
                className="rounded-full bg-secondary/15 px-2 py-0.5 text-[11px] font-medium text-secondary-foreground"
              >
                {c}
              </span>
            ))}
          </div>
        ) : null}

        {/* honest live-demand line: only when the daily sync recorded real rows */}
        {topDemand ? (
          <div className="flex items-center gap-2 rounded-lg bg-accent/30 px-2.5 py-1.5">
            <Flame className="h-4 w-4 shrink-0 text-accent-foreground" aria-hidden />
            <p className="text-xs text-accent-foreground">
              <span className="font-bold">{s.liveDemand}:</span>{" "}
              {s.liveDemandRow(
                topDemand.crop,
                String(topDemand.modal),
                topDemand.unit,
                topDemand.priceDate
              )}
            </p>
          </div>
        ) : null}

        <div className="mt-auto grid grid-cols-2 gap-2">
          <a
            href={directionsUrl({ lat: m.lat, lon: m.lon, name: m.name }, userLoc)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Navigation className="h-4 w-4" aria-hidden />
            {s.directions}
          </a>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 gap-2 text-sm"
            onClick={() => useAppStore.getState().setView("market")}
          >
            <LineChart className="h-4 w-4" aria-hidden />
            {s.checkPrices}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function StateCard({
  icon, message, retry = false, onRetry, retryLabel,
}: {
  icon: React.ReactNode;
  message: string;
  retry?: boolean;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
        {icon}
        <p className="text-sm text-muted-foreground">{message}</p>
        {retry && onRetry ? (
          <Button type="button" variant="outline" className="min-h-11 gap-2" onClick={onRetry}>
            {retryLabel}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
