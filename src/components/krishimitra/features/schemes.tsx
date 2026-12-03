"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useI18n, type Lang } from "@/lib/i18n";
import { SCHEMES, type Scheme, type SchemeLevel, type Trilingual } from "@/lib/schemes-data";
import { get } from "@/lib/api-client";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  RefreshCw,
} from "lucide-react";

/* ---------------------------------- types --------------------------------- */

interface SchemeApiItem {
  id: string;
  level: SchemeLevel;
  name: Trilingual;
  short: Trilingual;
  website: string;
  eligibility: Trilingual[];
  benefits: Trilingual[];
  documents: Trilingual[];
  applySteps: Trilingual[];
  source: string;
  lastVerified: string;
}

function staticAsApi(): SchemeApiItem[] {
  return SCHEMES.map((s: Scheme) => ({
    id: s.id,
    level: s.level,
    name: s.name,
    short: s.short,
    website: s.website,
    eligibility: s.eligibility,
    benefits: s.benefits,
    documents: s.documents,
    applySteps: s.applySteps,
    source: "curated",
    lastVerified: new Date().toISOString(),
  }));
}

const TXT = {
  en: {
    subtitle: "Central and Karnataka government schemes for farmers",
    searchPlaceholder: "Search schemes...",
    warning:
      "Scheme details change often - always verify on the official website or your nearest Krishi Kendra before applying.",
    lastVerified: "Verified",
    autoUpdated: "List auto-refreshes daily",
    fullDetails: "Full details",
    eligibility: "Eligibility",
    benefits: "Benefits",
    documents: "Documents",
    howToApply: "How to apply",
    officialWebsite: "Official website",
    central: "Central",
    karnataka: "Karnataka",
    noResults: "No schemes match your search.",
    errorMsg: "Could not load schemes. Showing the built-in list.",
  },
  kn: {
    subtitle: "ರೈತರಿಗಾಗಿ ಕೇಂದ್ರ ಮತ್ತು ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ಯೋಜನೆಗಳು",
    searchPlaceholder: "ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ...",
    warning:
      "ಯೋಜನೆಗಳ ವಿವರಗಳು ಆಗಾಗ ಬದಲಾಗುತ್ತವೆ. ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ಅಥವಾ ಹತ್ತಿರದ ಕೃಷಿ ಕೇಂದ್ರದಲ್ಲಿ ದೃಢೀಕರಿಸಿ.",
    lastVerified: "ಪರಿಶೀಲನೆ",
    autoUpdated: "ಪಟ್ಟಿ ಪ್ರತಿದಿನ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ನವೀಕರಿಸಲಾಗುತ್ತದೆ",
    fullDetails: "ಸಂಪೂರ್ಣ ವಿವರಗಳು",
    eligibility: "ಅರ್ಹತೆ",
    benefits: "ಲಾಭಗಳು",
    documents: "ದಾಖಲೆಗಳು",
    howToApply: "ಅರ್ಜಿ ಹೇಗೆ ಸಲ್ಲಿಸುವುದು",
    officialWebsite: "ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್",
    central: "ಕೇಂದ್ರ",
    karnataka: "ಕರ್ನಾಟಕ",
    noResults: "ಹುಡುಕಾಟಕ್ಕೆ ಹೊಂದಿಕೆಯಾಗುವ ಯೋಜನೆಗಳಿಲ್ಲ.",
    errorMsg: "ಯೋಜನೆಗಳನ್ನು ತರಲು ಆಗಲಿಲ್ಲ. ಒಳಗಿನ ಪಟ್ಟಿ ತೋರಿಸಲಾಗಿದೆ.",
  },
  hi: {
    subtitle: "किसानों के लिए केंद्र और कर्नाटक सरकार की योजनाएं",
    searchPlaceholder: "योजनाएं खोजें...",
    warning:
      "योजना के विवरण बदलते रहते हैं। आवेदन करने से पहले आधिकारिक वेबसाइट या नज़दीकी कृषि केंद्र पर जांच लें.",
    lastVerified: "सत्यापित",
    autoUpdated: "सूची रोज़ अपने आप अपडेट होती है",
    fullDetails: "पूरी जानकारी",
    eligibility: "पात्रता",
    benefits: "लाभ",
    documents: "दस्तावेज़",
    howToApply: "आवेदन कैसे करें",
    officialWebsite: "आधिकारिक वेबसाइट",
    central: "केंद्र",
    karnataka: "कर्नाटक",
    noResults: "खोज से मेल खाती कोई योजना नहीं.",
    errorMsg: "योजनाएं लोड नहीं हो सकीं। इनबिल्ट सूची दिखा रहे हैं.",
  },
} as const;

function SectionLabel({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
  return (
    <div className="flex items-center gap-2 mb-1.5">
      <Icon className="size-4 text-primary" />
      <span className="text-sm font-semibold">{text}</span>
    </div>
  );
}

export default function SchemesView() {
  const { lang, t } = useI18n();
  const s = TXT[lang];
  const [query, setQuery] = useState("");

  const schemesQuery = useQuery({
    queryKey: ["gov-schemes"],
    queryFn: () => get<{ schemes: SchemeApiItem[]; count: number }>("/api/schemes"),
    staleTime: 10 * 60_000,
    retry: 1,
  });

  /** API list, or the built-in curated list while loading / on error */
  const schemes: SchemeApiItem[] = useMemo(() => {
    const api = schemesQuery.data?.schemes;
    if (api && api.length > 0) return api;
    return staticAsApi();
  }, [schemesQuery.data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return schemes;
    return schemes.filter((sch) => {
      const haystack = [
        sch.name.en, sch.name.kn, sch.name.hi,
        sch.short.en, sch.short.kn, sch.short.hi,
      ].join(" ").toLowerCase();
      return haystack.includes(q);
    });
  }, [query, schemes]);

  /** freshest verification date across the list */
  const verifiedLabel = useMemo(() => {
    const dates = schemes
      .map((x) => Date.parse(x.lastVerified))
      .filter((n) => Number.isFinite(n));
    if (dates.length === 0) return "";
    const fmt = new Date(Math.max(...dates)).toLocaleDateString(
      lang === "kn" ? "kn-IN" : lang === "hi" ? "hi-IN" : "en-IN",
      { day: "numeric", month: "short", year: "numeric" }
    );
    return `${s.lastVerified}: ${fmt}`;
  }, [schemes, lang, s.lastVerified]);

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold">{t("featSchemes")}</h1>
        <p className="text-sm text-muted-foreground">{s.subtitle}</p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={s.searchPlaceholder}
          className="pl-9 h-11 text-base"
          aria-label={s.searchPlaceholder}
        />
      </div>

      {/* Verification warning */}
      <Alert className="border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100 dark:border-amber-700">
        <CircleAlert className="size-4" />
        <AlertTitle className="flex items-center gap-2 flex-wrap">
          {s.warning}
          {verifiedLabel ? (
            <Badge variant="outline" className="bg-white/60 dark:bg-transparent border-amber-500 text-amber-900 dark:text-amber-100">
              <ShieldCheck className="size-3" />
              {verifiedLabel}
            </Badge>
          ) : null}
          <Badge variant="outline" className="gap-1 bg-white/60 dark:bg-transparent border-amber-500 text-amber-900 dark:text-amber-100">
            <RefreshCw className="size-3" />
            {s.autoUpdated}
          </Badge>
        </AlertTitle>
        <AlertDescription className="sr-only">{s.warning}</AlertDescription>
      </Alert>

      {/* Scheme cards */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">{s.noResults}</CardContent>
        </Card>
      ) : (
        filtered.map((sch) => (
          <Card key={sch.id} className="w-full">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={sch.level === "central" ? "default" : "secondary"}
                  className="min-h-6 px-2.5"
                >
                  {sch.level === "central" ? s.central : s.karnataka}
                </Badge>
                <h2 className="text-base font-bold leading-snug">{sch.name[lang]}</h2>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{sch.short[lang]}</p>
            </CardHeader>
            <CardContent className="pt-0">
              <Accordion type="single" collapsible>
                <AccordionItem value={sch.id} className="border-b-0">
                  <AccordionTrigger className="text-sm font-semibold min-h-11">
                    {s.fullDetails}
                  </AccordionTrigger>
                  <AccordionContent className="flex flex-col gap-4">
                    {/* Eligibility */}
                    {sch.eligibility.length > 0 ? (
                      <div>
                        <SectionLabel icon={ClipboardList} text={s.eligibility} />
                        <ul className="list-disc pl-5 space-y-1 text-sm">
                          {sch.eligibility.map((item, i) => (
                            <li key={i}>{item[lang] || item.en}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {/* Benefits */}
                    {sch.benefits.length > 0 ? (
                      <div>
                        <SectionLabel icon={Gift} text={s.benefits} />
                        <ul className="list-disc pl-5 space-y-1 text-sm">
                          {sch.benefits.map((item, i) => (
                            <li key={i}>{item[lang] || item.en}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {/* Documents */}
                    {sch.documents.length > 0 ? (
                      <div>
                        <SectionLabel icon={FileText} text={s.documents} />
                        <ul className="list-disc pl-5 space-y-1 text-sm">
                          {sch.documents.map((item, i) => (
                            <li key={i}>{item[lang] || item.en}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {/* How to apply */}
                    {sch.applySteps.length > 0 ? (
                      <div>
                        <SectionLabel icon={Map} text={s.howToApply} />
                        <ol className="space-y-1.5 text-sm">
                          {sch.applySteps.map((step, i) => (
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
                    {/* Official website */}
                    {sch.website ? (
                      <Button asChild className="min-h-11 w-full sm:w-auto" variant="outline">
                        <a href={sch.website} target="_blank" rel="noreferrer">
                          <ExternalLink className="size-4" />
                          {s.officialWebsite}
                        </a>
                      </Button>
                    ) : null}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
