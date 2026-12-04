"use client";

import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useI18n, type Lang } from "@/lib/i18n";
import { SCHEME_SEED, type SchemeDetailSections } from "@/lib/scheme-seed";
import { get, post } from "@/lib/api-client";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import {
  ExternalLink,
  Search,
  ShieldCheck,
  ClipboardList,
  Gift,
  FileText,
  Map,
  CircleAlert,
  Sparkles,
  RefreshCw,
  Globe,
} from "lucide-react";

type Trilingual = Record<Lang, string>;

export interface SchemeItem {
  slug: string;
  name: string;
  nameKn: string;
  nameHi: string;
  short: string;
  shortKn: string;
  shortHi: string;
  level: string;
  website: string;
  details: SchemeDetailSections;
  autoAdded: boolean;
  addedAt: string;
  sourceUrl: string;
}

interface SchemesPayload {
  schemes: SchemeItem[];
  autoCount: number;
  sync: { lastSyncAt: string | null; lastStatus: string; lastResult: string } | null;
}

interface TxtDict {
  subtitle: string;
  searchPlaceholder: string;
  warning: string;
  lastVerified: string;
  fullDetails: string;
  eligibility: string;
  benefits: string;
  documents: string;
  howToApply: string;
  officialWebsite: string;
  central: string;
  karnataka: string;
  state: string;
  noResults: string;
  newBadge: string;
  addedOn: string;
  autoSection: string;
  checkNew: string;
  checking: string;
  newFound: string;
  nothingNew: string;
  checkFailed: string;
  sourceLabel: string;
  updatedLabel: string;
  lastChecked: string;
  syncOk: string;
  syncPending: string;
}

const TXT: { en: TxtDict; kn: TxtDict; hi: TxtDict } = {
  en: {
    subtitle: "Central and Karnataka government schemes for farmers - new schemes are added automatically every day",
    searchPlaceholder: "Search schemes...",
    warning:
      "Scheme details change often - always verify on the official website or your nearest Krishi Kendra before applying.",
    lastVerified: "Baseline verified - new schemes added daily",
    fullDetails: "Full details",
    eligibility: "Eligibility",
    benefits: "Benefits",
    documents: "Documents",
    howToApply: "How to apply",
    officialWebsite: "Official website",
    central: "Central",
    karnataka: "Karnataka",
    state: "Other State",
    noResults: "No schemes match your search.",
    newBadge: "NEW",
    addedOn: "Auto-added",
    autoSection: "Recently announced schemes",
    checkNew: "Check for new schemes",
    checking: "Checking...",
    newFound: "New scheme(s) added - scroll to see them",
    nothingNew: "You are up to date - no new schemes right now",
    checkFailed: "Could not check right now. Will retry automatically.",
    sourceLabel: "Source",
    updatedLabel: "Updated daily",
    lastChecked: "Last check",
    syncOk: "Schemes list up to date",
    syncPending: "Checking for new schemes in progress",
  },
  kn: {
    subtitle: "ರೈತರಿಗಾಗಿ ಕೇಂದ್ರ ಮತ್ತು ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ಯೋಜನೆಗಳು - ಹೊಸ ಯೋಜನೆಗಳು ಪ್ರತಿ ದಿನ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸೇರ್ಪಡೆಯಾಗುತ್ತವೆ",
    searchPlaceholder: "ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ...",
    warning:
      "ಯೋಜನೆಗಳ ವಿವರಗಳು ಆಗಾಗ ಬದಲಾಗುತ್ತವೆ. ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ಅಥವಾ ಹತ್ತಿರದ ಕೃಷಿ ಕೇಂದ್ರದಲ್ಲಿ ದೃಢೀಕರಿಸಿ.",
    lastVerified: "ಮೂಲ ಪಟ್ಟಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ - ಪ್ರತಿ ದಿನ ಹೊಸ ಯೋಜನೆಗಳು ಸೇರ್ಪಡೆ",
    fullDetails: "ಸಂಪೂರ್ಣ ವಿವರಗಳು",
    eligibility: "ಅರ್ಹತೆ",
    benefits: "ಲಾಭಗಳು",
    documents: "ದಾಖಲೆಗಳು",
    howToApply: "ಅರ್ಜಿ ಹೇಗೆ ಸಲ್ಲಿಸುವುದು",
    officialWebsite: "ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್",
    central: "ಕೇಂದ್ರ",
    karnataka: "ಕರ್ನಾಟಕ",
    state: "ಇತರ ರಾಜ್ಯ",
    noResults: "ಹುಡುಕಾಟಕ್ಕೆ ಹೊಂದಿಕೆಯಾಗುವ ಯೋಜನೆಗಳಿಲ್ಲ.",
    newBadge: "ಹೊಸದು",
    addedOn: "ಸ್ವಯಂ ಸೇರ್ಪಡೆ",
    autoSection: "ಇತ್ತೀಚಿಗೆ ಘೋಷಿಸಿದ ಯೋಜನೆಗಳು",
    checkNew: "ಹೊಸ ಯೋಜನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ",
    checking: "ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...",
    newFound: "ಹೊಸ ಯೋಜನೆ(ಗಳು) ಸೇರ್ಪಡೆಯಾಗಿವೆ - ನೋಡಲು ಸ್ಕ್ರಾಲ್ ಮಾಡಿ",
    nothingNew: "ನೀವು ನವೀಕೃತರಾಗಿದ್ದೀರಿ - ಈಗ ಹೊಸ ಯೋಜನೆ ಇಲ್ಲ",
    checkFailed: "ಈಗ ಪರಿಶೀಲಿಸಲು ಆಗಲಿಲ್ಲ. ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಪುನಃ ಪ್ರಯತ್ನಿಸಲಾಗುವುದು.",
    sourceLabel: "ಮೂಲ",
    updatedLabel: "ಪ್ರತಿ ದಿನ ನವೀಕರಣ",
    lastChecked: "ಕೊನೆಯ ಪರಿಶೀಲನೆ",
    syncOk: "ಯೋಜನೆಗಳ ಪಟ್ಟಿ ನವೀಕೃತವಾಗಿದೆ",
    syncPending: "ಹೊಸ ಯೋಜನೆಗಳಿಗಾಗಿ ಪರಿಶೀಲನೆ ನಡೆಯುತ್ತಿದೆ",
  },
  hi: {
    subtitle: "किसानों के लिए केंद्र और कर्नाटक सरकार की योजनाएं - नई योजनाएं रोज़ अपने आप जुड़ती हैं",
    searchPlaceholder: "योजनाएं खोजें...",
    warning:
      "योजना के विवरण बदलते रहते हैं। आवेदन करने से पहले आधिकारिक वेबसाइट या नज़दीकी कृषि केंद्र पर जांच लें.",
    lastVerified: "आधार सूची सत्यापित - नई योजनाएं रोज़ जुड़ती हैं",
    fullDetails: "पूरी जानकारी",
    eligibility: "पात्रता",
    benefits: "लाभ",
    documents: "दस्तावेज़",
    howToApply: "आवेदन कैसे करें",
    officialWebsite: "आधिकारिक वेबसाइट",
    central: "केंद्र",
    karnataka: "कर्नाटक",
    state: "अन्य राज्य",
    noResults: "खोज से मेल खाती कोई योजना नहीं.",
    newBadge: "नई",
    addedOn: "अपने आप जुड़ी",
    autoSection: "हाल में घोषित योजनाएं",
    checkNew: "नई योजनाएं जांचें",
    checking: "जांच हो रही है...",
    newFound: "नई योजना(एं) जुड़ गईं - देखने के लिए स्क्रॉल करें",
    nothingNew: "आप अपडेटेड हैं - अभी कोई नई योजना नहीं",
    checkFailed: "अभी जांच नहीं हो सकी। अपने आप फिर कोशिश होगी।",
    sourceLabel: "स्रोत",
    updatedLabel: "रोज़ अपडेट",
    lastChecked: "अंतिम जांच",
    syncOk: "योजना सूची अपडेटेड है",
    syncPending: "नई योजनाओं की जांच चल रही है",
  },
};

/** Static curated fallback used when the API is unreachable (offline mode). */
function seedAsItems(): SchemeItem[] {
  return SCHEME_SEED.map(s => ({
    slug: s.slug,
    name: s.name,
    nameKn: s.nameKn,
    nameHi: s.nameHi,
    short: s.short,
    shortKn: s.shortKn,
    shortHi: s.shortHi,
    level: s.level,
    website: s.website,
    details: s.details,
    autoAdded: false,
    addedAt: new Date(0).toISOString(),
    sourceUrl: "",
  }));
}

function SectionLabel({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
  return (
    <div className="flex items-center gap-2 mb-1.5">
      <Icon className="size-4 text-primary" />
      <span className="text-sm font-semibold">{text}</span>
    </div>
  );
}

function SchemeCard({ sch, s, lang }: { sch: SchemeItem; s: (typeof TXT)["en"]; lang: Lang }) {
  const name = sch.nameKn && lang === "kn" ? sch.nameKn : sch.nameHi && lang === "hi" ? sch.nameHi : sch.name;
  const short = sch.shortKn && lang === "kn" ? sch.shortKn : sch.shortHi && lang === "hi" ? sch.shortHi : sch.short;

  return (
    <Card key={sch.slug} className="w-full">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={sch.level === "central" ? "default" : "secondary"}
            className="min-h-6 px-2.5"
          >
            {sch.level === "karnataka"
              ? s.karnataka
              : sch.level === "state"
                ? s.state
                : s.central}
          </Badge>
          {sch.autoAdded ? (
            <Badge className="gap-1 bg-accent text-accent-foreground border-transparent">
              <Sparkles className="size-3" aria-hidden />
              {s.newBadge}
            </Badge>
          ) : null}
          <h2 className="text-base font-bold leading-snug">{name}</h2>
        </div>
        <p className="text-sm text-muted-foreground mt-1">{short}</p>
        {sch.autoAdded ? (
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="size-3 text-primary" aria-hidden />
              {s.addedOn}: {new Date(sch.addedAt).toLocaleDateString(lang === "kn" ? "kn-IN" : lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" })}
            </span>
            {sch.sourceUrl ? (
              <a href={sch.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground">
                <Globe className="size-3" aria-hidden />
                {s.sourceLabel}
              </a>
            ) : null}
          </p>
        ) : null}
      </CardHeader>
      <CardContent className="pt-0">
        <Accordion type="single" collapsible>
          <AccordionItem value={sch.slug} className="border-b-0">
            <AccordionTrigger className="text-sm font-semibold min-h-11">
              {s.fullDetails}
            </AccordionTrigger>
            <AccordionContent className="flex flex-col gap-4">
              {sch.details.eligibility.length > 0 ? (
                <div>
                  <SectionLabel icon={ClipboardList} text={s.eligibility} />
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    {sch.details.eligibility.map((item, i) => (
                      <li key={i}>{item[lang] || item.en}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {sch.details.benefits.length > 0 ? (
                <div>
                  <SectionLabel icon={Gift} text={s.benefits} />
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    {sch.details.benefits.map((item, i) => (
                      <li key={i}>{item[lang] || item.en}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {sch.details.documents.length > 0 ? (
                <div>
                  <SectionLabel icon={FileText} text={s.documents} />
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    {sch.details.documents.map((item, i) => (
                      <li key={i}>{item[lang] || item.en}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {sch.details.applySteps.length > 0 ? (
                <div>
                  <SectionLabel icon={Map} text={s.howToApply} />
                  <ol className="space-y-1.5 text-sm">
                    {sch.details.applySteps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                          {i + 1}
                        </span>
                        <span>{step[lang] || step.en}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
              <Button asChild className="min-h-11 w-full sm:w-auto" variant="outline">
                <a href={sch.website} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-4" />
                  {s.officialWebsite}
                </a>
              </Button>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}

export default function SchemesView() {
  const { lang, t } = useI18n();
  const s = TXT[lang];
  const [query, setQuery] = useState("");
  const [checking, setChecking] = useState(false);
  const [checkMsg, setCheckMsg] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const schemesQ = useQuery({
    queryKey: ["govt-schemes"],
    queryFn: () => get<SchemesPayload>("/api/schemes"),
    staleTime: 10 * 60_000,
    refetchInterval: 15 * 60_000, // keeps the daily-sync status fresh
  });

  const schemes = useMemo<SchemeItem[]>(() => {
    if (schemesQ.data?.schemes?.length) return schemesQ.data.schemes;
    return seedAsItems();
  }, [schemesQ.data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return schemes;
    return schemes.filter(sch => {
      const haystack = [
        sch.name,
        sch.nameKn,
        sch.nameHi,
        sch.short,
        sch.shortKn,
        sch.shortHi,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [schemes, query]);

  const autoAdded = filtered.filter(sch => sch.autoAdded);
  const curated = filtered.filter(sch => !sch.autoAdded);

  async function checkForNew() {
    setChecking(true);
    setCheckMsg(null);
    try {
      const res = await post<{ ok: boolean; added: number; message: string }>("/api/schemes/sync", {});
      if (res.ok && res.added > 0) {
        setCheckMsg(s.newFound);
      } else if (res.ok) {
        setCheckMsg(s.nothingNew);
      } else {
        setCheckMsg(s.checkFailed);
      }
      await queryClient.invalidateQueries({ queryKey: ["govt-schemes"] });
    } catch {
      setCheckMsg(s.checkFailed);
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold">{t("featSchemes")}</h1>
        <p className="text-sm text-muted-foreground">{s.subtitle}</p>
      </div>

      {/* Search + daily refresh */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={s.searchPlaceholder}
            className="pl-9 h-11 text-base"
            aria-label={s.searchPlaceholder}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 gap-2 text-base"
          onClick={checkForNew}
          disabled={checking}
        >
          <RefreshCw className={`size-4 ${checking ? "animate-spin" : ""}`} aria-hidden />
          {checking ? s.checking : s.checkNew}
        </Button>
      </div>

      {checkMsg ? (
        <p className="text-sm text-muted-foreground" role="status">{checkMsg}</p>
      ) : null}

      {/* Verification warning */}
      <Alert className="border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100 dark:border-amber-700">
        <CircleAlert className="size-4" />
        <AlertTitle className="flex items-center gap-2 flex-wrap">
          {s.warning}
          <Badge variant="outline" className="bg-white/60 dark:bg-transparent border-amber-500 text-amber-900 dark:text-amber-100">
            <ShieldCheck className="size-3" />
            {s.lastVerified}
          </Badge>
        </AlertTitle>
        <AlertDescription className="sr-only">{s.warning}</AlertDescription>
      </Alert>

      {/* live sync status from the daily scheme-sync engine */}
      {schemesQ.data?.sync ? (
        <p
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
          role="status"
        >
          {schemesQ.data.sync.lastStatus === "ok" ? (
            <ShieldCheck className="size-3.5 text-primary" aria-hidden />
          ) : (
            <RefreshCw className="size-3.5 animate-spin text-muted-foreground" aria-hidden />
          )}
          {schemesQ.data.sync.lastStatus === "ok" ? s.syncOk : s.syncPending}
          {schemesQ.data.sync.lastSyncAt ? (
            <span>
              · {s.lastChecked}:{" "}
              {new Date(schemesQ.data.sync.lastSyncAt).toLocaleDateString(
                lang === "kn" ? "kn-IN" : lang === "hi" ? "hi-IN" : "en-IN",
                { day: "numeric", month: "short", year: "numeric" }
              )}
            </span>
          ) : null}
        </p>
      ) : null}

      {schemesQ.isLoading ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">{s.noResults}</CardContent>
        </Card>
      ) : (
        <>
          {autoAdded.length > 0 ? (
            <div className="flex flex-col gap-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                <Sparkles className="size-4 text-primary" aria-hidden />
                {s.autoSection} ({autoAdded.length})
              </h2>
              {autoAdded.map(sch => <SchemeCard key={sch.slug} sch={sch} s={s} lang={lang} />)}
            </div>
          ) : null}
          {curated.length > 0 ? (
            <div className="flex flex-col gap-3">
              {autoAdded.length > 0 ? (
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  {s.updatedLabel}
                </h2>
              ) : null}
              {curated.map(sch => <SchemeCard key={sch.slug} sch={sch} s={s} lang={lang} />)}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
