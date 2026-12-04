"use client";

import React, { useMemo, useState } from "react";
import {
  Calculator, IndianRupee, Package, Banknote, Wallet, RotateCcw,
  Sprout, Scale, ListChecks, ClipboardList,
} from "lucide-react";
import { toast } from "sonner";
import {
  ResponsiveContainer, BarChart as RBarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from "recharts";
import { useI18n } from "@/lib/i18n";
import { useAppStore } from "@/lib/stores";
import { get, inr, num, ApiError } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

/* ---------------------------------- types --------------------------------- */

type Category = "seed" | "fertilizer" | "pesticide" | "labour" | "irrigation" | "transport" | "equipment" | "other";

interface FarmResp {
  landArea?: number;
  areaUnit?: string;
  expenses?: { category: string; amount: number }[];
}

const CATS: Category[] = ["seed", "fertilizer", "pesticide", "labour", "irrigation", "transport", "equipment", "other"];

/** Parse an input string into a positive number (0 when empty/invalid). */
function toNum(v: string): number {
  const parsed = parseFloat(v);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/** Datalist suggestions (common Karnataka crops). */
const COMMON_CROPS = [
  "Tomato", "Onion", "Potato", "Paddy (Rice)", "Ragi (Finger Millet)", "Jowar (Sorghum)",
  "Maize", "Cotton", "Groundnut", "Chilli", "Banana", "Coconut", "Arecanut", "Coffee",
  "Sugarcane", "Sunflower", "Soybean", "Pigeon Pea (Tur)", "Gram", "Mango", "Grapes",
  "Carrot", "Beans", "Brinjal",
];

const TXT = {
  en: {
    heading: "Profit Calculator",
    landArea: "Land area",
    unit: "Unit",
    acre: "Acre",
    hectare: "Hectare",
    unitNote: "1 hectare = 2.471 acre",
    cropName: "Crop name",
    cropPh: "e.g. Tomato",
    expenses: "Expenses per total area (₹)",
    seed: "Seed",
    fertilizer: "Fertilizer",
    pesticide: "Pesticide",
    labour: "Labour",
    irrigation: "Irrigation",
    transport: "Transport",
    equipment: "Equipment",
    other: "Other",
    useFarmExpenses: "Use my farm expenses",
    yieldLabel: "Expected yield per acre (quintal)",
    priceLabel: "Expected selling price (₹/quintal)",
    results: "Your estimate",
    totalInvestment: "Total investment",
    production: "Expected production",
    quintal: "quintal",
    revenue: "Estimated revenue",
    profit: "Estimated profit",
    loss: "Loss",
    breakEvenTitle: "Break-even price",
    breakEvenText: (p: string) => `You need at least ${p}/quintal to recover all costs`,
    breakEvenExplain: "Break-even means the price at which you neither gain nor lose. Sell above this price to make a profit.",
    scenarios: "What if price or yield changes?",
    best: "Best",
    expected: "Expected",
    worst: "Worst",
    investChartTitle: "Investment by category",
    scenarioChartTitle: "Scenario comparison",
    revenueShort: "Revenue",
    profitShort: "Profit",
    noInvestData: "Enter your expenses above to see this chart.",
    howTitle: "How this works",
    explainProfit: "Profit = (Total production x selling price) - Total investment.",
    explainBreakEven: "Break-even price shows the minimum rate you need to cover all costs.",
    explainScenario: "Scenarios show what happens if price or yield is better or worse than expected.",
    reset: "Reset",
    assumptions: "Assumptions: yields/prices you entered - actual results vary with weather, pests and market.",
    farmFilled: (n: number) => `Prefilled ${n} expense types from your farms`,
    noFarmExpenses: "No expenses recorded in your farms yet",
    loginNeeded: "Please login to use your farm expenses",
    fetchFailed: "Could not load your farm expenses. Please try again.",
    areaMustBePositive: "Please enter a land area greater than 0",
  },
  kn: {
    heading: "ಲಾಭ ಲೆಕ್ಕ",
    landArea: "ಭೂಮಿ ವಿಸ್ತೀರ್ಣ",
    unit: "ಏಕಮಾನ",
    acre: "ಎಕರೆ",
    hectare: "ಹೆಕ್ಟೇರ್",
    unitNote: "1 ಹೆಕ್ಟೇರ್ = 2.471 ಎಕರೆ",
    cropName: "ಬೆಳೆ ಹೆಸರು",
    cropPh: "ಉದಾ. ಟೊಮ್ಯಾಟೊ",
    expenses: "ಒಟ್ಟು ಪ್ರದೇಶಕ್ಕೆ ವೆಚ್ಚಗಳು (₹)",
    seed: "ಬೀಜ",
    fertilizer: "ಗೊಬ್ಬರ",
    pesticide: "ಕೀಟನಾಶಕ",
    labour: "ಕೂಲಿ",
    irrigation: "ನೀರಾವರಿ",
    transport: "ಸಾಗಣೆ",
    equipment: "ಉಪಕರಣ",
    other: "ಇತರೆ",
    useFarmExpenses: "ನನ್ನ ಹೊಲದ ವೆಚ್ಚ ಬಳಸಿ",
    yieldLabel: "ಪ್ರತಿ ಎಕರೆಗೆ ನಿರೀಕ್ಷಿತ ಇಳುವಯಿತು (ಕ್ವಿಂಟಲ್)",
    priceLabel: "ನಿರೀಕ್ಷಿತ ಮಾರಾಟ ಬೆಲೆ (₹/ಕ್ವಿಂಟಲ್)",
    results: "ನಿಮ್ಮ ಅಂದಾಜು",
    totalInvestment: "ಒಟ್ಟು ಹೂಡಿಕೆ",
    production: "ನಿರೀಕ್ಷಿತ ಉತ್ಪಾದನೆ",
    quintal: "ಕ್ವಿಂಟಲ್",
    revenue: "ಅಂದಾಜು ಆದಾಯ",
    profit: "ಅಂದಾಜು ಲಾಭ",
    loss: "ನಷ್ಟ",
    breakEvenTitle: "ಸಮಬೆಲೆ (ಬ್ರೇಕ್-ಈವನ್)",
    breakEvenText: (p: string) => `ಎಲ್ಲಾ ವೆಚ್ಚ ವಸೂಲಿ ಮಾಡಲು ಕನಿಷ್ಠ ${p}/ಕ್ವಿಂಟಲ್ ಬೇಕು`,
    breakEvenExplain: "ಸಮಬೆಲೆ ಎಂದರೆ ಲಾಭ-ನಷ್ಟವಿಲ್ಲದ ಬೆಲೆ. ಈ ಬೆಲೆಗಿಂತ ಹೆಚ್ಚು ಮಾರಿದರೆ ಲಾಭ.",
    scenarios: "ಬೆಲೆ ಅಥವಾ ಇಳುವಯಿತು ಬದಲಾದರೆ?",
    best: "ಅತ್ಯುತ್ತಮ",
    expected: "ನಿರೀಕ್ಷಿತ",
    worst: "ಅತ್ಯಂತ ಕೆಟ್ಟ",
    investChartTitle: "ವರ್ಗವಾರು ಹೂಡಿಕೆ",
    scenarioChartTitle: "ಪರಿಸ್ಥಿತಿ ಹೋಲಿಕೆ",
    revenueShort: "ಆದಾಯ",
    profitShort: "ಲಾಭ",
    noInvestData: "ಈ ಚಿತ್ರವನ್ನು ನೋಡಲು ಮೇಲೆ ನಿಮ್ಮ ವೆಚ್ಚ ನಮೂದಿಸಿ.",
    howTitle: "ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
    explainProfit: "ಲಾಭ = (ಒಟ್ಟು ಉತ್ಪಾದನೆ x ಮಾರಾಟ ಬೆಲೆ) - ಒಟ್ಟು ಹೂಡಿಕೆ.",
    explainBreakEven: "ಸಮಬೆಲೆ ಎಲ್ಲಾ ವೆಚ್ಚ ಆವರಿಸಲು ಬೇಕಾದ ಕನಿಷ್ಠ ದರವನ್ನು ತೋರಿಸುತ್ತದೆ.",
    explainScenario: "ಬೆಲೆ ಅಥವಾ ಇಳುವಯಿತು ನಿರೀಕ್ಷೆಗಿಂತ ಕಡಿಮೆ/ಹೆಚ್ಚಾದರೆ ಏನಾಗುತ್ತದೆ ಎಂದು ಪರಿಸ್ಥಿತಿಗಳು ತೋರಿಸುತ್ತವೆ.",
    reset: "ಮರುಹೊಂದಿಸಿ",
    assumptions: "ಊಹೆಗಳು: ನೀವು ನಮೂದಿಸಿದ ಇಳುವಯಿತು/ಬೆಲೆಗಳು - ವಾಸ್ತವ ಫಲಿತಾಂಶ ಹವಾಮಾನ, ಕೀಟ ಮತ್ತು ಮಾರುಕಟ್ಟೆಯನ್ನು ಅವಲಂಬಿಸಿ ಬದಲಾಗುತ್ತದೆ.",
    farmFilled: (n: number) => `ನಿಮ್ಮ ಹೊಲಗಳಿಂದ ${n} ವೆಚ್ಚ ವಿಧ ಭರ್ತಿ ಮಾಡಲಾಯಿತು`,
    noFarmExpenses: "ನಿಮ್ಮ ಹೊಲಗಳಲ್ಲಿ ಇನ್ನೂ ವೆಚ್ಚಗಳು ದಾಖಲಾಗಿಲ್ಲ",
    loginNeeded: "ನಿಮ್ಮ ಹೊಲದ ವೆಚ್ಚ ಬಳಸಲು ಲಾಗಿನ್ ಮಾಡಿ",
    fetchFailed: "ನಿಮ್ಮ ಹೊಲದ ವೆಚ್ಚ ತರಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮರುಪ್ರಯತ್ನಿಸಿ.",
    areaMustBePositive: "ದಯವಿಟ್ಟು 0 ಗಿಂತ ಹೆಚ್ಚು ಭೂಮಿ ವಿಸ್ತೀರ್ಣ ನಮೂದಿಸಿ",
  },
  hi: {
    heading: "लाभ गणना",
    landArea: "भूमि क्षेत्र",
    unit: "इकाई",
    acre: "एकड़",
    hectare: "हेक्टेयर",
    unitNote: "1 हेक्टेयर = 2.471 एकड़",
    cropName: "फसल का नाम",
    cropPh: "जैसे टमाटर",
    expenses: "कुल क्षेत्र के लिए खर्च (₹)",
    seed: "बीज",
    fertilizer: "खाद",
    pesticide: "कीटनाशक",
    labour: "मजदूरी",
    irrigation: "सिंचाई",
    transport: "ढुलाई",
    equipment: "उपकरण",
    other: "अन्य",
    useFarmExpenses: "मेरे खेत का खर्च उपयोग करें",
    yieldLabel: "प्रति एकड़ अपेक्षित उपज (क्विंटल)",
    priceLabel: "अपेक्षित बिक्री मूल्य (₹/क्विंटल)",
    results: "आपका अनुमान",
    totalInvestment: "कुल निवेश",
    production: "अपेक्षित उत्पादन",
    quintal: "क्विंटल",
    revenue: "अनुमानित आय",
    profit: "अनुमानित लाभ",
    loss: "नुकसान",
    breakEvenTitle: "ब्रेक-ईवन भाव",
    breakEvenText: (p: string) => `सारे खर्च वसूल करने के लिए कम से कम ${p}/क्विंटल चाहिए`,
    breakEvenExplain: "ब्रेक-ईवन वह भाव है जिस पर न लाभ न हानि। इससे ऊपर बेचने पर लाभ होता है।",
    scenarios: "भाव या उपज बदले तो?",
    best: "सबसे अच्छा",
    expected: "अपेक्षित",
    worst: "सबसे खराब",
    investChartTitle: "श्रेणीवार निवेश",
    scenarioChartTitle: "परिदृश्य तुलना",
    revenueShort: "आय",
    profitShort: "लाभ",
    noInvestData: "यह चार्ट देखने के लिए ऊपर अपना खर्च भरें।",
    howTitle: "यह कैसे काम करता है",
    explainProfit: "लाभ = (कुल उत्पादन x बिक्री मूल्य) - कुल निवेश।",
    explainBreakEven: "ब्रेक-ईवन भाव बताता है कि सभी लागत पूरी करने के लिए न्यूनतम दर कितनी चाहिए।",
    explainScenario: "परिदृश्य बताते हैं कि भाव या उपज अपेक्षा से कम/ज़्यादा होने पर क्या होगा।",
    reset: "रीसेट करें",
    assumptions: "धारणाएँ: आपने जो उपज/भाव डाले हैं - वास्तविक परिणाम मौसम, कीट और बाज़ार से बदलते हैं।",
    farmFilled: (n: number) => `आपके खेतों से ${n} खर्च प्रकार भरे गए`,
    noFarmExpenses: "आपके खेतों में अभी कोई खर्च दर्ज नहीं है",
    loginNeeded: "अपने खेत का खर्च उपयोग करने के लिए लॉगिन करें",
    fetchFailed: "आपके खेत का खर्च लोड नहीं हो सका। कृपया फिर कोशिश करें।",
    areaMustBePositive: "कृपया 0 से बड़ा भूमि क्षेत्र भरें",
  },
} as const;

const ZERO_EXPENSES: Record<Category, string> = {
  seed: "0", fertilizer: "0", pesticide: "0", labour: "0",
  irrigation: "0", transport: "0", equipment: "0", other: "0",
};

/* -------------------------------- component -------------------------------- */

export default function CalculatorView() {
  const { lang, t } = useI18n();
  const s = TXT[lang];
  const user = useAppStore((st) => st.user);

  const [area, setArea] = useState("");
  const [unit, setUnit] = useState<"acre" | "hectare">("acre");
  const [cropName, setCropName] = useState("");
  const [expenses, setExpenses] = useState<Record<Category, string>>({ ...ZERO_EXPENSES });
  const [yieldPerAcre, setYieldPerAcre] = useState("");
  const [price, setPrice] = useState("");
  const [filling, setFilling] = useState(false);

  const calc = useMemo(() => {
    const areaNum = toNum(area);
    const acreBase = areaNum * (unit === "hectare" ? 2.471 : 1);
    const totalYield = toNum(yieldPerAcre) * acreBase;
    const totalInvestment = CATS.reduce((sum, c) => sum + toNum(expenses[c]), 0);
    const revenue = totalYield * toNum(price);
    const profit = revenue - totalInvestment;
    const breakEven = totalYield > 0 ? totalInvestment / totalYield : 0;
    /* scenarios: worst = 0.8x price & 0.9x yield; best = 1.15x price & 1.1x yield */
    const p = toNum(price);
    const y = toNum(yieldPerAcre);
    const scen = (priceMul: number, yieldMul: number) => {
      const rev = totalYield * yieldMul * p * priceMul;
      return { revenue: rev, profit: rev - totalInvestment };
    };
    return {
      acreBase,
      totalYield,
      totalInvestment,
      revenue,
      profit,
      breakEven,
      worst: scen(0.8, 0.9),
      best: scen(1.15, 1.1),
      hasInput: areaNum > 0 || totalInvestment > 0 || y > 0 || p > 0,
    };
  }, [area, unit, expenses, yieldPerAcre, price]);

  const investData = useMemo(
    () =>
      CATS.map((c) => ({ name: s[c], amount: toNum(expenses[c]) }))
        .filter((d) => d.amount > 0),
    [expenses, s]
  );

  const scenarioData = useMemo(
    () => [
      { name: s.worst, revenue: Math.round(calc.worst.revenue), profit: Math.round(calc.worst.profit) },
      { name: s.expected, revenue: Math.round(calc.revenue), profit: Math.round(calc.profit) },
      { name: s.best, revenue: Math.round(calc.best.revenue), profit: Math.round(calc.best.profit) },
    ],
    [calc, s]
  );

  function resetAll() {
    setArea("");
    setUnit("acre");
    setCropName("");
    setExpenses({ ...ZERO_EXPENSES });
    setYieldPerAcre("");
    setPrice("");
    toast.success(s.reset);
  }

  async function useFarmExpenses() {
    if (!user) {
      toast.error(s.loginNeeded);
      return;
    }
    setFilling(true);
    try {
      const res = await get<{ farms: FarmResp[] }>("/api/farms");
      const farms = res.farms ?? [];
      const sums = new Map<Category, number>();
      for (const f of farms) {
        for (const e of f.expenses ?? []) {
          const key = (CATS.includes(e.category as Category) ? e.category : "other") as Category;
          sums.set(key, (sums.get(key) ?? 0) + Number(e.amount ?? 0));
        }
      }
      const filled = CATS.filter((c) => (sums.get(c) ?? 0) > 0);
      if (filled.length === 0) {
        toast.info(s.noFarmExpenses);
        return;
      }
      const next = { ...expenses };
      for (const c of filled) next[c] = String(Math.round(sums.get(c) ?? 0));
      setExpenses(next);
      const first = farms[0];
      if (first && typeof first.landArea === "number" && first.landArea > 0) {
        setArea(String(first.landArea));
        if (first.areaUnit === "hectare" || first.areaUnit === "acre") setUnit(first.areaUnit);
      }
      toast.success(s.farmFilled(filled.length));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) toast.error(s.loginNeeded);
      else toast.error(s.fetchFailed);
    } finally {
      setFilling(false);
    }
  }

  return (
    <section aria-labelledby="calc-heading" className="flex flex-col gap-4">
      <h1 id="calc-heading" className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
        <Calculator className="h-6 w-6 text-primary" aria-hidden />
        {s.heading}
      </h1>

      {/* ------------------------------- inputs ------------------------------- */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">{t("featCalculator")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-4 pt-0">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="calc-area" className="text-sm">{s.landArea}</Label>
              <Input
                id="calc-area"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="0"
                className="h-11 text-base"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="calc-unit" className="text-sm">{s.unit}</Label>
              <Select value={unit} onValueChange={(v) => setUnit(v === "hectare" ? "hectare" : "acre")}>
                <SelectTrigger id="calc-unit" className="h-11 w-full text-base" aria-label={s.unit}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="acre">{s.acre}</SelectItem>
                  <SelectItem value="hectare">{s.hectare}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="calc-crop" className="text-sm">{s.cropName}</Label>
              <Input
                id="calc-crop"
                type="text"
                list="km-common-crops"
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder={s.cropPh}
                className="h-11 text-base"
              />
              <datalist id="km-common-crops">
                {COMMON_CROPS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{s.unitNote}</p>

          {/* expenses */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold">{s.expenses}</span>
              {user ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11 gap-2"
                  onClick={useFarmExpenses}
                  disabled={filling}
                >
                  <ClipboardList className="h-4 w-4" aria-hidden />
                  {s.useFarmExpenses}
                </Button>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {CATS.map((c) => (
                <div key={c} className="flex flex-col gap-1.5">
                  <Label htmlFor={`calc-exp-${c}`} className="text-sm">{s[c]}</Label>
                  <Input
                    id={`calc-exp-${c}`}
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    value={expenses[c]}
                    onChange={(e) => setExpenses((prev) => ({ ...prev, [c]: e.target.value }))}
                    className="h-11 text-base"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* yield + price */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="calc-yield" className="text-sm">{s.yieldLabel}</Label>
              <Input
                id="calc-yield"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.1"
                value={yieldPerAcre}
                onChange={(e) => setYieldPerAcre(e.target.value)}
                placeholder="0"
                className="h-11 text-base"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="calc-price" className="text-sm">{s.priceLabel}</Label>
              <Input
                id="calc-price"
                type="number"
                inputMode="decimal"
                min="0"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0"
                className="h-11 text-base"
              />
            </div>
          </div>

          <Button type="button" variant="ghost" className="min-h-11 gap-2 self-start text-sm" onClick={resetAll}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            {s.reset}
          </Button>
        </CardContent>
      </Card>

      {/* ------------------------------- results ------------------------------ */}
      {calc.hasInput ? (
        <>
          <h2 className="text-base font-semibold text-muted-foreground">{s.results}</h2>

          {/* summary grid */}
          <div className="grid grid-cols-2 gap-3">
            <SummaryCard icon={Wallet} label={s.totalInvestment} value={inr(calc.totalInvestment)} />
            <SummaryCard
              icon={Package}
              label={s.production}
              value={`${num(calc.totalYield)} ${s.quintal}`}
            />
            <SummaryCard icon={Banknote} label={s.revenue} value={inr(calc.revenue)} />
            <SummaryCard
              icon={IndianRupee}
              label={calc.profit >= 0 ? s.profit : s.loss}
              value={inr(calc.profit)}
              tone={calc.profit >= 0 ? "positive" : "negative"}
            />
          </div>

          {/* break-even */}
          <Card>
            <CardContent className="flex items-start gap-3 p-4">
              <Scale className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="font-bold">{s.breakEvenTitle}</p>
                <p className="mt-1 text-base">
                  {s.breakEvenText(`${inr(calc.breakEven)}`)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{s.breakEvenExplain}</p>
              </div>
            </CardContent>
          </Card>

          {/* scenarios */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{s.scenarios}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 p-4 pt-0 sm:grid-cols-3">
              <ScenarioCard
                title={s.worst}
                revenue={calc.worst.revenue}
                profit={calc.worst.profit}
                tone="negative"
                s={s}
              />
              <ScenarioCard
                title={s.expected}
                revenue={calc.revenue}
                profit={calc.profit}
                tone="neutral"
                s={s}
              />
              <ScenarioCard
                title={s.best}
                revenue={calc.best.revenue}
                profit={calc.best.profit}
                tone="positive"
                s={s}
              />
            </CardContent>
          </Card>

          {/* charts */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">{s.investChartTitle}</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                {investData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={240}>
                    <RBarChart data={investData} margin={{ top: 8, right: 8, bottom: 4, left: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} tickMargin={6} interval={0} angle={-30} height={54} textAnchor="end" />
                      <YAxis tick={{ fontSize: 11 }} width={56} tickFormatter={(v: number) => inr(v, true)} />
                      <Tooltip formatter={(value) => inr(Number(value))} />
                      <Bar dataKey="amount" fill="var(--chart-2)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    </RBarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="flex h-[240px] items-center justify-center text-center text-sm text-muted-foreground">
                    {s.noInvestData}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">{s.scenarioChartTitle}</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <ResponsiveContainer width="100%" height={240}>
                  <RBarChart data={scenarioData} margin={{ top: 8, right: 8, bottom: 4, left: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} tickMargin={6} />
                    <YAxis tick={{ fontSize: 11 }} width={56} tickFormatter={(v: number) => inr(v, true)} />
                    <Tooltip formatter={(value) => inr(Number(value))} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="revenue" name={s.revenueShort} fill="var(--chart-1)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="profit" name={s.profitShort} fill="var(--chart-3)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </RBarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}

      {/* explanations */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ListChecks className="h-5 w-5 text-primary" aria-hidden />
            {s.howTitle}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li>{s.explainProfit}</li>
            <li>{s.explainBreakEven}</li>
            <li>{s.explainScenario}</li>
          </ul>
        </CardContent>
      </Card>

      {/* disclaimer */}
      <Alert>
        <Sprout className="h-4 w-4" aria-hidden />
        <AlertTitle>{t("featCalculator")}</AlertTitle>
        <AlertDescription>
          {t("disclaimerAI")} {s.assumptions}
        </AlertDescription>
      </Alert>
    </section>
  );
}

/* --------------------------------- helpers -------------------------------- */

function SummaryCard({
  icon: Icon, label, value, tone = "default",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  tone?: "default" | "positive" | "negative";
}) {
  return (
    <Card className="p-0">
      <CardContent className="flex flex-col gap-1 p-4">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Icon className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate">{label}</span>
        </div>
        <p
          className={cn(
            "text-lg font-bold sm:text-xl",
            tone === "positive" && "text-primary",
            tone === "negative" && "text-destructive"
          )}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

function ScenarioCard({
  title, revenue, profit, tone, s,
}: {
  title: string;
  revenue: number;
  profit: number;
  tone: "positive" | "neutral" | "negative";
  s: (typeof TXT)["en" | "kn" | "hi"];
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-lg border p-3",
        tone === "positive" && "border-secondary/50 bg-secondary/15",
        tone === "neutral" && "border-border bg-muted/30",
        tone === "negative" && "border-destructive/40 bg-destructive/10"
      )}
    >
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-sm text-muted-foreground">
        {s.revenueShort}: <span className="font-bold text-foreground">{inr(revenue)}</span>
      </p>
      <p className="text-sm text-muted-foreground">
        {s.profitShort}:{" "}
        <span className={cn("font-bold", profit >= 0 ? "text-primary" : "text-destructive")}>
          {inr(profit)}
        </span>
      </p>
    </div>
  );
}
