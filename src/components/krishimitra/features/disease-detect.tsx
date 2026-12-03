"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useAppStore } from "@/lib/stores";
import { get, post, compressImage, ApiError } from "@/lib/api-client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bug, Camera, ImagePlus, Search, HelpCircle, Zap, ShieldCheck, Siren,
  AlertTriangle, Loader2, RotateCcw, Save, LogIn, FolderPlus, CheckCircle2,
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
import { cn } from "@/lib/utils";

/* ------------------------------ types ------------------------------ */

type DiagnosisType = "disease" | "pest" | "deficiency" | "damage";
type Severity = "low" | "medium" | "high";

interface Diagnosis {
  name: string;
  type: DiagnosisType;
  confidence: number;
  symptoms: string[];
  causes: string[];
  actions: string[];
  prevention: string[];
  severity: Severity;
  consultExpert: boolean;
}

interface DetectResult {
  qualityWarning?: string;
  diagnoses: Diagnosis[];
  disclaimer: string;
}

interface FarmLite {
  id: string;
  name: string;
}

/* ------------------------------ trilingual text ------------------------------ */

const en = {
  intro: "Take a photo of the affected plant leaf - AI identifies the problem",
  formTitle: "Crop photo check",
  crop: "Which crop?",
  chooseCrop: "Choose crop",
  otherCrop: "Crop name",
  otherCropPh: "Type crop name",
  takePhoto: "Take photo",
  fromGallery: "From gallery",
  retake: "Retake photo",
  analyze: "Check with AI",
  examining: "AI is examining your crop photo...",
  errImageType: "Please select an image file",
  errImageSize: "Image is too large (max 5 MB)",
  errImage: "Could not read image. Please try another photo.",
  errCrop: "Please choose a crop first",
  errTitle: "Could not check the photo",
  errNet: "Something went wrong. Check your internet and try again.",
  noDiagnosis: "Could not identify confidently.",
  noDiagnosisTips:
    "Tips: take photo in good daylight, hold the phone steady, focus on ONE leaf or affected area, try 2-3 different angles.",
  symptoms: "Symptoms",
  causes: "Possible causes",
  doNow: "What to do now",
  prevention: "Prevention for next time",
  consult: "This looks serious - contact your agriculture officer or Kisan Call Centre 1800-180-1551 (free)",
  qualityTitle: "Photo quality note",
  confidence: "Confidence",
  severity: "Severity",
  sevLow: "Low",
  sevMedium: "Medium",
  sevHigh: "High",
  typeDisease: "Disease",
  typePest: "Pest",
  typeDeficiency: "Deficiency",
  typeDamage: "Damage",
  saveTitle: "Save this report",
  chooseFarm: "Choose farm",
  noFarms: "No farms yet. Create a farm first to save reports.",
  goFarm: "Create farm",
  savedOk: "Report saved to your farm",
  loginToSave: "Login to save reports to your farm and track them",
  disclaimer: "Important",
};

const kn: typeof en = {
  intro: "ಸೋಂಕಿಗೆ ಒಳಗಾದ ಎಲೆಯ ಫೋಟೋ ತೆಗೆಯಿರಿ - AI ಸಮಸ್ಯೆಯನ್ನು ಗುರುತಿಸುತ್ತದೆ",
  formTitle: "ಬೆಳೆಯ ಫೋಟೋ ಪರಿಶೀಲನೆ",
  crop: "ಯಾವ ಬೆಳೆ?",
  chooseCrop: "ಬೆಳೆ ಆಯ್ಕೆ ಮಾಡಿ",
  otherCrop: "ಬೆಳೆಯ ಹೆಸರು",
  otherCropPh: "ಬೆಳೆಯ ಹೆಸರು ಬರೆಯಿರಿ",
  takePhoto: "ಫೋಟೋ ತೆಗೆಯಿರಿ",
  fromGallery: "ಗ್ಯಾಲರಿಯಿಂದ",
  retake: "ಮರು ಫೋಟೋ",
  analyze: "AI ಮೂಲಕ ಪರಿಶೀಲಿಸಿ",
  examining: "AI ನಿಮ್ಮ ಬೆಳೆಯ ಫೋಟೋವನ್ನು ಪರಿಶೀಲಿಸುತ್ತಿದೆ...",
  errImageType: "ದಯವಿಟ್ಟು ಚಿತ್ರ ಫೈಲ್ ಆಯ್ಕೆ ಮಾಡಿ",
  errImageSize: "ಚಿತ್ರ ತುಂಬಾ ದೊಡ್ಡದಾಗಿದೆ (ಗರಿಷ್ಠ 5 MB)",
  errImage: "ಚಿತ್ರ ಓದಲಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಬೇರೊಂದು ಫೋಟೋ ಪ್ರಯತ್ನಿಸಿ.",
  errCrop: "ದಯವಿಟ್ಟು ಮೊದಲು ಬೆಳೆ ಆಯ್ಕೆ ಮಾಡಿ",
  errTitle: "ಫೋಟೋ ಪರಿಶೀಲಿಸಲಾಗಲಿಲ್ಲ",
  errNet: "ಏನೋ ತಪ್ಪಾಗಿದೆ. ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಮರುಪ್ರಯತ್ನಿಸಿ.",
  noDiagnosis: "ಖಚಿತವಾಗಿ ಗುರುತಿಸಲಾಗಲಿಲ್ಲ.",
  noDiagnosisTips:
    "ಸಲಹೆಗಳು: ಹಗಲಿನ ಚೆನ್ನಾದ ಬೆಳಕಿನಲ್ಲಿ ಫೋಟೋ ತೆಗೆಯಿರಿ, ಫೋನ್ ಅನ್ನು ಸ್ಥಿರವಾಗಿ ಹಿಡಿಯಿರಿ, ಒಂದು ಎಲೆ ಅಥವಾ ಸೋಂಕಿನ ಭಾಗದ ಮೇಲೆ ಮಾತ್ರ ಕೇಂದ್ರೀಕರಿಸಿ, 2-3 ಬೇರೆ ಕೋನಗಳಿಂದ ಪ್ರಯತ್ನಿಸಿ.",
  symptoms: "ಲಕ್ಷಣಗಳು",
  causes: "ಸಾಧ್ಯವಾದ ಕಾರಣಗಳು",
  doNow: "ಈಗ ಏನು ಮಾಡಬೇಕು",
  prevention: "ಮುಂದಿನ ಬಾರಿ ತಡೆಗಟ್ಟುವಿಕೆ",
  consult: "ಇದು ಗಂಭೀರವಾಗಿ ಕಾಣುತ್ತದೆ - ನಿಮ್ಮ ಕೃಷಿ ಅಧಿಕಾರಿ ಅಥವಾ ಕಿಸಾನ್ ಕಾಲ್ ಸೆಂಟರ್ 1800-180-1551 (ಉಚಿತ) ಅನ್ನು ಸಂಪರ್ಕಿಸಿ",
  qualityTitle: "ಫೋಟೋ ಗುಣಮಟ್ಟದ ಟಿಪ್ಪಣಿ",
  confidence: "ವಿಶ್ವಾಸ",
  severity: "ತೀವ್ರತೆ",
  sevLow: "ಕಡಿಮೆ",
  sevMedium: "ಮಧ್ಯಮ",
  sevHigh: "ಹೆಚ್ಚು",
  typeDisease: "ರೋಗ",
  typePest: "ಕೀಟ",
  typeDeficiency: "ಪೋಷಕಾಂಶ ಕೊರತೆ",
  typeDamage: "ಹಾನಿ",
  saveTitle: "ಈ ವರದಿಯನ್ನು ಉಳಿಸಿ",
  chooseFarm: "ಹೊಲ ಆಯ್ಕೆ ಮಾಡಿ",
  noFarms: "ಇನ್ನೂ ಹೊಲ ಇಲ್ಲ. ವರದಿಗಳನ್ನು ಉಳಿಸಲು ಮೊದಲು ಹೊಲ ಸೃಷ್ಟಿಸಿ.",
  goFarm: "ಹೊಲ ಸೃಷ್ಟಿಸಿ",
  savedOk: "ವರದಿ ನಿಮ್ಮ ಹೊಲಕ್ಕೆ ಉಳಿಸಲಾಯಿತು",
  loginToSave: "ವರದಿಗಳನ್ನು ನಿಮ್ಮ ಹೊಲಕ್ಕೆ ಉಳಿಸಲು ಮತ್ತು ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಲಾಗಿನ್ ಮಾಡಿ",
  disclaimer: "ಮುಖ್ಯ",
};

const hi: typeof en = {
  intro: "पीड़ित पौधे की पत्ती की फोटो लें - AI समस्या पहचानेगा",
  formTitle: "फसल फोटो जाँच",
  crop: "कौन सी फसल?",
  chooseCrop: "फसल चुनें",
  otherCrop: "फसल का नाम",
  otherCropPh: "फसल का नाम लिखें",
  takePhoto: "फोटो लें",
  fromGallery: "गैलरी से",
  retake: "फिर से फोटो लें",
  analyze: "AI से जाँच करें",
  examining: "AI आपकी फसल की फोटो की जाँच कर रहा है...",
  errImageType: "कृपया इमेज फ़ाइल चुनें",
  errImageSize: "इमेज बहुत बड़ी है (अधिकतम 5 MB)",
  errImage: "इमेज पढ़ नहीं पाए। कृपया दूसरी फोटो आज़माएं।",
  errCrop: "कृपया पहले फसल चुनें",
  errTitle: "फोटो की जाँच नहीं हो सकी",
  errNet: "कुछ गड़बड़ हुई। इंटरनेट जाँचें और फिर कोशिश करें।",
  noDiagnosis: "पक्के तौर पर पहचान नहीं कर पाए।",
  noDiagnosisTips:
    "सुझाव: अच्छी दिन की रोशनी में फोटो लें, फोन को स्थिर रखें, एक पत्ती या प्रभावित हिस्से पर फोकस करें, 2-3 अलग कोणों से आज़माएं।",
  symptoms: "लक्षण",
  causes: "संभावित कारण",
  doNow: "अभी क्या करें",
  prevention: "अगली बार के लिए रोकथाम",
  consult: "यह गंभीर दिखता है - अपने कृषि अधिकारी या किसान कॉल सेंटर 1800-180-1551 (निःशुल्क) से संपर्क करें",
  qualityTitle: "फोटो गुणवत्ता नोट",
  confidence: "विश्वास",
  severity: "गंभीरता",
  sevLow: "कम",
  sevMedium: "मध्यम",
  sevHigh: "अधिक",
  typeDisease: "रोग",
  typePest: "कीट",
  typeDeficiency: "पोषक तत्व की कमी",
  typeDamage: "क्षति",
  saveTitle: "यह रिपोर्ट सेव करें",
  chooseFarm: "खेत चुनें",
  noFarms: "अभी कोई खेत नहीं। रिपोर्ट सेव करने के लिए पहले खेत बनाएं।",
  goFarm: "खेत बनाएं",
  savedOk: "रिपोर्ट आपके खेत में सेव हो गई",
  loginToSave: "रिपोर्ट को अपने खेत में सेव करने और ट्रैक करने के लिए लॉगिन करें",
  disclaimer: "महत्वपूर्ण",
};

const TXT = { en, kn, hi };

const CROPS = [
  "Tomato", "Paddy", "Maize", "Ragi", "Cotton", "Chilli", "Onion", "Potato",
  "Groundnut", "Banana", "Mango", "Coconut", "Grapes", "Coffee", "Arecanut",
  "Wheat", "Jowar", "Beans", "Other",
];

const TYPE_BADGE: Record<DiagnosisType, string> = {
  disease: "border-destructive/20 bg-destructive/10 text-destructive",
  pest: "border-accent bg-accent text-accent-foreground",
  deficiency: "border-secondary bg-secondary/20 text-primary",
  damage: "border-transparent bg-muted text-muted-foreground",
};

const SEVERITY_BADGE: Record<Severity, string> = {
  low: "border-green-200 bg-green-100 text-green-800 dark:border-green-900 dark:bg-green-950 dark:text-green-300",
  medium: "border-yellow-200 bg-yellow-100 text-yellow-800 dark:border-yellow-900 dark:bg-yellow-950 dark:text-yellow-300",
  high: "border-red-200 bg-red-100 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300",
};

/* ------------------------------ view ------------------------------ */

export default function DiseaseDetectView() {
  const { lang, t } = useI18n();
  const s = TXT[lang];
  const user = useAppStore((st) => st.user);
  const setView = useAppStore((st) => st.setView);
  const setLastDisease = useAppStore((st) => st.setLastDisease);
  const queryClient = useQueryClient();

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const [cropSel, setCropSel] = useState("");
  const [otherCrop, setOtherCrop] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DetectResult | null>(null);
  const [farms, setFarms] = useState<FarmLite[]>([]);
  const [farmId, setFarmId] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedDone, setSavedDone] = useState(false);

  /* fetch farms when logged in (for save-to-farm) */
  useEffect(() => {
    if (!user) {
      setFarms([]);
      setFarmId("");
      return;
    }
    let alive = true;
    get<{ farms: FarmLite[] }>("/api/farms")
      .then((d) => {
        if (!alive) return;
        setFarms(d.farms ?? []);
        if (d.farms && d.farms.length > 0) setFarmId((cur) => cur || d.farms[0].id);
      })
      .catch(() => {
        /* save option is optional - ignore errors */
      });
    return () => {
      alive = false;
    };
  }, [user]);

  const resolvedCropName = cropSel === "Other" ? otherCrop.trim() : cropSel;
  const canAnalyze = !!imageDataUrl && !!resolvedCropName && !pending;

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error(s.errImageType);
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error(s.errImageSize);
      return;
    }
    compressImage(f, 1024, 0.82)
      .then((url) => {
        setImageDataUrl(url);
        setResult(null);
        setError(null);
        setSavedDone(false);
      })
      .catch(() => {
        toast.error(s.errImage);
      });
  }

  function retake() {
    setImageDataUrl(null);
    setResult(null);
    setError(null);
    setSavedDone(false);
  }

  async function onAnalyze() {
    if (!imageDataUrl) return;
    if (!resolvedCropName) {
      toast.error(s.errCrop);
      return;
    }
    setPending(true);
    setError(null);
    setResult(null);
    try {
      const res = await post<DetectResult>("/api/ai/disease-detect", {
        imageDataUrl,
        cropName: resolvedCropName,
        language: lang,
      });
      setResult(res);
      setSavedDone(false);
      setLastDisease({
        cropName: resolvedCropName,
        diagnoses: res.diagnoses,
        at: new Date().toISOString(),
      });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "network_error");
    } finally {
      setPending(false);
    }
  }

  async function saveReport() {
    if (!user || !result) return;
    if (!farmId) {
      toast.error(s.chooseFarm);
      return;
    }
    setSaving(true);
    try {
      const top = result.diagnoses[0];
      const approxBytes = Math.round((imageDataUrl?.length ?? 0) * 0.75);
      await post("/api/disease-reports", {
        farmId,
        cropName: resolvedCropName,
        imageData: imageDataUrl && approxBytes <= 150 * 1024 ? imageDataUrl : undefined,
        diagnosis: top?.name ?? "Unknown",
        confidence: top?.confidence,
        severity: top?.severity,
        recommendations: JSON.stringify(result.diagnoses),
      });
      toast.success(s.savedOk);
      setSavedDone(true);
      queryClient.invalidateQueries({ queryKey: ["disease-reports"] });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "network_error");
    } finally {
      setSaving(false);
    }
  }

  const severityLabel = (sev: Severity) =>
    sev === "low" ? s.sevLow : sev === "medium" ? s.sevMedium : s.sevHigh;
  const typeLabel = (ty: DiagnosisType) =>
    ty === "disease" ? s.typeDisease : ty === "pest" ? s.typePest : ty === "deficiency" ? s.typeDeficiency : s.typeDamage;

  return (
    <div className="space-y-4">
      {/* intro card */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="flex items-start gap-3 p-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Bug className="size-6 text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-snug">{t("featDisease")}</h1>
            <p className="text-sm text-muted-foreground">{s.intro}</p>
          </div>
        </CardContent>
      </Card>

      {/* crop + image form */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{s.formTitle}</CardTitle>
          <CardDescription>{s.intro}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-4 pt-0">
          <div className="space-y-1.5">
            <Label>{s.crop}</Label>
            <Select value={cropSel} onValueChange={(v) => setCropSel(v)}>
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

          {cropSel === "Other" && (
            <div className="space-y-1.5">
              <Label htmlFor="dd-other">{s.otherCrop}</Label>
              <Input
                id="dd-other"
                className="h-11"
                value={otherCrop}
                onChange={(e) => setOtherCrop(e.target.value)}
                placeholder={s.otherCropPh}
              />
            </div>
          )}

          {/* image capture buttons */}
          {!imageDataUrl && (
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="h-14 flex-1 flex-col gap-1"
                onClick={() => cameraRef.current?.click()}
              >
                <Camera className="size-5" />
                <span className="text-sm">{s.takePhoto}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-14 flex-1 flex-col gap-1"
                onClick={() => galleryRef.current?.click()}
              >
                <ImagePlus className="size-5" />
                <span className="text-sm">{s.fromGallery}</span>
              </Button>
            </div>
          )}

          {/* hidden file inputs */}
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={onPickFile}
          />
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onPickFile}
          />

          {/* preview */}
          {imageDataUrl && (
            <div className="space-y-2">
              <img
                src={imageDataUrl}
                alt={resolvedCropName || "crop"}
                className="max-h-64 w-full rounded-xl border object-contain"
              />
              <Button type="button" variant="outline" className="h-11 w-full" onClick={retake}>
                <RotateCcw className="size-4" />
                {s.retake}
              </Button>
            </div>
          )}

          <Button
            type="button"
            className="h-12 w-full text-base font-semibold"
            disabled={!canAnalyze}
            onClick={onAnalyze}
          >
            {pending ? (
              <>
                <Loader2 className="size-5 animate-spin" />
                {t("loading")}
              </>
            ) : (
              <>
                <Search className="size-5" />
                {s.analyze}
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* pending */}
      {pending && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-6">
            <div className="relative flex items-center justify-center">
              <span className="absolute size-16 animate-ping rounded-full bg-primary/25" />
              <span className="relative flex size-16 items-center justify-center rounded-full bg-primary/10">
                <Camera className="size-7 text-primary" />
              </span>
            </div>
            <p className="text-center text-sm font-medium">{s.examining}</p>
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
            <Button type="button" variant="outline" className="mt-2 h-11" onClick={onAnalyze}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* results */}
      {result && !pending && (
        <div className="space-y-4">
          {/* quality warning */}
          {result.qualityWarning && (
            <Alert className="border-yellow-500/50 bg-yellow-50/60 text-yellow-900 dark:bg-yellow-950/20 dark:text-yellow-200 [&>svg]:text-yellow-600">
              <AlertTriangle className="size-5" />
              <AlertTitle>{s.qualityTitle}</AlertTitle>
              <AlertDescription>{result.qualityWarning}</AlertDescription>
            </Alert>
          )}

          {/* empty diagnoses */}
          {result.diagnoses.length === 0 && (
            <Card>
              <CardContent className="space-y-3 p-6 text-center">
                <Search className="mx-auto size-8 text-muted-foreground" />
                <p className="font-semibold">{s.noDiagnosis}</p>
                <p className="text-sm text-muted-foreground">{s.noDiagnosisTips}</p>
                <Button type="button" className="h-11" onClick={retake}>
                  <RotateCcw className="size-4" />
                  {s.retake}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* diagnosis cards */}
          {result.diagnoses.map((d, idx) => (
            <Card key={`${d.name}-${idx}`}>
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xl font-bold leading-tight">{d.name}</span>
                  <Badge className={cn("border", TYPE_BADGE[d.type])}>{typeLabel(d.type)}</Badge>
                  <Badge className={cn("border", SEVERITY_BADGE[d.severity])}>
                    {s.severity}: {severityLabel(d.severity)}
                  </Badge>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{s.confidence}</span>
                    <span className="font-semibold">{Math.round(d.confidence * 100)}%</span>
                  </div>
                  <Progress
                    value={Math.round(d.confidence * 100)}
                    className={cn(
                      "h-2",
                      d.confidence >= 0.75
                        ? "[&>div]:bg-green-600"
                        : d.confidence >= 0.5
                          ? "[&>div]:bg-yellow-500"
                          : "[&>div]:bg-muted-foreground/60"
                    )}
                  />
                </div>

                {d.symptoms.length > 0 && (
                  <>
                    <Separator />
                    <InfoList icon={Search} title={s.symptoms} items={d.symptoms} />
                  </>
                )}
                {d.causes.length > 0 && <InfoList icon={HelpCircle} title={s.causes} items={d.causes} />}

                {/* what to do now */}
                {d.actions.length > 0 && (
                  <div className="rounded-lg bg-primary/5 p-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                      <Zap className="size-4" />
                      {s.doNow}
                    </div>
                    <ol className="mt-2 space-y-1.5">
                      {d.actions.map((a, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                            {i + 1}
                          </span>
                          <span className="leading-relaxed">{a}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {d.prevention.length > 0 && (
                  <InfoList icon={ShieldCheck} title={s.prevention} items={d.prevention} />
                )}

                {d.consultExpert && (
                  <Alert variant="destructive">
                    <Siren className="size-5" />
                    <AlertDescription className="font-medium">{s.consult}</AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          ))}

          {/* save report */}
          {result.diagnoses.length > 0 && (
            <Card>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center gap-2 font-semibold">
                  <Save className="size-5 text-primary" />
                  {s.saveTitle}
                </div>

                {user ? (
                  farms.length > 0 ? (
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Select value={farmId} onValueChange={setFarmId}>
                        <SelectTrigger className="w-full flex-1 data-[size=default]:h-11">
                          <SelectValue placeholder={s.chooseFarm} />
                        </SelectTrigger>
                        <SelectContent>
                          {farms.map((f) => (
                            <SelectItem key={f.id} value={f.id}>
                              {f.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        className="h-11 sm:w-auto"
                        disabled={saving || savedDone}
                        onClick={saveReport}
                      >
                        {saving ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Save className="size-4" />
                        )}
                        {savedDone ? <CheckCircle2 className="size-4" /> : null}
                        {t("save")}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <p className="flex-1 text-sm text-muted-foreground">{s.noFarms}</p>
                      <Button type="button" variant="outline" className="h-11" onClick={() => setView("farm")}>
                        <FolderPlus className="size-4" />
                        {s.goFarm}
                      </Button>
                    </div>
                  )
                ) : (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <p className="flex-1 text-sm text-muted-foreground">{s.loginToSave}</p>
                    <Button type="button" className="h-11" onClick={() => setView("profile")}>
                      <LogIn className="size-4" />
                      {t("login")}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* disclaimer */}
          <Alert className="border-yellow-500/50 bg-yellow-50/60 text-yellow-900 dark:bg-yellow-950/20 dark:text-yellow-200 [&>svg]:text-yellow-600">
            <AlertTriangle className="size-5" />
            <AlertTitle>{s.disclaimer}</AlertTitle>
            <AlertDescription>
              {result.disclaimer ? <span className="block">{result.disclaimer}</span> : null}
              <span>{t("disclaimerAI")}</span>
            </AlertDescription>
          </Alert>
        </div>
      )}
    </div>
  );

  /* ---------- inner render helper ---------- */

  function InfoList({
    icon: Icon,
    title,
    items,
  }: {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    items: string[];
  }) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Icon className="size-4 text-primary" />
          {title}
        </div>
        <ul className="space-y-1 pl-1 text-sm text-muted-foreground">
          {items.map((item, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
              <span className="leading-relaxed">{item}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
}
