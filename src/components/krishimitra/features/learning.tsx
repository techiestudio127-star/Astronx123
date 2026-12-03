"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { post } from "@/lib/api-client";
import { useI18n, type Lang } from "@/lib/i18n";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  ChevronDown,
  Clock,
  Volume2,
  Square,
  Loader2,
  GraduationCap,
  WifiOff,
} from "lucide-react";

type Trilingual = Record<Lang, string>;

type TutorialCategory = "soil" | "water" | "pest" | "market" | "care";

interface Tutorial {
  id: string;
  category: TutorialCategory;
  title: Trilingual;
  steps: Trilingual[];
  minutes: number;
}

const TXT = {
  en: {
    subtitle: "Short lessons for better farming - read or listen",
    all: "All",
    soil: "Soil",
    water: "Water",
    pest: "Pest",
    care: "Care",
    market: "Market",
    minutes: "min",
    showSteps: "Show steps",
    hideSteps: "Hide steps",
    listen: "Listen",
    stop: "Stop",
    audioError: "Audio failed. Please try again.",
    savedOffline: "Saved offline",
    offlineNote: "Text works offline. Audio needs internet.",
    noTutorials: "No lessons in this category.",
  },
  kn: {
    subtitle: "ಉತ್ತಮ ಬೇಸಾಯಕ್ಕೆ ಸಣ್ಣ ಪಾಠಗಳು - ಓದಿ ಅಥವಾ ಆಲಿಸಿ",
    all: "ಎಲ್ಲಾ",
    soil: "ಮಣ್ಣು",
    water: "ನೀರು",
    pest: "ಕೀಟ",
    care: "ಆರೈಕೆ",
    market: "ಮಾರುಕಟ್ಟೆ",
    minutes: "ನಿಮಿಷ",
    showSteps: "ಹಂತಗಳನ್ನು ತೋರಿಸಿ",
    hideSteps: "ಹಂತಗಳನ್ನು ಮುಚ್ಚಿ",
    listen: "ಆಲಿಸಿ",
    stop: "ನಿಲ್ಲಿಸಿ",
    audioError: "ಧ್ವನಿ ವಿಫಲವಾಯಿತು. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    savedOffline: "ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ",
    offlineNote: "ಪಠ್ಯ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ. ಧ್ವನಿಗೆ ಇಂಟರ್ನೆಟ್ ಬೇಕು.",
    noTutorials: "ಈ ವಿಭಾಗದಲ್ಲಿ ಪಾಠಗಳಿಲ್ಲ.",
  },
  hi: {
    subtitle: "बेहतर खेती के लिए छोटे पाठ - पढ़ें या सुनें",
    all: "सभी",
    soil: "मिट्टी",
    water: "पानी",
    pest: "कीट",
    care: "देखभाल",
    market: "बाज़ार",
    minutes: "मिनट",
    showSteps: "चरण देखें",
    hideSteps: "चरण छिपाएं",
    listen: "सुनें",
    stop: "रोकें",
    audioError: "ऑडियो विफल। फिर कोशिश करें.",
    savedOffline: "ऑफ़लाइन सेव",
    offlineNote: "टेक्स्ट ऑफ़लाइन चलता है। ऑडियो के लिए इंटरनेट चाहिए.",
    noTutorials: "इस श्रेणी में कोई पाठ नहीं.",
  },
} as const;

const CATEGORY_LABEL: Record<TutorialCategory, Trilingual> = {
  soil: { en: "Soil", kn: "ಮಣ್ಣು", hi: "मिट्टी" },
  water: { en: "Water", kn: "ನೀರು", hi: "पानी" },
  pest: { en: "Pest", kn: "ಕೀಟ", hi: "कीट" },
  market: { en: "Market", kn: "ಮಾರುಕಟ್ಟೆ", hi: "बाज़ार" },
  care: { en: "Care", kn: "ಆರೈಕೆ", hi: "देखभाल" },
};

const CATEGORY_STYLE: Record<TutorialCategory, string> = {
  soil: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 border-amber-300",
  water: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200 border-sky-300",
  pest: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200 border-red-300",
  market: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200 border-green-300",
  care: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200 border-emerald-300",
};

const TUTORIALS: Tutorial[] = [
  {
    id: "soil-sample",
    category: "soil",
    minutes: 6,
    title: { en: "How to take a good soil sample", kn: "ಒಳ್ಳೆಯ ಮಣ್ಣಿನ ಮಾದರಿ ಹೇಗೆ ತೆಗೆಯುವುದು", hi: "अच्छा मिट्टी नमूना कैसे लें" },
    steps: [
      { en: "Choose 8-10 spots spread across your field", kn: "ಹೊಲದ ಎಲ್ಲೆಡೆ ಹರಡಿರುವ 8-10 ಜಾಗಗಳನ್ನು ಆರಿಸಿ", hi: "खेत में फैले 8-10 जगह चुनें" },
      { en: "Dig a V shape 15 cm deep at each spot", kn: "ಪ್ರತಿ ಜಾಗದಲ್ಲಿ 15 ಸೆಂ.ಮೀ ಆಳದ V ಆಕಾರದಲ್ಲಿ ಅಗೆಯಿರಿ", hi: "हर जगह 15 सेमी गहरा V आकार खोदें" },
      { en: "Mix all the samples well on a clean cloth", kn: "ಎಲ್ಲಾ ಮಾದರಿಗಳನ್ನು ಶುಭ್ರ ಬಟ್ಟೆಯ ಮೇಲೆ ಚೆನ್ನಾಗಿ ಬೆರೆಸಿ", hi: "सभी नमूनों को साफ कपड़े पर अच्छे से मिलाएं" },
      { en: "Take about one cup of the mixed soil", kn: "ಬೆರೆಸಿದ ಮಣ್ಣಿನ ಒಂದು ಲೋಟ ತೆಗೆದುಕೊಳ್ಳಿ", hi: "मिश्रित मिट्टी का लगभग एक कप लें" },
      { en: "Dry it in shade - do not dry in the sun", kn: "ನೆರಳಿನಲ್ಲಿ ಒಣಗಿಸಿ - ಬಿಸಿಲಿನಲ್ಲಿ ಒಣಗಿಸಬೇಡಿ", hi: "छाया में सुखाएं - धूप में नहीं" },
      { en: "Take it to your RSK or Krishi Kendra", kn: "ಅದನ್ನು ಹತ್ತಿರದ ಆರ್‌ಎಸ್‌ಕೆ ಅಥವಾ ಕೃಷಿ ಕೇಂದ್ರಕ್ಕೆ ಕೊಂಡೊಯ್ಯಿರಿ", hi: "इसे नज़दीकी RSK या कृषि केंद्र में ले जाएं" },
    ],
  },
  {
    id: "water-rules",
    category: "water",
    minutes: 4,
    title: { en: "Watering - simple rules", kn: "ನೀರುಣಿಸುವಿಕೆ - ಸರಳ ನಿಯಮಗಳು", hi: "सिंचाई - सरल नियम" },
    steps: [
      { en: "Water early in the morning or in the evening", kn: "ಬೆಳಗ್ಗೆ ಅಥವಾ ಸಂಜೆ ನೀರು ಹಾಯಿಸಿ", hi: "सुबह या शाम को पानी दें" },
      { en: "Check soil with your finger 5 cm deep before watering", kn: "ನೀರು ಹಾಯಿಸುವ ಮೊದಲು ಬೆರಳಿನಿಂದ 5 ಸೆಂ.ಮೀ ಆಳ ಮಣ್ಣನ್ನು ಪರಿಶೀಲಿಸಿ", hi: "पानी देने से पहले उंगली से 5 सेमी गहरी मिट्टी जांचें" },
      { en: "Give more water at flowering and fruiting time", kn: "ಹೂ ಮತ್ತು ಹಣ್ಣಿನ ಸಮಯದಲ್ಲಿ ಹೆಚ್ಚು ನೀರು ಕೊಡಿ", hi: "फूल और फल के समय ज़्यादा पानी दें" },
      { en: "Stop watering 1 week before harvest", kn: "ಕೊಯ್ಲಿಗೆ 1 ವಾರ ಮೊದಲು ನೀರು ನಿಲ್ಲಿಸಿ", hi: "कटाई से 1 हफ्ता पहले पानी बंद करें" },
      { en: "Never let water stand in the field", kn: "ಹೊಲದಲ್ಲಿ ನೀರು ನಿಂತು ಬಿಡಬೇಡಿ", hi: "खेत में पानी भरा रहने न दें" },
    ],
  },
  {
    id: "tomato-problems",
    category: "pest",
    minutes: 5,
    title: { en: "Tomato problems - quick check", kn: "ಟೊಮ್ಯಾಟೊ ಸಮಸ್ಯೆಗಳು - ತ್ವರಿತ ಪರಿಶೀಲನೆ", hi: "टमाटर की समस्याएं - त्वरित जांच" },
    steps: [
      { en: "Yellow lower leaves = nutrient shortage", kn: "ಕೆಳಗಿನ ಎಲೆಗಳು ಹಳದಿ = ಪೋಷಕಾಂಶ ಕೊರತೆ", hi: "निचली पीली पत्तियां = पोषक तत्व की कमी" },
      { en: "Curling leaves = check whitefly under the leaf (leaf curl virus)", kn: "ಎಲೆ ಸುರುಟುಗೊಳ್ಳುವುದು = ಎಲೆಯ ಕೆಳಭಾಗದಲ್ಲಿ ಬಿಳಿ ನೊಣ ಪರಿಶೀಲಿಸಿ (ಎಲೆ ಸುರುಳಿ ವೈರಸ್)", hi: "पत्तियां मुड़ना = पत्ती के नीचे चिटकी जांचें (लीफ कर्ल वायरस)" },
      { en: "Dark spots on leaves = blight - remove affected leaves", kn: "ಎಲೆಗಳ ಮೇಲೆ ಕಪ್ಪು ಚುಕ್ಕೆ = ಬ್ಲೈಟ್ - ರೋಗದ ಎಲೆಗಳನ್ನು ತೆಗೆದು ಹಾಕಿ", hi: "पत्तियों पर काले धब्बे = झुलसा - रोगग्रस्त पत्तियां हटाएं" },
      { en: "Wilting during the day = root problem", kn: "ಹಗಲಿನಲ್ಲಿ ಬಾಡುವುದು = ಬೇರಿನ ಸಮಸ್ಯೆ", hi: "दिन में मुरझाना = जड़ की समस्या" },
      { en: "Send a photo in Disease Detection for a check", kn: "ಪರಿಶೀಲನೆಗಾಗಿ ರೋಗ ಪತ್ತೆಯಲ್ಲಿ ಫೋಟೋ ಕಳುಹಿಸಿ", hi: "जांच के लिए रोग पहचान में फोटो भेजें" },
    ],
  },
  {
    id: "pesticide-safety",
    category: "pest",
    minutes: 6,
    title: { en: "Safe pesticide use - 10 rules", kn: "ಕೀಟನಾಶಕ ಸುರಕ್ಷಿತ ಬಳಕೆ - 10 ನಿಯಮಗಳು", hi: "कीटनाशक सुरक्षित इस्तेमाल - 10 नियम" },
    steps: [
      { en: "Always read the label before use", kn: "ಬಳಸುವ ಮೊದಲು ಯಾವಾಗಲೂ ಲೇಬಲ್ ಓದಿ", hi: "इस्तेमाल से पहले हमेशा लेबल पढ़ें" },
      { en: "Wear mask and gloves", kn: "ಮುಖವಾಡ ಮತ್ತು ಕೈಗವಸು ಧರಿಸಿ", hi: "मास्क और दस्ताने पहनें" },
      { en: "Use the correct product for the pest", kn: "ಕೀಟಕ್ಕೆ ಸರಿಯಾದ ಔಷಧ ಬಳಸಿ", hi: "कीट के लिए सही दवा इस्तेमाल करें" },
      { en: "Do not spray in strong wind or before rain", kn: "ಬಲವಾದ ಗಾಳಿಯಲ್ಲಿ ಅಥವಾ ಮಳೆಗೆ ಮೊದಲು ಸಿಂಪರಣೆ ಮಾಡಬೇಡಿ", hi: "तेज़ हवा या बारिश से पहले छिड़काव न करें" },
      { en: "Spray in the evening", kn: "ಸಂಜೆ ಸಮಯದಲ್ಲಿ ಸಿಂಪರಣೆ ಮಾಡಿ", hi: "शाम को छिड़काव करें" },
      { en: "Keep children and cattle away", kn: "ಮಕ್ಕಳು ಮತ್ತು ದನಕರುಗಳನ್ನು ದೂರವಿರಿಸಿ", hi: "बच्चों और पशुओं को दूर रखें" },
      { en: "Wash yourself and your clothes after spraying", kn: "ಸಿಂಪರಣೆಯ ನಂತರ ದೇಹ ಮತ್ತು ಬಟ್ಟೆ ತೊಳೆಯಿರಿ", hi: "छिड़काव के बाद खुद और कपड़े धोएं" },
      { en: "Never reuse pesticide bottles", kn: "ಕೀಟನಾಶಕ ಬಾಟಲಿಗಳನ್ನು ಮತ್ತೆ ಬಳಸಬೇಡಿ", hi: "कीटनाशक बोतल दोबारा इस्तेमाल न करें" },
      { en: "Store chemicals locked, away from home", kn: "ರಾಸಾಯನಿಕಗಳನ್ನು ಬೀಗ ಹಾಕಿ ಮನೆಯಿಂದ ದೂರ ಇಡಿ", hi: "रसायन ताले में, घर से दूर रखें" },
      { en: "Note the waiting days before harvest", kn: "ಕೊಯ್ಲಿಗೆ ಮೊದಲು ಕಾಯಬೇಕಾದ ದಿನಗಳನ್ನು ಬರೆದಿಡಿ", hi: "कटाई से पहले प्रतीक्षा दिन नोट करें" },
    ],
  },
  {
    id: "compost",
    category: "soil",
    minutes: 5,
    title: { en: "Compost from farm waste", kn: "ಹೊಲದ ತ್ಯಾಜ್ಯದಿಂದ ಕಾಂಪೋಸ್ಟ್", hi: "खेत के कचरे से कम्पोस्ट" },
    steps: [
      { en: "Collect crop waste and cow dung", kn: "ಬೆಳೆ ತ್ಯಾಜ್ಯ ಮತ್ತು ಸಗಣಿ ಸಂಗ್ರಹಿಸಿ", hi: "फसल अवशेष और गोबर इकट्ठा करें" },
      { en: "Layer waste and dung in 1:3 ratio", kn: "1:3 ಅನುಪಾತದಲ್ಲಿ ಪದರ ಹಾಕಿ", hi: "1:3 अनुपात में परतें बनाएं" },
      { en: "Keep the heap moist", kn: "ರಾಶಿಯನ್ನು ತೇವವಾಗಿ ಇಡಿ", hi: "ढेर को नम रखें" },
      { en: "Turn the heap every 15 days", kn: "ಪ್ರತಿ 15 ದಿನಕ್ಕೆ ರಾಶಿಯನ್ನು ತಿರುಗಿಸಿ", hi: "हर 15 दिन में ढेर पलटें" },
      { en: "Compost is ready in 45-60 days", kn: "45-60 ದಿನಗಳಲ್ಲಿ ಕಾಂಪೋಸ್ಟ್ ಸಿದ್ಧ", hi: "45-60 दिन में कम्पोस्ट तैयार" },
      { en: "Good compost is dark, crumbly and without smell", kn: "ಒಳ್ಳೆಯ ಕಾಂಪೋಸ್ಟ್ ಕಪ್ಪು, ತುರುಕು ಮತ್ತು ವಾಸನೆ ಇಲ್ಲದೆ ಇರಬೇಕು", hi: "अच्छा कम्पोस्ट गहरा, भुरभुरा और बिना दुर्गंध हो" },
    ],
  },
  {
    id: "harvest-checklist",
    category: "care",
    minutes: 4,
    title: { en: "Before harvest checklist", kn: "ಕೊಯ್ಲಿನ ಮೊದಲು ಪಟ್ಟಿ", hi: "कटाई से पहले चेकलिस्ट" },
    steps: [
      { en: "Check the maturity sign of your crop", kn: "ಬೆಳೆಯ ಪಕ್ವತೆಯ ಲಕ್ಷಣ ಪರಿಶೀಲಿಸಿ", hi: "फसल की परिपक्वता का संकेत देखें" },
      { en: "Weather forecast should be dry for 2 days", kn: "2 ದಿನ ಹವಾಮಾನ ಶುಷ್ಕವಾಗಿರಬೇಕು", hi: "मौसम 2 दिन सूखा रहना चाहिए" },
      { en: "Clean your tools", kn: "ಉಪಕರಣಗಳನ್ನು ಶುಭ್ರಪಡಿಸಿ", hi: "औज़ार साफ करें" },
      { en: "Harvest in the morning", kn: "ಬೆಳಗ್ಗೆ ಕೊಯ್ಲು ಮಾಡಿ", hi: "सुबह कटाई करें" },
      { en: "Sort in the shade", kn: "ನೆರಳಿನಲ್ಲಿ ಆಯ್ಕೆ ಮಾಡಿ", hi: "छाया में छंटाई करें" },
      { en: "Grade into A and B quality", kn: "A ಮತ್ತು B ಗುಣಮಟ್ಟಕ್ಕೆ ವಿಂಗಡಿಸಿ", hi: "A व B ग्रेड में बांटें" },
    ],
  },
  {
    id: "mandi-price",
    category: "market",
    minutes: 5,
    title: { en: "Better mandi price", kn: "ಉತ್ತಮ ಮಂಡಿ ಬೆಲೆ", hi: "बेहतर मंडी भाव" },
    steps: [
      { en: "Clean and grade your produce", kn: "ಬೆಳೆ ಶುಭ್ರಪಡಿಸಿ ಮತ್ತು ಗುಣಮಟ್ಟಕ್ಕೆ ವಿಂಗಡಿಸಿ", hi: "उपज साफ करें और ग्रेड करें" },
      { en: "Sort by size", kn: "ಗಾತ್ರದ ಪ್ರಕಾರ ವಿಂಗಡಿಸಿ", hi: "आकार के हिसाब से छांटें" },
      { en: "Harvest at the right time", kn: "ಸರಿಯಾದ ಸಮಯದಲ್ಲಿ ಕೊಯ್ಲು ಮಾಡಿ", hi: "सही समय पर कटाई करें" },
      { en: "Know today's price in the Market section", kn: "ಮಾರುಕಟ್ಟೆ ವಿಭಾಗದಲ್ಲಿ ಇಂದಿನ ಬೆಲೆ ತಿಳಿಯಿರಿ", hi: "बाज़ार विभाग में आज का भाव देखें" },
      { en: "Compare 2-3 mandis", kn: "2-3 ಮಂಡಿಗಳನ್ನು ಹೋಲಿಸಿ", hi: "2-3 मंडी की तुलना करें" },
      { en: "Weigh your produce yourself", kn: "ಬೆಳೆಯನ್ನು ನೀವೇ ತೂಗಿ ನೋಡಿ", hi: "उपज का वज़न खुद जांचें" },
      { en: "Keep transport cost in mind", kn: "ಸಾರಿಗೆ ಖರ್ಚನ್ನು ಗಣನೆಗೆ ತೆಗೆದುಕೊಳ್ಳಿ", hi: "ढुलाई खर्च का ध्यान रखें" },
      { en: "Sell when demand is high at festival times", kn: "ಹಬ್ಬದ ಸಮಯದಲ್ಲಿ ಬೇಡಿಕೆ ಇರುವಾಗ ಮಾರಾಟ ಮಾಡಿ", hi: "त्योहारों पर जब मांग अधिक हो तब बेचें" },
    ],
  },
  {
    id: "drip-basics",
    category: "water",
    minutes: 5,
    title: { en: "Drip irrigation basics", kn: "ಹನಿ ನೀರಾವರಿ ಮೂಲ ಮಾಹಿತಿ", hi: "ड्रिप सिंचाई की मूल जानकारी" },
    steps: [
      { en: "Drip saves 30-50% water", kn: "ಹನಿ ನೀರಾವರಿ 30-50% ನೀರು ಉಳಿಸುತ್ತದೆ", hi: "ड्रिप 30-50% पानी बचाती है" },
      { en: "System: main pipe + lateral + drippers", kn: "ವ್ಯವಸ್ಥೆ: ಮುಖ್ಯ ಕೊಳವೆ + ಲ್ಯಾಟರಲ್ + ಹನಿಗಳು", hi: "सिस्टम: मेन पाइप + लेटरल + ड्रिपर" },
      { en: "A filter is a must", kn: "ಫಿಲ್ಟರ್ ಅಗತ್ಯ", hi: "फिल्टर ज़रूरी है" },
      { en: "Flush the lines weekly", kn: "ಪ್ರತಿ ವಾರ ಕೊಳವೆಗಳನ್ನು ತೊಳೆಯಿರಿ", hi: "हर हफ्ते लाइन फ्लश करें" },
      { en: "Check drippers often", kn: "ಹನಿಗಳನ್ನು ಆಗಾಗ ಪರಿಶೀಲಿಸಿ", hi: "ड्रिपर बार-बार जांचें" },
      { en: "Subsidy 55%/45% available (PMKSY - see Schemes)", kn: "ಸಬ್ಸಿಡಿ 55%/45% ಲಭ್ಯ (ಪಿಎಂಕೆಎಸ್‌ವೈ - ಯೋಜನೆಗಳ ವಿಭಾಗ ನೋಡಿ)", hi: "सब्सिडी 55%/45% उपलब्ध (पीएमकेएसवाई - योजनाएं देखें)" },
    ],
  },
];

type FilterCategory = "all" | TutorialCategory;

type TtsResponse = { audioBase64: string; mime: string } | { fallback: true };

const SPEECH_LANG: Record<Lang, string> = {
  en: "en-IN",
  kn: "kn-IN",
  hi: "hi-IN",
};

const VISITED_KEY = "km-learning-visited";

export default function LearningView() {
  const { lang, t } = useI18n();
  const s = TXT[lang];

  const [filter, setFilter] = useState<FilterCategory>("all");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [visited, setVisited] = useState<string[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  /* load visited ids from localStorage */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(VISITED_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setVisited(parsed.filter((v) => typeof v === "string"));
      }
    } catch {
      /* ignore */
    }
  }, []);

  const markVisited = useCallback((id: string) => {
    setVisited((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        window.localStorage.setItem(VISITED_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    utterRef.current = null;
    setPlayingId(null);
  }, []);

  /* cleanup on unmount */
  useEffect(() => stopAudio, [stopAudio]);

  const speakWithBrowser = useCallback(
    (tutorial: Tutorial) => {
      const synth = window.speechSynthesis;
      if (!synth) {
        toast.error(TXT[lang].audioError);
        return;
      }
      const text = `${tutorial.title[lang]}. ${tutorial.steps
        .map((st) => st[lang])
        .join(". ")}`;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = SPEECH_LANG[lang];
      utter.rate = 0.95;
      const voice = synth
        .getVoices()
        .find((v) => v.lang.toLowerCase().startsWith(SPEECH_LANG[lang].slice(0, 2)));
      if (voice) utter.voice = voice;
      utter.onend = () => setPlayingId(null);
      utter.onerror = () => setPlayingId(null);
      utterRef.current = utter;
      setPlayingId(tutorial.id);
      synth.speak(utter);
    },
    [lang]
  );

  const toggleAudio = async (tutorial: Tutorial) => {
    /* stop current if the same card's audio is playing */
    if (playingId === tutorial.id) {
      stopAudio();
      return;
    }
    /* stop any previous audio before starting a new one */
    stopAudio();
    setLoadingId(tutorial.id);
    try {
      const text = `${tutorial.title[lang]}. ${tutorial.steps
        .map((st) => st[lang])
        .join(". ")}`.slice(0, 2000);
      const res = await post<TtsResponse>("/api/ai/tts", { text, language: lang });
      if ("fallback" in res) {
        speakWithBrowser(tutorial);
      } else {
        const audio = new Audio(`data:${res.mime};base64,${res.audioBase64}`);
        audio.onended = () => setPlayingId(null);
        audio.onerror = () => {
          setPlayingId(null);
          toast.error(TXT[lang].audioError);
        };
        audioRef.current = audio;
        setPlayingId(tutorial.id);
        try {
          await audio.play();
        } catch {
          audioRef.current = null;
          setPlayingId(null);
          toast.error(TXT[lang].audioError);
        }
      }
    } catch {
      toast.error(TXT[lang].audioError);
    } finally {
      setLoadingId(null);
    }
  };

  const toggleOpen = (id: string) => {
    setOpen((prev) => ({ ...prev, [id]: !prev[id] }));
    markVisited(id);
  };

  const filtered = TUTORIALS.filter((tut) => filter === "all" || tut.category === filter);
  const filters: FilterCategory[] = ["all", "soil", "water", "pest", "care", "market"];

  const filterLabel = (fc: FilterCategory): string => {
    if (fc === "all") return s.all;
    return CATEGORY_LABEL[fc][lang];
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <GraduationCap className="size-6 text-primary" />
          {t("featLearning")}
        </h1>
        <p className="text-sm text-muted-foreground">{s.subtitle}</p>
      </div>

      {/* Category filter chips */}
      <div className="flex flex-wrap gap-2">
        {filters.map((fc) => (
          <button
            key={fc}
            type="button"
            onClick={() => setFilter(fc)}
            className={`min-h-10 rounded-full border px-4 text-sm font-medium transition-colors ${
              filter === fc
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-foreground border-border hover:bg-accent"
            }`}
          >
            {filterLabel(fc)}
          </button>
        ))}
      </div>

      {/* Tutorials */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            {s.noTutorials}
          </CardContent>
        </Card>
      ) : (
        filtered.map((tut) => {
          const isOpen = !!open[tut.id];
          const isPlaying = playingId === tut.id;
          return (
            <Card key={tut.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className={`border ${CATEGORY_STYLE[tut.category]}`}>
                    {CATEGORY_LABEL[tut.category][lang]}
                  </Badge>
                  <Badge variant="secondary" className="gap-1">
                    <Clock className="size-3" />
                    {tut.minutes} {s.minutes}
                  </Badge>
                  {visited.includes(tut.id) && (
                    <Badge variant="outline" className="gap-1 border-primary text-primary">
                      {s.savedOffline}
                    </Badge>
                  )}
                </div>
                <h2 className="text-base font-bold leading-snug mt-1">{tut.title[lang]}</h2>
              </CardHeader>
              <CardContent className="pt-0 flex flex-col gap-3">
                <div className="flex flex-wrap gap-2">
                  <Collapsible open={isOpen} onOpenChange={(o) => o && markVisited(tut.id)}>
                    <CollapsibleTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-h-10 gap-1.5"
                        onClick={() => toggleOpen(tut.id)}
                      >
                        <ChevronDown
                          className={`size-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                        {isOpen ? s.hideSteps : s.showSteps}
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <ol className="mt-3 space-y-2">
                        {tut.steps.map((step, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm">
                            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-bold text-secondary-foreground">
                              {i + 1}
                            </span>
                            <span>{step[lang]}</span>
                          </li>
                        ))}
                      </ol>
                    </CollapsibleContent>
                  </Collapsible>

                  <Button
                    variant={isPlaying ? "destructive" : "secondary"}
                    size="sm"
                    className="min-h-10 gap-1.5"
                    onClick={() => void toggleAudio(tut)}
                    disabled={loadingId === tut.id}
                  >
                    {loadingId === tut.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : isPlaying ? (
                      <Square className="size-4" />
                    ) : (
                      <Volume2 className="size-4" />
                    )}
                    {loadingId === tut.id ? t("loading") : isPlaying ? s.stop : s.listen}
                  </Button>
                </div>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <WifiOff className="size-3" />
                  {s.offlineNote}
                </p>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
