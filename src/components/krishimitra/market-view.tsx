"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  LineChart, RefreshCw, CheckCircle2, TriangleAlert, Truck,
  TrendingUp, TrendingDown, MoveHorizontal, WifiOff, AlertCircle,
} from "lucide-react";
import {
  ResponsiveContainer, LineChart as RLineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip,
} from "recharts";
import { useI18n } from "@/lib/i18n";
import { useAppStore } from "@/lib/stores";
import { get, inr } from "@/lib/api-client";
import { KARNATAKA_DISTRICTS } from "@/lib/karnataka";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

/* ---------------------------------- types --------------------------------- */

interface PriceRow {
  crop: string;
  market: string;
  district: string;
  min: number;
  max: number;
  modal: number;
  unit: string;
}

interface PricesData {
  source: string;
  fetchedAt: string;
  priceDate: string;
  isLive: boolean;
  stale: boolean;
  note: { en: string; kn: string; hi: string };
  prices: (PriceRow & { source?: string })[];
  history: { date: string; modal: number }[];
  crops: string[];
  backgroundSynced?: boolean;
  sync?: {
    lastSyncAt: string | null;
    lastStatus: string;
    lastResult: string;
  } | null;
}

interface CropOverview {
  crop: string;
  modal: number;
  prevModal: number;
  delta: number;
  deltaPct: number;
  bestMarket: string;
  bestDistrict: string;
  bestModal: number;
  markets: number;
  priceDate: string;
  isLive: boolean;
  /** live rows exist, but the newest observation is more than 3 days old */
  stale: boolean;
  source: string;
}

interface OverviewData {
  fetchedAt: string;
  liveCrops: number;
  crops: CropOverview[];
}

const TXT = {
  en: {
    heading: "Market Prices",
    tabPrices: "Market Prices",
    crop: "Crop",
    district: "District",
    allDistricts: "All Karnataka",
    refresh: "Refresh",
    liveBadge: "Live mandi prices",
    refBadge: "Reference estimates - live source unreachable, auto-retrying",
    syncOk: "Live data synced",
    syncFailed: "Live sync pending - retries every hour automatically",
    staleBadge: "Data as of the price date shown - live source slow, auto-retrying",
    apiKeyNote: "DATA_GOV_API_KEY is configured for AGMARKNET",
    priceDate: "Price date",
    bestPrice: "Best price today",
    bestPriceIn: "at",
    transportNote: "A higher price far away may not be better - check transport cost",
    colMarket: "Market",
    colDistrict: "District",
    colMin: "Min",
    colMax: "Max",
    colModal: "Modal",
    trendTitle: "Price trend",
    chartLiveCaption: "Historical prices (stored daily, previous days included)",
    chartRefCaption: "Reference trend - live history fills in as the daily sync succeeds",
    outlookTitle: "AI price outlook",
    outlookRise: "Prices may rise in coming days",
    outlookFall: "Prices may fall in coming days",
    outlookStable: "Prices may stay stable in coming days",
    outlookCaption: (n: number) =>
      `Indicative AI estimate from ${n}-day trend - NOT a guarantee. Historical data is fact; outlook is an estimate.`,
    offlineMsg: "Market prices need internet. Your saved farm data still works offline.",
    errorMsg: "Could not load prices. Please try again.",
    emptyMsg: "No prices found for this crop. Try another crop or district.",
    ovTitle: "Today's crop prices",
    ovSub: "Every tracked crop, auto-updated from live mandi sources",
    ovLive: "Live",
    ovEst: "Estimate",
    ovBest: "Best",
    ovAsOf: (d: string) => `as of ${d}`,
    ovTapHint: "Tap a crop to see all its mandi rates",
    ovJustNow: "Updated just now",
    ovMinAgo: (m: number) => `Updated ${m} min ago`,
  },
  kn: {
    heading: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು",
    tabPrices: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು",
    crop: "ಬೆಳೆ",
    district: "ಜಿಲ್ಲೆ",
    allDistricts: "ಇಡೀ ಕರ್ನಾಟಕ",
    refresh: "ತಾಜಾ ಮಾಡಿ",
    liveBadge: "ನೇರ ಮಂಡಿ ಬೆಲೆಗಳು",
    refBadge: "ಉಲ್ಲೇಖ ಅಂದಾಜು - ನೇರ ಮೂಲ ಸಿಗುತ್ತಿಲ್ಲ, ಸ್ವಯಂ ಪುನಃ ಪ್ರಯತ್ನ",
    syncOk: "ನೇರ ದತ್ತಾಂಶ ಸಿಂಕ್ ಆಗಿದೆ",
    syncFailed: "ನೇರ ಸಿಂಕ್ ಬಾಕಿ - ಪ್ರತಿ ಗಂಟೆಗೆ ಸ್ವಯಂ ಪ್ರಯತ್ನ",
    staleBadge: "ತೋರಿಸಿದ ಬೆಲೆ ದಿನಾಂಕದಂತೆ ದತ್ತಾಂಶ - ನೇರ ಮೂಲ ನಿಧಾನ, ಸ್ವಯಂ ಪುನಃ ಪ್ರಯತ್ನ",
    apiKeyNote: "AGMARKNET ಗಾಗಿ DATA_GOV_API_KEY ಸಿದ್ಧಪಡಿಸಲಾಗಿದೆ",
    priceDate: "ಬೆಲೆ ದಿನಾಂಕ",
    bestPrice: "ಇಂದಿನ ಅತ್ಯುತ್ತಮ ಬೆಲೆ",
    bestPriceIn: "-",
    transportNote: "ದೂರದಲ್ಲಿ ಹೆಚ್ಚಿನ ಬೆಲೆ ಯಾವಾಗಲೂ ಉತ್ತಮ ಅಲ್ಲ - ಸಾಗಣೆ ವೆಚ್ಚ ಪರಿಶೀಲಿಸಿ",
    colMarket: "ಮಾರುಕಟ್ಟೆ",
    colDistrict: "ಜಿಲ್ಲೆ",
    colMin: "ಕನಿಷ್ಠ",
    colMax: "ಗರಿಷ್ಠ",
    colModal: "ಮಾದರಿ",
    trendTitle: "ಬೆಲೆ ಪ್ರವೃತ್ತಿ",
    chartLiveCaption: "ಐತಿಹಾಸಿಕ ಬೆಲೆಗಳು (ದೈನಂದಿನ ಸಂಗ್ರಹ, ಹಿಂದಿನ ದಿನಗಳ ಸೇರಿದಂತೆ)",
    chartRefCaption: "ಉಲ್ಲೇಖ ಪ್ರವೃತ್ತಿ - ದೈನಂದಿನ ಸಿಂಕ್ ಯಶಸ್ವಿಯಾದಂತೆ ನೇರ ಇತಿಹಾಸ ತುಂಬುತ್ತದೆ",
    outlookTitle: "AI ಬೆಲೆ ಮುನ್ನೋಟ",
    outlookRise: "ಮುಂದಿನ ದಿನಗಳಲ್ಲಿ ಬೆಲೆ ಏರಬಹುದು",
    outlookFall: "ಮುಂದಿನ ದಿನಗಳಲ್ಲಿ ಬೆಲೆ ಇಳಿಯಬಹುದು",
    outlookStable: "ಮುಂದಿನ ದಿನಗಳಲ್ಲಿ ಬೆಲೆ ಸ್ಥಿರವಾಗಿರಬಹುದು",
    outlookCaption: (n: number) =>
      `${n} ದಿನಗಳ ಪ್ರವೃತ್ತಿ ಆಧರಿಸಿದ AI ಅಂದಾಜು - ಗ್ಯಾರಂಟಿ ಇಲ್ಲ. ಐತಿಹಾಸಿಕ ದತ್ತಾಂಶ ಸತ್ಯ; ಮುನ್ನೋಟ ಅಂದಾಜು ಮಾತ್ರ.`,
    offlineMsg: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳಿಗೆ ಇಂಟರ್ನೆಟ್ ಬೇಕು. ನಿಮ್ಮ ಉಳಿಸಿದ ಹೊಲದ ಮಾಹಿತಿ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿಯೂ ಕೆಲಸ ಮಾಡುತ್ತದೆ.",
    errorMsg: "ಬೆಲೆಗಳನ್ನು ತರಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮರುಪ್ರಯತ್ನಿಸಿ.",
    emptyMsg: "ಈ ಬೆಳೆಗೆ ಬೆಲೆಗಳು ಸಿಗಲಿಲ್ಲ. ಬೇರೊಂದು ಬೆಳೆ ಅಥವಾ ಜಿಲ್ಲೆ ಪ್ರಯತ್ನಿಸಿ.",
    ovTitle: "ಇಂದಿನ ಬೆಳೆ ಬೆಲೆಗಳು",
    ovSub: "ಎಲ್ಲಾ ಬೆಳೆಗಳು, ನೇರ ಮಂಡಿ ಮೂಲಗಳಿಂದ ಸ್ವಯಂ ಅಪ್‌ಡೇಟ್",
    ovLive: "ನೇರ",
    ovEst: "ಅಂದಾಜು",
    ovBest: "ಅತ್ಯುತ್ತಮ",
    ovAsOf: (d: string) => `${d} ರಂದು`,
    ovTapHint: "ಎಲ್ಲಾ ಮಂಡಿ ದರಗಳನ್ನು ನೋಡಲು ಬೆಳೆ ಒತ್ತಿರಿ",
    ovJustNow: "ಈಗಷ್ಟೇ ಅಪ್‌ಡೇಟ್ ಆಗಿದೆ",
    ovMinAgo: (m: number) => `${m} ನಿಮಿಷದ ಹಿಂದೆ ಅಪ್‌ಡೇಟ್`,
  },
  hi: {
    heading: "बाज़ार भाव",
    tabPrices: "बाज़ार भाव",
    crop: "फसल",
    district: "जिला",
    allDistricts: "पूरा कर्नाटक",
    refresh: "रिफ्रेश करें",
    liveBadge: "लाइव मंडी भाव",
    refBadge: "संदर्भ अनुमान - लाइव स्रोत उपलब्ध नहीं, अपने आप पुनः प्रयास",
    syncOk: "लाइव डेटा सिंक हो गया",
    syncFailed: "लाइव सिंक बाकी - हर घंटे अपने आप प्रयास",
    staleBadge: "दिखाई गई भाव तिथि के अनुसार डेटा - लाइव स्रोत धीमा, अपने आप पुनः प्रयास",
    apiKeyNote: "AGMARKNET के लिए DATA_GOV_API_KEY कॉन्फ़िगर है",
    priceDate: "भाव तिथि",
    bestPrice: "आज का सबसे अच्छा भाव",
    bestPriceIn: "-",
    transportNote: "दूर कहीं ज़्यादा भाव हमेशा बेहतर नहीं - ढुलाई लागत जाँचें",
    colMarket: "मंडी",
    colDistrict: "जिला",
    colMin: "न्यूनतम",
    colMax: "अधिकतम",
    colModal: "मॉडल",
    trendTitle: "भाव प्रवृत्ति",
    chartLiveCaption: "ऐतिहासिक भाव (रोज़ संग्रहित, पिछले दिन शामिल)",
    chartRefCaption: "संदर्भ रुझान - दैनिक सिंक सफल होते ही लाइव इतिहास भरता जाएगा",
    outlookTitle: "AI भाव अनुमान",
    outlookRise: "आने वाले दिनों में भाव बढ़ सकता है",
    outlookFall: "आने वाले दिनों में भाव घट सकता है",
    outlookStable: "आने वाले दिनों में भाव स्थिर रह सकता है",
    outlookCaption: (n: number) =>
      `${n} दिनों के रुझान पर आधारित AI अनुमान - गारंटी नहीं। ऐतिहासिक डेटा तथ्य है; अनुमान केवल अनुमान है।`,
    offlineMsg: "बाज़ार भाव के लिए इंटरनेट चाहिए। आपका सेव किया गया खेत डेटा ऑफ़लाइन भी काम करता है।",
    errorMsg: "भाव लोड नहीं हो सके। कृपया फिर कोशिश करें।",
    emptyMsg: "इस फसल के भाव नहीं मिले। दूसरी फसल या जिला आज़माएँ।",
    ovTitle: "आज की फसल भाव",
    ovSub: "हर फसल, लाइव मंडी स्रोतों से अपने आप अपडेट",
    ovLive: "लाइव",
    ovEst: "अनुमान",
    ovBest: "सबसे अच्छा",
    ovAsOf: (d: string) => `${d} के अनुसार`,
    ovTapHint: "सभी मंडी भाव देखने के लिए फसल पर टैप करें",
    ovJustNow: "अभी अपडेट हुआ",
    ovMinAgo: (m: number) => `${m} मिनट पहले अपडेट`,
  },
} as const;

/* ----------------------- client-side trend regression ---------------------- */

/** Least-squares slope of the last n values (x = index). */
function trendSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - meanX) * (values[i] - meanY);
    den += (i - meanX) * (i - meanX);
  }
  return den === 0 ? 0 : num / den;
}

/* -------------------------------- component -------------------------------- */

export default function MarketView() {
  const { lang, t } = useI18n();
  const s = TXT[lang];
  const online = useAppStore((st) => st.online);

  const [crop, setCrop] = useState<string>(() => {
    if (typeof window === "undefined") return "Tomato";
    try {
      return localStorage.getItem("km-market-crop") || "Tomato";
    } catch {
      return "Tomato";
    }
  });
  const [district, setDistrict] = useState("all");

  /* persist crop choice */
  useEffect(() => {
    try {
      localStorage.setItem("km-market-crop", crop);
    } catch {
      /* ignore */
    }
  }, [crop]);

  const prices = useQuery({
    queryKey: ["market-prices", crop, district === "all" ? "" : district, lang],
    queryFn: () => {
      const qs = new URLSearchParams({ crop, lang });
      if (district !== "all") qs.set("district", district);
      return get<PricesData>(`/api/market/prices?${qs.toString()}`);
    },
    staleTime: 5 * 60_000,
    refetchInterval: 5 * 60_000, // auto-updating prices
  });

  /** Whole-mandi board: latest price for EVERY tracked crop, auto-refreshed. */
  const overview = useQuery({
    queryKey: ["market-overview", lang],
    queryFn: () => get<OverviewData>("/api/market/overview"),
    staleTime: 3 * 60_000,
    refetchInterval: 5 * 60_000, // auto-updating board
  });

  const data = prices.data;

  /** crop options: API list first; keep the selected crop visible even if not listed */
  const cropOptions = useMemo(() => {
    const list = data?.crops?.length ? Array.from(new Set(data.crops)) : [];
    return list.includes(crop) ? list : [crop, ...list];
  }, [data, crop]);

  /** price rows sorted by modal price descending */
  const sorted = useMemo(
    () => [...(data?.prices ?? [])].sort((a, b) => (b.modal ?? 0) - (a.modal ?? 0)),
    [data]
  );
  const best = sorted[0] ?? null;

  /** trend chart series (date formatted short, client-side) */
  const chartData = useMemo(
    () =>
      (data?.history ?? []).map((h) => ({
        date: h.date,
        modal: h.modal,
        label: new Date(h.date.length <= 10 ? `${h.date}T12:00:00` : h.date).toLocaleDateString(
          undefined,
          { day: "numeric", month: "short" }
        ),
      })),
    [data]
  );

  /** AI outlook from linear regression on the last 14 points */
  const outlook = useMemo(() => {
    const points = (data?.history ?? []).slice(-14);
    if (points.length < 5) return null;
    const slope = trendSlope(points.map((p) => p.modal));
    const mean = points.reduce((a, p) => a + p.modal, 0) / points.length;
    const rel = mean > 0 ? slope / mean : 0;
    const dir: "rise" | "fall" | "stable" = rel > 0.005 ? "rise" : rel < -0.005 ? "fall" : "stable";
    return { dir, n: points.length };
  }, [data]);

  /** pick a crop from the board and scroll to its detail */
  const selectCrop = (c: string) => {
    setCrop(c);
    setDistrict("all");
    document
      .getElementById("crop-detail")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const updatedAgoStr = useMemo(() => {
    const iso = overview.data?.fetchedAt;
    if (!iso) return "";
    const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    return mins <= 1 ? s.ovJustNow : s.ovMinAgo(mins);
    // recomputed whenever a fresh board arrives (every 5 min) or language changes
  }, [overview.data, s]);

  const priceDateStr = data?.priceDate
    ? new Date(data.priceDate.length <= 10 ? `${data.priceDate}T12:00:00` : data.priceDate).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
    : "";

  return (
    <section aria-labelledby="market-heading" className="flex flex-col gap-4">
      <h1 id="market-heading" className="sr-only">{s.heading}</h1>

      <Tabs defaultValue="prices" className="gap-4">
        <TabsList className="h-11 w-full sm:w-auto sm:self-start">
          <TabsTrigger value="prices" className="min-h-10 gap-2 px-3 text-sm sm:text-base">
            <LineChart className="h-4 w-4" aria-hidden />
            {s.tabPrices}
          </TabsTrigger>
        </TabsList>

        {/* ------------------------------ PRICES TAB ------------------------------ */}
        <TabsContent value="prices" className="flex flex-col gap-4">
          {/* all-crops board - variety of crops with live prices, auto-updated */}
          {!online ? null : overview.isLoading ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" aria-busy="true">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
          ) : overview.error ? null : overview.data ? (
            <section aria-labelledby="ov-title" className="rounded-xl border border-border/70 bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 id="ov-title" className="text-base font-bold sm:text-lg">{s.ovTitle}</h2>
                  <p className="text-xs text-muted-foreground">{s.ovSub}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {updatedAgoStr ? (
                    <span className="text-[11px] text-muted-foreground">{updatedAgoStr}</span>
                  ) : null}
                  <Badge variant="outline" className="gap-1 border-secondary/50 text-primary">
                    <CheckCircle2 className="h-3 w-3" aria-hidden />
                    {overview.data.liveCrops}/{overview.data.crops.length} {s.ovLive}
                  </Badge>
                </div>
              </div>
              <div className="mt-3 max-h-[26rem] overflow-y-auto pr-1">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {overview.data.crops.map((c) => (
                    <button
                      key={c.crop}
                      type="button"
                      onClick={() => selectCrop(c.crop)}
                      className={cn(
                        "flex min-h-24 flex-col justify-between rounded-xl border p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        crop === c.crop
                          ? "border-primary/60 bg-primary/5 ring-1 ring-primary/30"
                          : "border-border/70 hover:border-primary/40"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="truncate text-sm font-semibold">{c.crop}</span>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide",
                            c.isLive ? "bg-secondary/20 text-primary" : "bg-accent/30 text-accent-foreground"
                          )}
                        >
                          {c.isLive ? s.ovLive : s.ovEst}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1 gap-y-0.5">
                        <span className="text-lg font-bold leading-none">{inr(c.modal)}</span>
                        <span className="text-[10px] text-muted-foreground">/q</span>
                        <span
                          className={cn(
                            "ml-auto inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold",
                            c.delta > 0
                              ? "text-primary"
                              : c.delta < 0
                                ? "text-destructive"
                                : "text-muted-foreground"
                          )}
                        >
                          {c.delta > 0 ? (
                            <TrendingUp className="h-3 w-3" aria-hidden />
                          ) : c.delta < 0 ? (
                            <TrendingDown className="h-3 w-3" aria-hidden />
                          ) : (
                            <MoveHorizontal className="h-3 w-3" aria-hidden />
                          )}
                          {c.delta > 0 ? "+" : ""}{c.deltaPct}%
                        </span>
                      </div>
                      <p className="mt-1.5 truncate text-[11px] text-muted-foreground">
                        {c.isLive && c.stale
                          ? s.ovAsOf(shortDate(c.priceDate))
                          : c.isLive && c.bestMarket
                            ? `${s.ovBest}: ${c.bestMarket} · ${inr(c.bestModal)}`
                            : ""}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Truck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                {s.ovTapHint}
              </p>
            </section>
          ) : null}

          {/* controls */}
          <Card id="crop-detail" className="scroll-mt-20">
            <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-muted-foreground">{s.crop}</span>
                <Select
                  value={crop}
                  onValueChange={(v) => setCrop(v)}
                  disabled={cropOptions.length === 0}
                >
                  <SelectTrigger className="h-11 w-full text-base" aria-label={s.crop}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {cropOptions.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-muted-foreground">{s.district}</span>
                <Select value={district} onValueChange={setDistrict}>
                  <SelectTrigger className="h-11 w-full text-base" aria-label={s.district}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value="all">{s.allDistricts}</SelectItem>
                    {KARNATAKA_DISTRICTS.map((d) => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 gap-2 text-base"
                onClick={() => prices.refetch()}
                disabled={prices.isFetching}
              >
                <RefreshCw className={cn("h-4 w-4", prices.isFetching && "animate-spin")} aria-hidden />
                {s.refresh}
              </Button>
            </CardContent>
          </Card>

          {/* body */}
          {!online ? (
            <StateCard
              icon={<WifiOff className="h-8 w-8 text-muted-foreground" aria-hidden />}
              message={s.offlineMsg}
              retryLabel={t("retry")}
              onRetry={() => prices.refetch()}
            />
          ) : prices.isLoading ? (
            <PricesSkeleton />
          ) : prices.error ? (
            <StateCard
              icon={<AlertCircle className="h-8 w-8 text-muted-foreground" aria-hidden />}
              message={s.errorMsg}
              retryLabel={t("retry")}
              onRetry={() => prices.refetch()}
            />
          ) : data && sorted.length === 0 ? (
            <StateCard
              icon={<AlertCircle className="h-8 w-8 text-muted-foreground" aria-hidden />}
              message={s.emptyMsg}
              retryLabel={t("retry")}
              onRetry={() => prices.refetch()}
            />
          ) : data ? (
            <>
              {/* source banner */}
              <div
                className={cn(
                  "flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between",
                  data.isLive && !data.stale ? "border-secondary/40 bg-secondary/15" : "border-accent bg-accent/20"
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {data.isLive && !data.stale ? (
                    <Badge className="gap-1 bg-secondary text-secondary-foreground border-transparent">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      {s.liveBadge}: {data.source}
                    </Badge>
                  ) : data.isLive && data.stale ? (
                    <Badge className="gap-1 bg-accent text-accent-foreground border-transparent">
                      <TriangleAlert className="h-3.5 w-3.5" aria-hidden />
                      {s.staleBadge}
                    </Badge>
                  ) : (
                    <Badge className="gap-1 bg-accent text-accent-foreground border-transparent">
                      <TriangleAlert className="h-3.5 w-3.5" aria-hidden />
                      {s.refBadge}
                    </Badge>
                  )}
                  {data.sync ? (
                    <Badge
                      variant="outline"
                      className={cn(
                        "gap-1",
                        data.sync.lastStatus === "ok" ? "border-secondary/50 text-primary" : "border-accent/50 text-accent-foreground"
                      )}
                    >
                      {data.sync.lastStatus === "ok" ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden />
                      ) : (
                        <RefreshCw className="h-3 w-3" aria-hidden />
                      )}
                      {data.sync.lastStatus === "ok" ? s.syncOk : s.syncFailed}
                    </Badge>
                  ) : null}
                  {priceDateStr ? (
                    <span className="text-xs text-muted-foreground">
                      {s.priceDate}: {priceDateStr}
                    </span>
                  ) : null}
                </div>
                {!data.isLive || data.stale ? (
                  <p className="text-xs text-muted-foreground">{data.note[lang]}</p>
                ) : null}
              </div>

              {/* best price callout */}
              {best ? (
                <Card className="border-primary/40 bg-primary/5">
                  <CardContent className="flex items-start gap-3 p-4">
                    <Truck className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden />
                    <div>
                      <p className="text-base font-bold sm:text-lg">
                        {s.bestPrice}: {best.market} ({best.district}) - {inr(best.modal)}/quintal
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">{s.transportNote}</p>
                    </div>
                  </CardContent>
                </Card>
              ) : null}

              {/* price list: table on md+, cards on mobile */}
              <div className="hidden rounded-lg border border-border md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{s.colMarket}</TableHead>
                      <TableHead>{s.colDistrict}</TableHead>
                      <TableHead className="text-right">{s.colMin}</TableHead>
                      <TableHead className="text-right">{s.colMax}</TableHead>
                      <TableHead className="text-right">{s.colModal}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sorted.map((p, i) => (
                      <TableRow key={`${p.market}-${p.district}-${i}`} className={cn(i === 0 && "bg-secondary/15")}>
                        <TableCell className={cn("font-medium", i === 0 && "font-bold")}>{p.market}</TableCell>
                        <TableCell>{p.district}</TableCell>
                        <TableCell className="text-right">{inr(p.min)}</TableCell>
                        <TableCell className="text-right">{inr(p.max)}</TableCell>
                        <TableCell className="text-right font-bold text-primary">{inr(p.modal)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="flex flex-col gap-2 md:hidden">
                {sorted.map((p, i) => (
                  <div
                    key={`${p.market}-${p.district}-${i}`}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-3",
                      i === 0 && "border-secondary/50 bg-secondary/15"
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{p.market}</p>
                      <p className="text-xs text-muted-foreground">{p.district}</p>
                    </div>
                    <div className="text-right">
                      <p className={cn("text-lg font-bold", i === 0 ? "text-primary" : "text-foreground")}>
                        {inr(p.modal)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {inr(p.min)} - {inr(p.max)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* trend chart */}
              {chartData.length > 1 ? (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">{s.trendTitle}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="h-60 w-full" data-testid="price-trend-chart">
                      <ResponsiveContainer width="100%" height={240}>
                        <RLineChart data={chartData} margin={{ top: 8, right: 8, bottom: 4, left: 4 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 11 }}
                            tickMargin={6}
                            interval="preserveStartEnd"
                            minTickGap={24}
                          />
                          <YAxis
                            tick={{ fontSize: 11 }}
                            width={56}
                            tickFormatter={(v: number) => inr(v, true)}
                            domain={["auto", "auto"]}
                          />
                          <Tooltip
                            formatter={(value) => [inr(Number(value)), s.colModal]}
                            labelFormatter={(label) => String(label)}
                          />
                          <Line
                            type="monotone"
                            dataKey="modal"
                            stroke="var(--chart-1)"
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                          />
                        </RLineChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {data.isLive ? s.chartLiveCaption : s.chartRefCaption}
                    </p>
                  </CardContent>
                </Card>
              ) : null}

              {/* AI outlook */}
              {outlook ? (
                <Card>
                  <CardContent className="flex flex-col gap-2 p-4">
                    <div className="flex items-center gap-2">
                      {outlook.dir === "rise" ? (
                        <TrendingUp className="h-6 w-6 shrink-0 text-primary" aria-hidden />
                      ) : outlook.dir === "fall" ? (
                        <TrendingDown className="h-6 w-6 shrink-0 text-destructive" aria-hidden />
                      ) : (
                        <MoveHorizontal className="h-6 w-6 shrink-0 text-muted-foreground" aria-hidden />
                      )}
                      <p className="text-base font-semibold">
                        {outlook.dir === "rise" ? s.outlookRise : outlook.dir === "fall" ? s.outlookFall : s.outlookStable}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.outlookCaption(outlook.n)}</p>
                  </CardContent>
                </Card>
              ) : null}
            </>
          ) : null}
        </TabsContent>

      </Tabs>
    </section>
  );
}

/* --------------------------------- helpers -------------------------------- */

/** Short date ("12 Nov") from a YYYY-MM-DD price date. */
function shortDate(priceDate: string): string {
  try {
    const d = new Date(priceDate.length <= 10 ? `${priceDate}T12:00:00` : priceDate);
    if (Number.isNaN(d.getTime())) return priceDate;
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  } catch {
    return priceDate;
  }
}

function PricesSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

function StateCard({
  icon, message, onRetry, retryLabel,
}: {
  icon: React.ReactNode;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
        {icon}
        <p className="text-sm text-muted-foreground">{message}</p>
        {onRetry ? (
          <Button type="button" variant="outline" className="min-h-11 gap-2" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden />
            {retryLabel}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
