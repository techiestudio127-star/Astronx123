"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useAppStore } from "@/lib/stores";
import { post, ApiError } from "@/lib/api-client";
import { toast } from "sonner";
import {
  FlaskConical, Leaf, Bug, ClipboardList, ShieldAlert, TreePine,
  CalendarDays, Info, AlertTriangle, Loader2, RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

/* ------------------------------ types ------------------------------ */

interface FertItem {
  name: string;
  how?: string;
  when?: string;
  caution?: string;
}

interface FertResult {
  organic: FertItem[];
  chemical: FertItem[];
  pestControl: FertItem[];
  ipm: string[];
  safety: string[];
  environmental: string[];
  disclaimer: string;
}

interface FertForm {
  crop: string;
  otherCrop: string;
  stage: string;
  soilType: string;
  soilPh: string;
  issue: string;
  soilTestInfo: string;
  organicFirst: boolean;
}

const EMPTY_FORM: FertForm = {
  crop: "",
  otherCrop: "",
  stage: "",
  soilType: "",
  soilPh: "",
  issue: "",
  soilTestInfo: "",
  organicFirst: true,
};

/* ------------------------------ trilingual text ------------------------------ */

const en = {
  intro: "Right nutrition at the right stage - organic first",
  formTitle: "Fertilizer plan",
  crop: "Crop",
  chooseCrop: "Choose crop",
  otherCrop: "Crop name",
  otherCropPh: "Type crop name",
  stage: "Crop stage",
  chooseStage: "Choose stage",
  soilType: "Soil type (optional)",
  chooseSoil: "Choose soil type",
  soilUnknown: "Don't know",
  soilPh: "Soil pH (optional)",
  issue: "Problem seen (optional)",
  issuePh: "What problem do you see? e.g. yellow leaves",
  soilTestInfo: "Soil test details (optional)",
  soilTestPh: "From soil health card: NPK values...",
  organicFirst: "Organic fertilizer first",
  getPlan: "Get fertilizer plan",
  preparing: "AI is preparing your fertilizer plan...",
  status1: "Checking crop stage...",
  status2: "Matching nutrients to your soil...",
  status3: "Preparing safety tips...",
  errFix: "Please choose crop and stage",
  errPh: "Soil pH must be between 3 and 11",
  errTitle: "Could not get fertilizer plan",
  errNet: "Something went wrong. Check your internet and try again.",
  organicTitle: "Organic options",
  chemicalTitle: "Chemical fertilizers",
  pestTitle: "Pest control",
  ipmTitle: "Integrated plan (IPM)",
  safetyTitle: "Safety precautions",
  envTitle: "Environment care",
  caution: "Caution",
  how: "How to use",
  when: "When to apply",
  officerNote: "Ask your local agriculture officer for exact dosage",
  officerSub: "Exact quantity depends on your soil test report and crop condition",
  newPlan: "New plan",
  disclaimer: "Important",
};

const kn: typeof en = {
  intro: "ಸರಿಯಾದ ಹಂತದಲ್ಲಿ ಸರಿಯಾದ ಪೋಷಣೆ - ಮೊದಲು ಸಾವಯವ",
  formTitle: "ಗೊಬ್ಬರ ಯೋಜನೆ",
  crop: "ಬೆಳೆ",
  chooseCrop: "ಬೆಳೆ ಆಯ್ಕೆ ಮಾಡಿ",
  otherCrop: "ಬೆಳೆಯ ಹೆಸರು",
  otherCropPh: "ಬೆಳೆಯ ಹೆಸರು ಬರೆಯಿರಿ",
  stage: "ಬೆಳೆಯ ಹಂತ",
  chooseStage: "ಹಂತ ಆಯ್ಕೆ ಮಾಡಿ",
  soilType: "ಮಣ್ಣಿನ ವಿಧ (ಐಚ್ಛಿಕ)",
  chooseSoil: "ಮಣ್ಣಿನ ವಿಧ ಆಯ್ಕೆ ಮಾಡಿ",
  soilUnknown: "ಗೊತ್ತಿಲ್ಲ",
  soilPh: "ಮಣ್ಣಿನ pH (ಐಚ್ಛಿಕ)",
  issue: "ಕಂಡ ಸಮಸ್ಯೆ (ಐಚ್ಛಿಕ)",
  issuePh: "ಯಾವ ಸಮಸ್ಯೆ ಕಾಣುತ್ತಿದೆ? ಉದಾ: ಎಲೆ ಹಳದಿಯಾಗುವುದು",
  soilTestInfo: "ಮಣ್ಣಿನ ಪರೀಕ್ಷೆಯ ಮಾಹಿತಿ (ಐಚ್ಛಿಕ)",
  soilTestPh: "ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಪತ್ರಿಕೆಯಿಂದ: NPK ಮೌಲ್ಯಗಳು...",
  organicFirst: "ಮೊದಲು ಸಾವಯವ ಗೊಬ್ಬರ",
  getPlan: "ಗೊಬ್ಬರ ಯೋಜನೆ ಪಡೆಯಿರಿ",
  preparing: "AI ನಿಮ್ಮ ಗೊಬ್ಬರ ಯೋಜನೆಯನ್ನು ತಯಾರಿಸುತ್ತಿದೆ...",
  status1: "ಬೆಳೆಯ ಹಂತವನ್ನು ಪರಿಶೀಲಿಸುತ್ತಿದೆ...",
  status2: "ಮಣ್ಣಿಗೆ ಪೋಷಕಾಂಶಗಳನ್ನು ಹೊಂದಿಸುತ್ತಿದೆ...",
  status3: "ಸುರಕ್ಷತಾ ಸಲಹೆಗಳನ್ನು ತಯಾರಿಸುತ್ತಿದೆ...",
  errFix: "ದಯವಿಟ್ಟು ಬೆಳೆ ಮತ್ತು ಹಂತ ಆಯ್ಕೆ ಮಾಡಿ",
  errPh: "ಮಣ್ಣಿನ pH 3 ರಿಂದ 11 ರ ನಡುವೆ ಇರಬೇಕು",
  errTitle: "ಗೊಬ್ಬರ ಯೋಜನೆ ಪಡೆಯಲಾಗಲಿಲ್ಲ",
  errNet: "ಏನೋ ತಪ್ಪಾಗಿದೆ. ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಮರುಪ್ರಯತ್ನಿಸಿ.",
  organicTitle: "ಸಾವಯವ ಆಯ್ಕೆಗಳು",
  chemicalTitle: "ರಾಸಾಯನಿಕ ಗೊಬ್ಬರಗಳು",
  pestTitle: "ಕೀಟ ನಿಯಂತ್ರಣ",
  ipmTitle: "ಸಂಯುಕ್ತ ಯೋಜನೆ (IPM)",
  safetyTitle: "ಸುರಕ್ಷತಾ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು",
  envTitle: "ಪರಿಸರ ಆರೈಕೆ",
  caution: "ಎಚ್ಚರಿಕೆ",
  how: "ಹೇಗೆ ಬಳಸುವುದು",
  when: "ಯಾವಾಗ ಹಾಕುವುದು",
  officerNote: "ನಿಖರವಾದ ಪ್ರಮಾಣಕ್ಕಾಗಿ ನಿಮ್ಮ ಸ್ಥಳೀಯ ಕೃಷಿ ಅಧಿಕಾರಿಯನ್ನು ಕೇಳಿ",
  officerSub: "ನಿಖರವಾದ ಪ್ರಮಾಣವು ನಿಮ್ಮ ಮಣ್ಣಿನ ಪರೀಕ್ಷಾ ವರದಿ ಮತ್ತು ಬೆಳೆಯ ಸ್ಥಿತಿಯನ್ನು ಅವಲಂಬಿಸಿದೆ",
  newPlan: "ಹೊಸ ಯೋಜನೆ",
  disclaimer: "ಮುಖ್ಯ",
};

const hi: typeof en = {
  intro: "सही समय पर सही पोषण - पहले जैविक",
  formTitle: "खाद योजना",
  crop: "फसल",
  chooseCrop: "फसल चुनें",
  otherCrop: "फसल का नाम",
  otherCropPh: "फसल का नाम लिखें",
  stage: "फसल की अवस्था",
  chooseStage: "अवस्था चुनें",
  soilType: "मिट्टी का प्रकार (वैकल्पिक)",
  chooseSoil: "मिट्टी का प्रकार चुनें",
  soilUnknown: "नहीं पता",
  soilPh: "मिट्टी का pH (वैकल्पिक)",
  issue: "दिख रही समस्या (वैकल्पिक)",
  issuePh: "क्या समस्या दिख रही है? जैसे: पत्तियां पीली होना",
  soilTestInfo: "मिट्टी परीक्षण की जानकारी (वैकल्पिक)",
  soilTestPh: "मिट्टी स्वास्थ्य कार्ड से: NPK मान...",
  organicFirst: "पहले जैविक खाद",
  getPlan: "खाद योजना पाएं",
  preparing: "AI आपकी खाद योजना तैयार कर रहा है...",
  status1: "फसल की अवस्था जाँच रहा है...",
  status2: "मिट्टी के अनुसार पोषक तत्व मिला रहा है...",
  status3: "सुरक्षा सुझाव तैयार कर रहा है...",
  errFix: "कृपया फसल और अवस्था चुनें",
  errPh: "मिट्टी का pH 3 से 11 के बीच होना चाहिए",
  errTitle: "खाद योजना नहीं मिल सकी",
  errNet: "कुछ गड़बड़ हुई। इंटरनेट जाँचें और फिर कोशिश करें।",
  organicTitle: "जैविक विकल्प",
  chemicalTitle: "रासायनिक खादें",
  pestTitle: "कीट नियंत्रण",
  ipmTitle: "एकीकृत योजना (IPM)",
  safetyTitle: "सुरक्षा एहतियात",
  envTitle: "पर्यावरण की देखभाल",
  caution: "सावधानी",
  how: "कैसे इस्तेमाल करें",
  when: "कब डालें",
  officerNote: "सही मात्रा के लिए अपने स्थानीय कृषि अधिकारी से पूछें",
  officerSub: "सही मात्रा आपकी मिट्टी परीक्षण रिपोर्ट और फसल की स्थिति पर निर्भर करती है",
  newPlan: "नई योजना",
  disclaimer: "महत्वपूर्ण",
};

const TXT = { en, kn, hi };

const CROPS = [
  "Tomato", "Paddy", "Maize", "Ragi", "Cotton", "Chilli", "Onion", "Potato",
  "Groundnut", "Banana", "Mango", "Coconut", "Grapes", "Coffee", "Arecanut",
  "Wheat", "Jowar", "Beans", "Other",
];

const STAGES = [
  { v: "sowing", en: "Sowing", kn: "ಬಿತ್ತನೆ", hi: "बुवाई" },
  { v: "vegetative", en: "Vegetative growth", kn: "ಬೆಳವಣಿಗೆಯ ಹಂತ", hi: "वानस्पतिक वृद्धि" },
  { v: "flowering", en: "Flowering", kn: "ಹೂ ಬಿಡುವ ಹಂತ", hi: "फूल आने की अवस्था" },
  { v: "fruiting", en: "Fruiting", kn: "ಹಣ್ಣಾಗುವ ಹಂತ", hi: "फल लगने की अवस्था" },
  { v: "harvest", en: "Harvest", kn: "ಕೊಯ್ಲು", hi: "कटाई" },
];

const SOILS = [
  { v: "unknown", en: "Don't know", kn: "ಗೊತ್ತಿಲ್ಲ", hi: "नहीं पता" },
  { v: "loamy", en: "Loamy soil", kn: "ಲೋಮಿ ಮಣ್ಣು", hi: "दोमट मिट्टी" },
  { v: "clay", en: "Clay soil", kn: "ಜೇಡಿ ಮಣ್ಣು", hi: "चिकनी मिट्टी" },
  { v: "sandy", en: "Sandy soil", kn: "ಮರಳು ಮಣ್ಣು", hi: "बलुई मिट्टी" },
  { v: "black", en: "Black soil", kn: "ಕಪ್ಪು ಮಣ್ಣು", hi: "काली मिट्टी" },
  { v: "red", en: "Red soil", kn: "ಕೆಂಪು ಮಣ್ಣು", hi: "लाल मिट्टी" },
  { v: "alluvial", en: "Alluvial soil", kn: "ವಡವಲ್ ಮಣ್ಣು", hi: "जलोढ़ मिट्टी" },
  { v: "laterite", en: "Laterite soil", kn: "ಲ್ಯಾಟರೈಟ್ ಮಣ್ಣು", hi: "लैटेराइट मिट्टी" },
];

/* ------------------------------ view ------------------------------ */

export default function FertilizerView() {
  const { lang, t } = useI18n();
  const s = TXT[lang];

  const [form, setForm] = useState<FertForm>(EMPTY_FORM);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusIdx, setStatusIdx] = useState(0);
  const [result, setResult] = useState<FertResult | null>(null);

  const statusLines = [s.status1, s.status2, s.status3];
  const resolvedCrop = form.crop === "Other" ? form.otherCrop.trim() : form.crop;

  useEffect(() => {
    if (!pending) return;
    setStatusIdx(0);
    const id = setInterval(() => setStatusIdx((i) => (i + 1) % statusLines.length), 2600);
    return () => clearInterval(id);
  }, [pending]);

  function setField<K extends keyof FertForm>(key: K, value: FertForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate(): boolean {
    const phOk = form.soilPh === "" || (Number(form.soilPh) >= 3 && Number(form.soilPh) <= 11);
    if (!resolvedCrop || !form.stage) {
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
    setResult(null);
    try {
      const res = await post<FertResult>("/api/ai/fertilizer", {
        crop: resolvedCrop,
        stage: form.stage,
        soilType: form.soilType && form.soilType !== "unknown" ? form.soilType : undefined,
        soilPh: form.soilPh !== "" ? Number(form.soilPh) : undefined,
        issue: form.issue.trim() || undefined,
        soilTestInfo: form.soilTestInfo.trim() || undefined,
        organicFirst: form.organicFirst,
        language: lang,
      });
      setResult(res);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "network_error");
    } finally {
      setPending(false);
    }
  }

  function resetAll() {
    setForm(EMPTY_FORM);
    setResult(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const hasAnyResult =
    result &&
    (result.organic.length > 0 ||
      result.chemical.length > 0 ||
      result.pestControl.length > 0 ||
      result.ipm.length > 0 ||
      result.safety.length > 0 ||
      result.environmental.length > 0);

  return (
    <div className="space-y-4">
      {/* intro card */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="flex items-start gap-3 p-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <FlaskConical className="size-6 text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-snug">{t("featFertilizer")}</h1>
            <p className="text-sm text-muted-foreground">{s.intro}</p>
          </div>
        </CardContent>
      </Card>

      {/* form */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{s.formTitle}</CardTitle>
          <CardDescription>{s.intro}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-4 pt-0">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{s.crop}</Label>
              <Select value={form.crop} onValueChange={(v) => setField("crop", v)}>
                <SelectTrigger className="w-full data-[size=default]:h-11">
                  <SelectValue placeholder={s.chooseCrop} />
                </SelectTrigger>
                <SelectContent>
                  {CROPS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{s.stage}</Label>
              <Select value={form.stage} onValueChange={(v) => setField("stage", v)}>
                <SelectTrigger className="w-full data-[size=default]:h-11">
                  <SelectValue placeholder={s.chooseStage} />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((o) => (
                    <SelectItem key={o.v} value={o.v}>
                      {o[lang]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {form.crop === "Other" && (
              <div className="space-y-1.5">
                <Label htmlFor="ft-other">{s.otherCrop}</Label>
                <Input
                  id="ft-other"
                  className="h-11"
                  value={form.otherCrop}
                  onChange={(e) => setField("otherCrop", e.target.value)}
                  placeholder={s.otherCropPh}
                />
              </div>
            )}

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
              <Label htmlFor="ft-ph">{s.soilPh}</Label>
              <Input
                id="ft-ph"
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
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ft-issue">{s.issue}</Label>
              <Input
                id="ft-issue"
                className="h-11"
                value={form.issue}
                onChange={(e) => setField("issue", e.target.value)}
                placeholder={s.issuePh}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ft-soiltest">{s.soilTestInfo}</Label>
              <Textarea
                id="ft-soiltest"
                className="min-h-20"
                value={form.soilTestInfo}
                onChange={(e) => setField("soilTestInfo", e.target.value)}
                placeholder={s.soilTestPh}
              />
            </div>
          </div>

          {/* organic first switch */}
          <div className="flex items-center justify-between rounded-lg border bg-secondary/10 px-3 py-3">
            <div className="flex items-center gap-2.5 pr-3">
              <Leaf className="size-5 shrink-0 text-green-700 dark:text-green-400" />
              <span className="text-sm font-medium">{s.organicFirst}</span>
            </div>
            <Switch
              checked={form.organicFirst}
              onCheckedChange={(v) => setField("organicFirst", v)}
              aria-label={s.organicFirst}
            />
          </div>

          <Button type="button" className="h-12 w-full text-base font-semibold" disabled={pending} onClick={onSubmit}>
            {pending ? (
              <>
                <Loader2 className="size-5 animate-spin" />
                {t("loading")}
              </>
            ) : (
              <>
                <FlaskConical className="size-5" />
                {s.getPlan}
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
            <p className="text-center text-sm font-medium">{s.preparing}</p>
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
        <div className="space-y-4">
          {result.organic.length > 0 && (
            <ResultCard icon={<Leaf className="size-5 text-green-700 dark:text-green-400" />} title={s.organicTitle}>
              <div className="space-y-2.5">
                {result.organic.map((item, i) => (
                  <FertItemRow key={i} item={item} howLabel={s.how} whenLabel={s.when} cautionLabel={s.caution} />
                ))}
              </div>
            </ResultCard>
          )}

          {result.chemical.length > 0 && (
            <ResultCard icon={<FlaskConical className="size-5 text-amber-600" />} title={s.chemicalTitle}>
              <div className="space-y-2.5">
                {result.chemical.map((item, i) => (
                  <FertItemRow
                    key={i}
                    item={item}
                    howLabel={s.how}
                    whenLabel={s.when}
                    cautionLabel={s.caution}
                    amber
                  />
                ))}
              </div>
            </ResultCard>
          )}

          {result.pestControl.length > 0 && (
            <ResultCard icon={<Bug className="size-5 text-primary" />} title={s.pestTitle}>
              <div className="space-y-2.5">
                {result.pestControl.map((item, i) => (
                  <FertItemRow key={i} item={item} howLabel={s.how} whenLabel={s.when} cautionLabel={s.caution} />
                ))}
              </div>
            </ResultCard>
          )}

          {result.ipm.length > 0 && (
            <ResultCard icon={<ClipboardList className="size-5 text-primary" />} title={s.ipmTitle}>
              <ol className="space-y-2">
                {result.ipm.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {i + 1}
                    </span>
                    <span className="text-sm leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </ResultCard>
          )}

          {result.safety.length > 0 && (
            <ResultCard
              icon={<ShieldAlert className="size-5 text-yellow-700 dark:text-yellow-400" />}
              title={s.safetyTitle}
              className="border-yellow-500/50 bg-yellow-50/60 dark:bg-yellow-950/20"
            >
              <ul className="space-y-1.5 text-sm">
                {result.safety.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-yellow-600" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </ResultCard>
          )}

          {result.environmental.length > 0 && (
            <ResultCard icon={<TreePine className="size-5 text-green-700 dark:text-green-400" />} title={s.envTitle}>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                {result.environmental.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-green-700/60" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </ResultCard>
          )}

          {!hasAnyResult && (
            <Card>
              <CardContent className="p-6 text-center">
                <Info className="mx-auto size-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">{t("disclaimerAI")}</p>
              </CardContent>
            </Card>
          )}

          {/* officer note */}
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="flex items-start gap-3 p-4">
              <Info className="mt-0.5 size-5 shrink-0 text-primary" />
              <div>
                <p className="font-semibold leading-snug">{s.officerNote}</p>
                <p className="text-sm text-muted-foreground">{s.officerSub}</p>
              </div>
            </CardContent>
          </Card>

          {/* disclaimer */}
          <Alert className="border-yellow-500/50 bg-yellow-50/60 text-yellow-900 dark:bg-yellow-950/20 dark:text-yellow-200 [&>svg]:text-yellow-600">
            <AlertTriangle className="size-5" />
            <AlertTitle>{s.disclaimer}</AlertTitle>
            <AlertDescription>
              {result.disclaimer ? <span className="block">{result.disclaimer}</span> : null}
              <span>{t("disclaimerAI")}</span>
            </AlertDescription>
          </Alert>

          <Button type="button" variant="outline" className="h-12 w-full text-base" onClick={resetAll}>
            <RotateCcw className="size-5" />
            {s.newPlan}
          </Button>
        </div>
      )}
    </div>
  );

  /* ---------- inner render helpers ---------- */

  function ResultCard({
    icon,
    title,
    children,
    className,
  }: {
    icon: React.ReactNode;
    title: string;
    children: React.ReactNode;
    className?: string;
  }) {
    return (
      <Card className={className}>
        <CardContent className="space-y-3 p-4">
          <div className="flex items-center gap-2 font-semibold">
            {icon}
            <span>{title}</span>
          </div>
          {children}
        </CardContent>
      </Card>
    );
  }

  function FertItemRow({
    item,
    howLabel,
    whenLabel,
    cautionLabel,
    amber = false,
  }: {
    item: FertItem;
    howLabel: string;
    whenLabel: string;
    cautionLabel: string;
    amber?: boolean;
  }) {
    return (
      <div
        className={cn(
          "rounded-lg border p-3",
          amber && "border-amber-300/70 bg-amber-50/50 dark:border-amber-800/60 dark:bg-amber-950/20"
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold">{item.name}</span>
          {item.caution && (
            <Badge className="border border-yellow-500/60 bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300">
              {cautionLabel}: {item.caution}
            </Badge>
          )}
        </div>
        {item.how && (
          <p className="mt-1.5 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{howLabel}: </span>
            {item.how}
          </p>
        )}
        {item.when && (
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5 shrink-0" />
            <span>
              <span className="font-medium">{whenLabel}: </span>
              {item.when}
            </span>
          </p>
        )}
      </div>
    );
  }
}
