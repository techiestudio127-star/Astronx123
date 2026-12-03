"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  MapPin, MapPinned, LocateFixed, Search, Navigation, LineChart,
  Truck, WifiOff, Store, SearchX,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useAppStore } from "@/lib/stores";
import { get } from "@/lib/api-client";
import { KARNATAKA_DISTRICTS, MARKETS, distanceKm, directionsUrl } from "@/lib/karnataka";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

/* ---------------------------------- types --------------------------------- */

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
}

interface SearchParams {
  lat?: number;
  lon?: number;
  district?: string;
  crop?: string;
}

/** Crop filter options derived from reference market data (not fake data). */
const ALL_CROPS: string[] = Array.from(new Set(MARKETS.flatMap((m) => m.crops))).sort();

const TXT = {
  en: {
    heading: "Nearby Markets",
    intro: "Find APMC yards, procurement centres and FPOs near you.",
    district: "District",
    allDistricts: "All Karnataka",
    crop: "Crop",
    allCrops: "All crops",
    useMyLocation: "Use my location",
    myLocation: "My location",
    search: "Search",
    gettingLocation: "Getting your location...",
    located: "Location set",
    geoDenied: "Location permission denied. Please choose a district instead.",
    geoUnavailable: "Location not available on this device. Please choose a district instead.",
    nearest: "Nearest market",
    weighNote: "Weigh price AND transport cost before choosing.",
    directions: "Directions",
    checkPrices: "Check prices",
    km: "km",
    offlineMsg: "Market search needs internet. Please connect and try again.",
    errorMsg: "Could not load markets. Please try again.",
    empty: "No markets found. Try another district or crop.",
    startHint: "Choose a district or use your location, then press Search.",
    resultsCount: "markets found",
  },
  kn: {
    heading: "ಹತ್ತಿರದ ಮಾರುಕಟ್ಟೆಗಳು",
    intro: "ನಿಮ್ಮ ಹತ್ತಿರದ APMC ಠಾಣೆ, ಖರೀದಿ ಕೇಂದ್ರ ಮತ್ತು FPO ಗಳನ್ನು ಹುಡುಕಿ.",
    district: "ಜಿಲ್ಲೆ",
    allDistricts: "ಇಡೀ ಕರ್ನಾಟಕ",
    crop: "ಬೆಳೆ",
    allCrops: "ಎಲ್ಲಾ ಬೆಳೆಗಳು",
    useMyLocation: "ನನ್ನ ಸ್ಥಳ ಬಳಸಿ",
    myLocation: "ನನ್ನ ಸ್ಥಳ",
    search: "ಹುಡುಕಿ",
    gettingLocation: "ನಿಮ್ಮ ಸ್ಥಳ ಪತ್ತೆ ಮಾಡಲಾಗುತ್ತಿದೆ...",
    located: "ಸ್ಥಳ ಸಿದ್ಧವಾಗಿದೆ",
    geoDenied: "ಸ್ಥಳದ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬದಲಾಗಿ ಜಿಲ್ಲೆ ಆಯ್ಕೆ ಮಾಡಿ.",
    geoUnavailable: "ಈ ಸಾಧನದಲ್ಲಿ ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ. ಬದಲಾಗಿ ಜಿಲ್ಲೆ ಆಯ್ಕೆ ಮಾಡಿ.",
    nearest: "ಹತ್ತಿರದ ಮಾರುಕಟ್ಟೆ",
    weighNote: "ಆಯ್ಕೆ ಮಾಡುವ ಮೊದಲು ಬೆಲೆ ಮತ್ತು ಸಾಗಣೆ ವೆಚ್ಚ ಎರಡನ್ನೂ ಪರಿಗಣಿಸಿ.",
    directions: "ದಾರಿ",
    checkPrices: "ಬೆಲೆ ನೋಡಿ",
    km: "ಕಿ.ಮೀ.",
    offlineMsg: "ಮಾರುಕಟ್ಟೆ ಹುಡುಕಾಟಕ್ಕೆ ಇಂಟರ್ನೆಟ್ ಬೇಕು. ಸಂಪರ್ಕಿಸಿ ಮತ್ತು ಪ್ರಯತ್ನಿಸಿ.",
    errorMsg: "ಮಾರುಕಟ್ಟೆಗಳನ್ನು ತರಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮರುಪ್ರಯತ್ನಿಸಿ.",
    empty: "ಮಾರುಕಟ್ಟೆಗಳು ಸಿಗಲಿಲ್ಲ. ಬೇರೊಂದು ಜಿಲ್ಲೆ ಅಥವಾ ಬೆಳೆ ಪ್ರಯತ್ನಿಸಿ.",
    startHint: "ಜಿಲ್ಲೆ ಆಯ್ಕೆ ಮಾಡಿ ಅಥವಾ ನಿಮ್ಮ ಸ್ಥಳ ಬಳಸಿ, ನಂತರ ಹುಡುಕಿ.",
    resultsCount: "ಮಾರುಕಟ್ಟೆಗಳು ಸಿಂದವೆ",
  },
  hi: {
    heading: "नज़दीकी मंडियाँ",
    intro: "अपने पास के APMC मंडी, खरीद केंद्र और FPO खोजें।",
    district: "जिला",
    allDistricts: "पूरा कर्नाटक",
    crop: "फसल",
    allCrops: "सभी फसलें",
    useMyLocation: "मेरा स्थान उपयोग करें",
    myLocation: "मेरा स्थान",
    search: "खोजें",
    gettingLocation: "आपकी लोकेशन पता की जा रही है...",
    located: "लोकेशन सेट है",
    geoDenied: "लोकेशन की अनुमति नहीं मिली। कृपया जिला चुनें।",
    geoUnavailable: "इस डिवाइस पर लोकेशन उपलब्ध नहीं है। कृपया जिला चुनें।",
    nearest: "नज़दीकी मंडी",
    weighNote: "चुनने से पहले भाव और ढुलाई लागत दोनों देखें।",
    directions: "रास्ता",
    checkPrices: "भाव देखें",
    km: "कि.मी.",
    offlineMsg: "मंडी खोज के लिए इंटरनेट चाहिए। कनेक्ट होकर फिर कोशिश करें।",
    errorMsg: "मंडियाँ लोड नहीं हो सकीं। कृपया फिर कोशिश करें।",
    empty: "कोई मंडी नहीं मिली। दूसरा जिला या फसल आज़माएँ।",
    startHint: "जिला चुनें या अपना स्थान उपयोग करें, फिर खोजें दबाएँ।",
    resultsCount: "मंडियाँ मिलीं",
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

  const [district, setDistrict] = useState("all");
  const [crop, setCrop] = useState("all");
  const [params, setParams] = useState<SearchParams | null>(null);

  const markets = useQuery({
    queryKey: ["market-markets", params?.lat ?? null, params?.lon ?? null, params?.district ?? "", params?.crop ?? ""],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (params?.lat != null) qs.set("lat", String(params.lat));
      if (params?.lon != null) qs.set("lon", String(params.lon));
      if (params?.district) qs.set("district", params.district);
      if (params?.crop) qs.set("crop", params.crop);
      return get<{ markets: MarketItem[] }>(`/api/market/markets?${qs.toString()}`);
    },
    enabled: params !== null,
    staleTime: 5 * 60_000,
  });

  const items = markets.data?.markets ?? [];

  /** nearest market when user location known (defensive: compute distance if API omitted it) */
  const nearest = useMemo(() => {
    if (params?.lat == null || params?.lon == null || items.length === 0) return null;
    return items.reduce((best, m) => {
      const d = m.distanceKm ?? distanceKm(params.lat as number, params.lon as number, m.lat, m.lon);
      const bestD = best.distanceKm ?? distanceKm(params.lat as number, params.lon as number, best.lat, best.lon);
      return d < bestD ? m : best;
    }, items[0]);
  }, [items, params]);

  function triggerSearch() {
    setParams({
      district: district !== "all" ? district : undefined,
      crop: crop !== "all" ? crop : undefined,
    });
  }

  function useMyLocation() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      toast.error(s.geoUnavailable);
      return;
    }
    toast.loading(s.gettingLocation, { id: "km-geo-finder" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        toast.dismiss("km-geo-finder");
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        setDistrict("all");
        setParams({ lat, lon, crop: crop !== "all" ? crop : undefined });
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

      {/* controls */}
      <Card className={cn(embedded && "border-0 shadow-none bg-muted/20")}>
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-muted-foreground">{s.district}</span>
              <Select value={district} onValueChange={setDistrict}>
                <SelectTrigger className="h-11 w-full text-base" aria-label={s.district}>
                  <SelectValue placeholder={s.allDistricts} />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="all">{s.allDistricts}</SelectItem>
                  {KARNATAKA_DISTRICTS.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-muted-foreground">{s.crop}</span>
              <Select value={crop} onValueChange={setCrop}>
                <SelectTrigger className="h-11 w-full text-base" aria-label={s.crop}>
                  <SelectValue placeholder={s.allCrops} />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="all">{s.allCrops}</SelectItem>
                  {ALL_CROPS.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="outline" className="min-h-11 flex-1 gap-2 text-base" onClick={useMyLocation}>
              <LocateFixed className="h-5 w-5" aria-hidden />
              {s.useMyLocation}
            </Button>
            <Button type="button" className="min-h-11 flex-1 gap-2 text-base" onClick={triggerSearch}>
              <Search className="h-5 w-5" aria-hidden />
              {s.search}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* recommendation banner (only with user location) */}
      {nearest ? (
        <div className="flex items-start gap-3 rounded-lg border border-secondary/40 bg-secondary/15 p-3">
          <Truck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
          <p className="text-sm">
            <span className="font-bold text-primary">
              {s.nearest}: {nearest.name} ({nearest.distanceKm ?? distanceKm(params!.lat!, params!.lon!, nearest.lat, nearest.lon)} {s.km}).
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
      ) : params === null ? (
        <StateCard
          icon={<MapPinned className="h-8 w-8 text-muted-foreground" aria-hidden />}
          message={s.startHint}
        />
      ) : markets.isLoading ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : markets.error ? (
        <StateCard
          icon={<Store className="h-8 w-8 text-muted-foreground" aria-hidden />}
          message={s.errorMsg}
          retry
          onRetry={() => markets.refetch()}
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
            {items.length} {s.resultsCount}
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {items.map((m) => (
              <MarketCard
                key={m.id}
                market={m}
                userLoc={params?.lat != null && params?.lon != null ? { lat: params.lat, lon: params.lon } : null}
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
  market: m, userLoc, s,
}: {
  market: MarketItem;
  userLoc: { lat: number; lon: number } | null;
  s: (typeof TXT)["en" | "kn" | "hi"];
}) {
  const dist =
    m.distanceKm ?? (userLoc ? distanceKm(userLoc.lat, userLoc.lon, m.lat, m.lon) : null);

  return (
    <Card className="flex flex-col gap-3">
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
            <div>
              <p className="text-base font-bold leading-tight">{m.name}</p>
              <p className="text-xs text-muted-foreground">{m.district}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {dist != null ? (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                {dist} {s.km}
              </span>
            ) : null}
            <Badge className={cn("text-xs", typeBadgeClass(m.type))}>{m.type}</Badge>
          </div>
        </div>

        {m.address ? <p className="text-xs text-muted-foreground">{m.address}</p> : null}

        {m.crops.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {m.crops.map((c) => (
              <span key={c} className="rounded-full bg-secondary/15 px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                {c}
              </span>
            ))}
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

