"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useAppStore } from "@/lib/stores";
import { get, post, inr, num, ApiError } from "@/lib/api-client";
import { KARNATAKA_DISTRICTS } from "@/lib/karnataka";
import { toast } from "sonner";
import {
  Sprout, CalendarDays, Droplets, Wheat, IndianRupee, TrendingUp,
  AlertTriangle, Lightbulb, Info, FlaskConical, Loader2, Tractor, Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { cn } from "@/lib/utils";

/* ------------------------------ types ------------------------------ */

interface CropRec {
  name: string;
  nameKn?: string;
  nameHi?: string;
  why: string;
  durationDays: number;
  seedCost: number;
  fertilizerNeeds: string;
  waterNeeds: string;
  estExpenses: number;
  yieldLow: number;
  yieldHigh: number;
  yieldUnit: string;
  revenueLow: number;
  revenueHigh: number;
  profitLow: number;
  profitHigh: number;
  risks: string[];
  tips: string[];
  suitability: number;
}

interface CropRecResult {
  crops: CropRec[];
  assumptions: string[];
  disclaimer: string;
}

interface SavedCropRec extends CropRecResult {
  at: string;
}

interface FarmLite {
  id: string;
  name: string;
  village?: string | null;
  district?: string | null;
  landArea?: number | null;
  areaUnit?: string | null;
  soilType?: string | null;
  soilPh?: number | null;
  irrigation?: string | null;
}

interface CropForm {
  district: string;
  village: string;
  soilType: string;
  soilPh: string;
  landArea: string;
  areaUnit: "acre" | "hectare";
  irrigation: string;
  season: string;
  budget: string;
}

const EMPTY_FORM: CropForm = {
  district: "",
  village: "",
  soilType: "",
  soilPh: "",
  landArea: "",
  areaUnit: "acre",
  irrigation: "",
  season: "",
  budget: "",
};

/* ------------------------------ trilingual text ------------------------------ */

const en = {
  intro: "Tell us about your land - AI suggests the best 3 crops",
  formTitle: "Your land details",
  district: "District",
  chooseDistrict: "Choose district",
  village: "Village (optional)",
  villagePh: "Your village name",
  soilType: "Soil type",
  chooseSoil: "Choose soil type",
  soilPh: "Soil pH (optional)",
  soilPhHint: "If you know from soil health card",
  landArea: "Land area",
  landPh: "e.g. 2",
  unitAcre: "Acre",
  unitHectare: "Hectare",
  irrigation: "Irrigation",
  chooseIrrigation: "Choose irrigation",
  season: "Season",
  chooseSeason: "Choose season",
  budget: "Budget (Rs)",
  budgetHint: "How much can you spend this season?",
  useFarm: "Use my farm details",
  farmLoaded: "Farm details filled",
  analyze: "Get AI Advice",
  analyzing: "AI is preparing your advice...",
  status1: "AI is analyzing your soil...",
  status2: "Checking seasons...",
  status3: "Comparing profits...",
  errFix: "Please fill all required fields correctly",
  errPh: "Soil pH must be between 3 and 11",
  errTitle: "Could not get advice",
  errNet: "Something went wrong. Check your internet and try again.",
  resultTitle: "Top 3 crops for you",
  resultSub: "Ranked by suitability for your land and budget",
  suit: "Suitability",
  duration: "Duration",
  days: "days",
  seedCost: "Seed cost",
  expenses: "Est. expenses",
  water: "Water",
  fertNeeds: "Fertilizer needs",
  yieldLbl: "Expected yield",
  revenueLbl: "Revenue range",
  profit: "Profit",
  risks: "Risks to watch",
  tips: "Tips for success",
  chartTitle: "Profit comparison",
  chartMin: "Profit (min)",
  chartMax: "Profit (max)",
  assumptions: "How AI calculated this",
  newAnalysis: "New analysis",
  savedTitle: "Your last crop advice (saved offline)",
  savedOn: "Saved on",
  view: "View",
  disclaimer: "Important",
};

const kn: typeof en = {
  intro: "ನಿಮ್ಮ ಭೂಮಿಯ ವಿವರ ತಿಳಿಸಿ - AI ಅತ್ಯುತ್ತಮ 3 ಬೆಳೆಗಳನ್ನು ಸೂಚಿಸುತ್ತದೆ",
  formTitle: "ನಿಮ್ಮ ಭೂಮಿಯ ವಿವರ",
  district: "ಜಿಲ್ಲೆ",
  chooseDistrict: "ಜಿಲ್ಲೆ ಆಯ್ಕೆ ಮಾಡಿ",
  village: "ಹಳ್ಳಿ (ಐಚ್ಛಿಕ)",
  villagePh: "ನಿಮ್ಮ ಹಳ್ಳಿಯ ಹೆಸರು",
  soilType: "ಮಣ್ಣಿನ ವಿಧ",
  chooseSoil: "ಮಣ್ಣಿನ ವಿಧ ಆಯ್ಕೆ ಮಾಡಿ",
  soilPh: "ಮಣ್ಣಿನ pH (ಐಚ್ಛಿಕ)",
  soilPhHint: "ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಪತ್ರಿಕೆ ಇದ್ದರೆ ತಿಳಿಸಿ",
  landArea: "ಭೂಮಿಯ ವಿಸ್ತೀರ್ಣ",
  landPh: "ಉದಾ: 2",
  unitAcre: "ಎಕರೆ",
  unitHectare: "ಹೆಕ್ಟೇರ್",
  irrigation: "ನೀರಾವರಿ",
  chooseIrrigation: "ನೀರಾವರಿ ಆಯ್ಕೆ ಮಾಡಿ",
  season: "ಋತು",
  chooseSeason: "ಋತು ಆಯ್ಕೆ ಮಾಡಿ",
  budget: "ಬಜೆಟ್ (₹)",
  budgetHint: "ಈ ಋತುವಿನಲ್ಲಿ ಎಷ್ಟು ಖರ್ಚು ಮಾಡಬಲ್ಲಿರುತ್ತೀರಿ?",
  useFarm: "ನನ್ನ ಹೊಲದ ವಿವರ ಬಳಸಿ",
  farmLoaded: "ಹೊಲದ ವಿವರ ಭರ್ತಿಯಾಯಿತು",
  analyze: "AI ಸಲಹೆ ಪಡೆಯಿರಿ",
  analyzing: "AI ನಿಮ್ಮ ಸಲಹೆಯನ್ನು ತಯಾರಿಸುತ್ತಿದೆ...",
  status1: "AI ನಿಮ್ಮ ಮಣ್ಣನ್ನು ವಿಶ್ಲೇಷಿಸುತ್ತಿದೆ...",
  status2: "ಋತುಮಾನಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತಿದೆ...",
  status3: "ಲಾಭವನ್ನು ಹೋಲಿಸುತ್ತಿದೆ...",
  errFix: "ದಯವಿಟ್ಟು ಎಲ್ಲಾ ಅಗತ್ಯ ಮಾಹಿತಿಯನ್ನು ಸರಿಯಾಗಿ ಭರ್ತಿ ಮಾಡಿ",
  errPh: "ಮಣ್ಣಿನ pH 3 ರಿಂದ 11 ರ ನಡುವೆ ಇರಬೇಕು",
  errTitle: "ಸಲಹೆ ಪಡೆಯಲಾಗಲಿಲ್ಲ",
  errNet: "ಏನೋ ತಪ್ಪಾಗಿದೆ. ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಮರುಪ್ರಯತ್ನಿಸಿ.",
  resultTitle: "ನಿಮಗಾಗಿ ಅತ್ಯುತ್ತಮ 3 ಬೆಳೆಗಳು",
  resultSub: "ನಿಮ್ಮ ಭೂಮಿ ಮತ್ತು ಬಜೆಟ್‌ಗೆ ಸೂಕ್ತತೆಯ ಕ್ರಮದಲ್ಲಿ",
  suit: "ಸೂಕ್ತತೆ",
  duration: "ಅವಧಿ",
  days: "ದಿನಗಳು",
  seedCost: "ಬೀಜ ವೆಚ್ಚ",
  expenses: "ಅಂದಾಜು ವೆಚ್ಚ",
  water: "ನೀರು",
  fertNeeds: "ಗೊಬ್ಬರದ ಅಗತ್ಯ",
  yieldLbl: "ನಿರೀಕ್ಷಿತ ಇಳುವಯಿತು",
  revenueLbl: "ಆದಾಯ ವ್ಯಾಪ್ತಿ",
  profit: "ಲಾಭ",
  risks: "ಗಮನಿಸಬೇಕಾದ ಅಪಾಯಗಳು",
  tips: "ಯಶಸ್ಸಿಗೆ ಸಲಹೆಗಳು",
  chartTitle: "ಲಾಭ ಹೋಲಿಕೆ",
  chartMin: "ಲಾಭ (ಕನಿಷ್ಠ)",
  chartMax: "ಲಾಭ (ಗರಿಷ್ಠ)",
  assumptions: "AI ಹೇಗೆ ಲೆಕ್ಕ ಹಾಕಿದೆ",
  newAnalysis: "ಹೊಸ ವಿಶ್ಲೇಷಣೆ",
  savedTitle: "ನಿಮ್ಮ ಹಿಂದಿನ ಬೆಳೆ ಸಲಹೆ (ಆಫ್‌ಲೈನ್ ಉಳಿಸಲಾಗಿದೆ)",
  savedOn: "ಉಳಿಸಿದ ದಿನಾಂಕ",
  view: "ನೋಡಿ",
  disclaimer: "ಮುಖ್ಯ",
};

const hi: typeof en = {
  intro: "अपनी ज़मीन के बारे में बताएं - AI सबसे अच्छी 3 फसलें सुझाएगा",
  formTitle: "आपकी ज़मीन की जानकारी",
  district: "जिला",
  chooseDistrict: "जिला चुनें",
  village: "गाँव (वैकल्पिक)",
  villagePh: "अपने गाँव का नाम",
  soilType: "मिट्टी का प्रकार",
  chooseSoil: "मिट्टी का प्रकार चुनें",
  soilPh: "मिट्टी का pH (वैकल्पिक)",
  soilPhHint: "मिट्टी स्वास्थ्य कार्ड से पता हो तो भरें",
  landArea: "भूमि का क्षेत्रफल",
  landPh: "जैसे: 2",
  unitAcre: "एकड़",
  unitHectare: "हेक्टेयर",
  irrigation: "सिंचाई",
  chooseIrrigation: "सिंचाई चुनें",
  season: "सीज़न",
  chooseSeason: "सीज़न चुनें",
  budget: "बजट (₹)",
  budgetHint: "इस सीज़न में कितना खर्च कर सकते हैं?",
  useFarm: "मेरे खेत की जानकारी भरें",
  farmLoaded: "खेत की जानकारी भर दी गई",
  analyze: "AI सलाह पाएं",
  analyzing: "AI आपकी सलाह तैयार कर रहा है...",
  status1: "AI आपकी मिट्टी का विश्लेषण कर रहा है...",
  status2: "सीज़न की जाँच कर रहा है...",
  status3: "मुनाफ़े की तुलना कर रहा है...",
  errFix: "कृपया सभी आवश्यक जानकारी सही ढंग से भरें",
  errPh: "मिट्टी का pH 3 से 11 के बीच होना चाहिए",
  errTitle: "सलाह नहीं मिल सकी",
  errNet: "कुछ गड़बड़ हुई। इंटरनेट जाँचें और फिर कोशिश करें।",
  resultTitle: "आपके लिए टॉप 3 फसलें",
  resultSub: "आपकी ज़मीन और बजट के लिए उपयुक्तता के क्रम में",
  suit: "उपयुक्तता",
  duration: "अवधि",
  days: "दिन",
  seedCost: "बीज लागत",
  expenses: "अनुमानित खर्च",
  water: "पानी",
  fertNeeds: "खाद की ज़रूरत",
  yieldLbl: "अपेक्षित उपज",
  revenueLbl: "आमदनी सीमा",
  profit: "मुनाफ़ा",
  risks: "देखने योग्य जोखिम",
  tips: "सफलता के सुझाव",
  chartTitle: "मुनाफ़ा तुलना",
  chartMin: "मुनाफ़ा (न्यूनतम)",
  chartMax: "मुनाफ़ा (अधिकतम)",
  assumptions: "AI ने यह कैसे गणना की",
  newAnalysis: "नया विश्लेषण",
  savedTitle: "आपकी पिछली फसल सलाह (ऑफ़लाइन सेव)",
  savedOn: "सेव की तारीख",
  view: "देखें",
  disclaimer: "महत्वपूर्ण",
};

const TXT = { en, kn, hi };

/* option labels (value sent to API stays English) */
const SOILS = [
  { v: "loamy", en: "Loamy soil", kn: "ಲೋಮಿ ಮಣ್ಣು", hi: "दोमट मिट्टी" },
  { v: "clay", en: "Clay soil", kn: "ಜೇಡಿ ಮಣ್ಣು", hi: "चिकनी मिट्टी" },
  { v: "sandy", en: "Sandy soil", kn: "ಮರಳು ಮಣ್ಣು", hi: "बलुई मिट्टी" },
  { v: "black", en: "Black soil", kn: "ಕಪ್ಪು ಮಣ್ಣು", hi: "काली मिट्टी" },
  { v: "red", en: "Red soil", kn: "ಕೆಂಪು ಮಣ್ಣು", hi: "लाल मिट्टी" },
  { v: "alluvial", en: "Alluvial soil", kn: "ವಡವಲ್ ಮಣ್ಣು", hi: "जलोढ़ मिट्टी" },
  { v: "laterite", en: "Laterite soil", kn: "ಲ್ಯಾಟರೈಟ್ ಮಣ್ಣು", hi: "लैटेराइट मिट्टी" },
];

const IRRIGATIONS = [
  { v: "rainfed", en: "Rainfed", kn: "ಮಳೆ ಆಧಾರಿತ", hi: "वर्षा आधारित" },
  { v: "canal", en: "Canal", kn: "ಕಾಲುವೆ", hi: "नहर" },
  { v: "borewell", en: "Borewell", kn: "ಬೋರ್‌ವೆಲ್", hi: "बोरवेल" },
  { v: "drip", en: "Drip", kn: "ಹನಿ ನೀರಾವರಿ", hi: "ड्रिप सिंचाई" },
  { v: "sprinkler", en: "Sprinkler", kn: "ಸ್ಪ್ರಿಂಕ್ಲರ್", hi: "स्प्रिंकलर" },
];

const SEASONS = [
  { v: "kharif", en: "Kharif (Jun-Oct)", kn: "ಖಾರೀಫ್ (ಜೂನ್-ಅಕ್ಟೋಬರ್)", hi: "खरीफ (जून-अक्टूबर)" },
  { v: "rabi", en: "Rabi (Nov-Feb)", kn: "ರಬಿ (ನವೆಂಬರ್-ಫೆಬ್ರವರಿ)", hi: "रबी (नवंबर-फरवरी)" },
  { v: "summer", en: "Summer (Mar-May)", kn: "ಬೇಸಿಗೆ (ಮಾರ್ಚ್-ಮೇ)", hi: "ग्रीष्म (मार्च-मई)" },
];

/* ------------------------------ view ------------------------------ */

export default function CropRecommendView() {
  const { lang, t } = useI18n();
  const s = TXT[lang];
  const user = useAppStore((st) => st.user);
  const lastCropRec = useAppStore((st) => st.lastCropRec);
  const setLastCropRec = useAppStore((st) => st.setLastCropRec);

  const [form, setForm] = useState<CropForm>(EMPTY_FORM);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusIdx, setStatusIdx] = useState(0);
  const [result, setResult] = useState<CropRecResult | null>(null);
  const [farms, setFarms] = useState<FarmLite[]>([]);
  const resultsRef = useRef<HTMLDivElement>(null);

  const statusLines = [s.status1, s.status2, s.status3];

  /* rotating AI status lines while pending */
  useEffect(() => {
    if (!pending) return;
    setStatusIdx(0);
    const id = setInterval(() => setStatusIdx((i) => (i + 1) % statusLines.length), 2600);
    return () => clearInterval(id);
  }, [pending]);

  /* fetch farms for logged-in user (for "use my farm details") */
  useEffect(() => {
    if (!user) {
      setFarms([]);
      return;
    }
    let alive = true;
    get<{ farms: FarmLite[] }>("/api/farms")
      .then((d) => {
        if (alive) setFarms(d.farms ?? []);
      })
      .catch(() => {
        /* farm prefill is optional - ignore errors */
      });
    return () => {
      alive = false;
    };
  }, [user]);

  /* offline restore of last saved result */
  const savedRec = useMemo<SavedCropRec | null>(() => {
    if (!lastCropRec || typeof lastCropRec !== "object") return null;
    const v = lastCropRec as Partial<SavedCropRec>;
    if (!Array.isArray(v.crops) || v.crops.length === 0) return null;
    return {
      crops: v.crops as CropRec[],
      assumptions: Array.isArray(v.assumptions) ? (v.assumptions as string[]) : [],
      disclaimer: typeof v.disclaimer === "string" ? v.disclaimer : "",
      at: typeof v.at === "string" ? v.at : new Date().toISOString(),
    };
  }, [lastCropRec]);

  const savedDateStr = useMemo(() => {
    if (!savedRec) return "";
    const locale = lang === "kn" ? "kn-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    return new Date(savedRec.at).toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }, [savedRec, lang]);

  function setField<K extends keyof CropForm>(key: K, value: CropForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function applyFarm(f: FarmLite) {
    setForm((prev) => ({
      ...prev,
      district: f.district || prev.district,
      village: f.village || prev.village,
      soilType: f.soilType || prev.soilType,
      soilPh: f.soilPh != null ? String(f.soilPh) : prev.soilPh,
      landArea: f.landArea != null && f.landArea > 0 ? String(f.landArea) : prev.landArea,
      areaUnit: f.areaUnit === "hectare" ? "hectare" : f.areaUnit === "acre" ? "acre" : prev.areaUnit,
      irrigation: f.irrigation || prev.irrigation,
    }));
    toast.success(s.farmLoaded);
  }

  function validate(): boolean {
    const landOk = Number(form.landArea) > 0;
    const budgetOk = Number(form.budget) > 0;
    const phOk = form.soilPh === "" || (Number(form.soilPh) >= 3 && Number(form.soilPh) <= 11);
    if (!form.district || !form.soilType || !form.irrigation || !form.season || !landOk || !budgetOk) {
      toast.error(s.errFix);
      return false;
    }
    if (!phOk) {
      toast.error(s.errPh);
      return false;
    }
    return true;
  }

  async function onSubmit() {
    if (!validate()) return;
    setPending(true);
    setError(null);
    try {
      const res = await post<CropRecResult>("/api/ai/crop-recommend", {
        state: "Karnataka",
        district: form.district,
        village: form.village.trim() || undefined,
        soilType: form.soilType,
        soilPh: form.soilPh !== "" ? Number(form.soilPh) : undefined,
        landArea: Number(form.landArea),
        areaUnit: form.areaUnit,
        irrigation: form.irrigation,
        season: form.season,
        budget: Number(form.budget),
        language: lang,
      });
      setResult(res);
      setLastCropRec({ ...res, at: new Date().toISOString() });
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "network_error");
    } finally {
      setPending(false);
    }
  }

  function viewSaved() {
    if (!savedRec) return;
    setResult({ crops: savedRec.crops, assumptions: savedRec.assumptions, disclaimer: savedRec.disclaimer });
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  }

  function resetAll() {
    setForm(EMPTY_FORM);
    setResult(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const showSavedCard = !result && !pending && !error && !!savedRec;

  return (
    <div className="space-y-4">
      {/* intro card */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="flex items-start gap-3 p-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Sprout className="size-6 text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-snug">{t("featCrop")}</h1>
            <p className="text-sm text-muted-foreground">{s.intro}</p>
          </div>
        </CardContent>
      </Card>

      {/* last saved (offline) card */}
      {showSavedCard && (
        <Card className="border-dashed">
          <CardContent className="flex items-center gap-3 p-4">
            <Clock className="size-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{s.savedTitle}</p>
              <p className="text-xs text-muted-foreground">
                {s.savedOn}: {savedDateStr}
              </p>
            </div>
            <Button variant="outline" className="h-11 shrink-0" onClick={viewSaved}>
              {s.view}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* form */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{s.formTitle}</CardTitle>
          <CardDescription>{s.intro}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-4 pt-0">
          {user && farms.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              className="h-11 w-full"
              onClick={() => applyFarm(farms[0])}
            >
              <Tractor className="size-5" />
              {s.useFarm}
            </Button>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{s.district}</Label>
              <Select value={form.district} onValueChange={(v) => setField("district", v)}>
                <SelectTrigger className="w-full data-[size=default]:h-11">
                  <SelectValue placeholder={s.chooseDistrict} />
                </SelectTrigger>
                <SelectContent>
                  {KARNATAKA_DISTRICTS.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cr-village">{s.village}</Label>
              <Input
                id="cr-village"
                className="h-11"
                value={form.village}
                onChange={(e) => setField("village", e.target.value)}
                placeholder={s.villagePh}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{s.soilType}</Label>
              <Select value={form.soilType} onValueChange={(v) => setField("soilType", v)}>
                <SelectTrigger className="w-full data-[size=default]:h-11">
                  <SelectValue placeholder={s.chooseSoil} />
                </SelectTrigger>
                <SelectContent>
                  {SOILS.map((o) => (
                    <SelectItem key={o.v} value={o.v}>
                      {o[lang]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cr-ph">{s.soilPh}</Label>
              <Input
                id="cr-ph"
                className="h-11"
                type="number"
                step="0.1"
                min={3}
                max={11}
                inputMode="decimal"
                value={form.soilPh}
                onChange={(e) => setField("soilPh", e.target.value)}
                placeholder="6.5"
              />
              <p className="text-xs text-muted-foreground">{s.soilPhHint}</p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cr-area">{s.landArea}</Label>
              <div className="flex gap-2">
                <Input
                  id="cr-area"
                  className="h-11 flex-1"
                  type="number"
                  min="0"
                  step="0.1"
                  inputMode="decimal"
                  value={form.landArea}
                  onChange={(e) => setField("landArea", e.target.value)}
                  placeholder={s.landPh}
                />
                <Select
                  value={form.areaUnit}
                  onValueChange={(v) => setField("areaUnit", v as CropForm["areaUnit"])}
                >
                  <SelectTrigger className="w-28 data-[size=default]:h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="acre">{s.unitAcre}</SelectItem>
                    <SelectItem value="hectare">{s.unitHectare}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{s.irrigation}</Label>
              <Select value={form.irrigation} onValueChange={(v) => setField("irrigation", v)}>
                <SelectTrigger className="w-full data-[size=default]:h-11">
                  <SelectValue placeholder={s.chooseIrrigation} />
                </SelectTrigger>
                <SelectContent>
                  {IRRIGATIONS.map((o) => (
                    <SelectItem key={o.v} value={o.v}>
                      {o[lang]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{s.season}</Label>
              <Select value={form.season} onValueChange={(v) => setField("season", v)}>
                <SelectTrigger className="w-full data-[size=default]:h-11">
                  <SelectValue placeholder={s.chooseSeason} />
                </SelectTrigger>
                <SelectContent>
                  {SEASONS.map((o) => (
                    <SelectItem key={o.v} value={o.v}>
                      {o[lang]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cr-budget">{s.budget}</Label>
              <Input
                id="cr-budget"
                className="h-11"
                type="number"
                min="0"
                inputMode="numeric"
                value={form.budget}
                onChange={(e) => setField("budget", e.target.value)}
                placeholder="50000"
              />
              <p className="text-xs text-muted-foreground">{s.budgetHint}</p>
            </div>
          </div>

          <Button type="button" className="h-12 w-full text-base font-semibold" disabled={pending} onClick={onSubmit}>
            {pending ? (
              <>
                <Loader2 className="size-5 animate-spin" />
                {t("loading")}
              </>
            ) : (
              <>
                <Sprout className="size-5" />
                {s.analyze}
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* loading status */}
      {pending && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-6">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="text-center text-sm font-medium">{s.analyzing}</p>
            <p className="text-center text-sm text-muted-foreground">{statusLines[statusIdx]}</p>
            <div className="flex gap-1.5">
              {statusLines.map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "size-2 rounded-full transition-colors",
                    i === statusIdx ? "bg-primary" : "bg-primary/25"
                  )}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* error */}
      {error && !pending && (
        <Alert variant="destructive">
          <AlertTriangle className="size-5" />
          <AlertTitle>{s.errTitle}</AlertTitle>
          <AlertDescription>
            <span>{s.errNet}</span>
            <span className="text-xs opacity-70">({error})</span>
            <Button type="button" variant="outline" className="mt-2 h-11" onClick={onSubmit}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* results */}
      {result && !pending && (
        <div ref={resultsRef} className="space-y-4">
          <div>
            <h2 className="text-xl font-bold">{s.resultTitle}</h2>
            <p className="text-sm text-muted-foreground">{s.resultSub}</p>
          </div>

          {result.crops.map((crop, idx) => (
            <CropCard key={`${crop.name}-${idx}`} crop={crop} rank={idx + 1} />
          ))}

          {result.crops.length > 0 && <ProfitChart crops={result.crops} />}

          {result.assumptions.length > 0 && (
            <Card>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center gap-2 font-semibold">
                  <Info className="size-5 text-primary" />
                  {s.assumptions}
                </div>
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {result.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Alert className="border-yellow-500/50 bg-yellow-50/60 text-yellow-900 dark:bg-yellow-950/20 dark:text-yellow-200 [&>svg]:text-yellow-600">
            <AlertTriangle className="size-5" />
            <AlertTitle>{s.disclaimer}</AlertTitle>
            <AlertDescription>
              {result.disclaimer ? <span className="block">{result.disclaimer}</span> : null}
              <span>{t("disclaimerAI")}</span>
            </AlertDescription>
          </Alert>

          <Button type="button" variant="outline" className="h-12 w-full text-base" onClick={resetAll}>
            <Sprout className="size-5" />
            {s.newAnalysis}
          </Button>
        </div>
      )}
    </div>
  );

  /* ---------- inner render helpers ---------- */

  function suitClasses(suitability: number): { badge: string; bar: string } {
    if (suitability >= 75) {
      return {
        badge: "border-green-200 bg-green-100 text-green-800",
        bar: "[&>div]:bg-green-600",
      };
    }
    if (suitability >= 55) {
      return {
        badge: "border-yellow-200 bg-yellow-100 text-yellow-800",
        bar: "[&>div]:bg-yellow-500",
      };
    }
    return {
      badge: "border-transparent bg-muted text-muted-foreground",
      bar: "[&>div]:bg-muted-foreground/60",
    };
  }

  function CropCard({ crop, rank }: { crop: CropRec; rank: number }) {
    const suit = suitClasses(crop.suitability);
    const profitNegative = crop.profitLow < 0;
    return (
      <Card>
        <CardContent className="space-y-3 p-4">
          {/* rank + name */}
          <div className="flex items-start gap-3">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground">
              {rank}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xl font-bold leading-tight">{crop.name}</span>
                {crop.nameKn && lang !== "kn" && (
                  <Badge variant="outline" className="text-xs font-normal">
                    {crop.nameKn}
                  </Badge>
                )}
                {crop.nameHi && lang !== "hi" && (
                  <Badge variant="outline" className="text-xs font-normal">
                    {crop.nameHi}
                  </Badge>
                )}
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{s.suit}</span>
                <Badge className={cn("border", suit.badge)}>{crop.suitability}%</Badge>
              </div>
              <Progress value={crop.suitability} className={cn("mt-1.5 h-2", suit.bar)} />
            </div>
          </div>

          <p className="text-sm leading-relaxed">{crop.why}</p>

          {/* stats grid */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatCell icon={CalendarDays} label={s.duration} value={`${num(crop.durationDays, 0)} ${s.days}`} />
            <StatCell icon={Wheat} label={s.seedCost} value={inr(crop.seedCost)} />
            <StatCell icon={IndianRupee} label={s.expenses} value={inr(crop.estExpenses)} />
            <StatCell icon={Droplets} label={s.water} value={crop.waterNeeds} />
          </div>

          {/* fertilizer needs */}
          <div className="flex items-start gap-2 text-sm text-muted-foreground">
            <FlaskConical className="mt-0.5 size-4 shrink-0" />
            <span>
              <span className="font-medium text-foreground">{s.fertNeeds}: </span>
              {crop.fertilizerNeeds}
            </span>
          </div>

          {/* yield + revenue */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
              <Wheat className="size-4 shrink-0 text-primary" />
              <span className="text-muted-foreground">{s.yieldLbl}:</span>
              <span className="font-semibold">
                {num(crop.yieldLow)}-{num(crop.yieldHigh)} {crop.yieldUnit}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
              <IndianRupee className="size-4 shrink-0 text-primary" />
              <span className="text-muted-foreground">{s.revenueLbl}:</span>
              <span className="font-semibold">
                {inr(crop.revenueLow)} - {inr(crop.revenueHigh)}
              </span>
            </div>
          </div>

          {/* profit banner */}
          <div
            className={cn(
              "flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg px-3 py-2.5",
              profitNegative ? "bg-destructive/10 text-destructive" : "bg-secondary/15 text-primary"
            )}
          >
            <span className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide">
              <TrendingUp className={cn("size-5", profitNegative && "rotate-180")} />
              {s.profit}
            </span>
            <span className="text-lg font-bold">
              {inr(crop.profitLow)} - {inr(crop.profitHigh)}
            </span>
          </div>

          {/* risks */}
          {crop.risks.length > 0 && (
            <>
              <Separator />
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-destructive">
                  <AlertTriangle className="size-4" />
                  {s.risks}
                </div>
                <ul className="space-y-1 pl-1 text-sm text-muted-foreground">
                  {crop.risks.map((r, i) => (
                    <li key={i} className="rounded border-l-2 border-destructive/40 bg-destructive/5 px-2.5 py-1.5">
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {/* tips */}
          {crop.tips.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <Lightbulb className="size-4" />
                {s.tips}
              </div>
              <ul className="space-y-1 pl-1 text-sm text-muted-foreground">
                {crop.tips.map((tip, i) => (
                  <li key={i} className="rounded border-l-2 border-primary/40 bg-primary/5 px-2.5 py-1.5">
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  function ProfitChart({ crops }: { crops: CropRec[] }) {
    const data = crops.map((c) => ({
      name: c.name,
      profitLow: c.profitLow,
      profitHigh: c.profitHigh,
    }));
    return (
      <Card>
        <CardContent className="p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <TrendingUp className="size-4 text-primary" />
            {s.chartTitle}
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} />
                <YAxis tickFormatter={(v: number) => inr(v, true)} tick={{ fontSize: 11 }} width={62} />
                <Tooltip
                  formatter={(value) => inr(Number(value))}
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="profitLow" name={s.chartMin} fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profitHigh" name={s.chartMax} fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    );
  }
}

function StatCell({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border bg-muted/40 p-2.5">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold leading-snug">{value}</div>
    </div>
  );
}
