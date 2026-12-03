"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { get, post } from "@/lib/api-client";
import { useI18n } from "@/lib/i18n";
import { useAppStore } from "@/lib/stores";
import { Toaster } from "@/components/ui/sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Shovel,
  Sprout,
  Droplets,
  FlaskConical,
  Bug,
  HandHeart,
  Wheat,
  BellPlus,
  Printer,
  CalendarDays,
  Activity,
  Clock,
  LogIn,
} from "lucide-react";

type Trilingual = Record<"en" | "kn" | "hi", string>;

type StageCategory =
  | "landprep"
  | "sowing"
  | "irrigation"
  | "fertilizer"
  | "pest"
  | "care"
  | "harvest";

type TaskCategory = "sowing" | "irrigation" | "fertilizer" | "pest" | "harvest" | "general";

interface Stage {
  title: Trilingual;
  fromDay: number;
  toDay: number;
  category: StageCategory;
}

interface CropTemplate {
  crop: string;
  durationDays: number;
  stages: Stage[];
}

interface FarmSummary {
  id: string;
  name: string;
  village?: string | null;
  crops?: { id: string; cropName: string; status: string; sowingDate?: string | null }[];
}

const TASK_CATEGORY: Record<StageCategory, TaskCategory> = {
  landprep: "general",
  sowing: "sowing",
  irrigation: "irrigation",
  fertilizer: "fertilizer",
  pest: "pest",
  care: "general",
  harvest: "harvest",
};

const CATEGORY_META: Record<
  StageCategory,
  { icon: React.ElementType; circle: string; en: string; kn: string; hi: string }
> = {
  landprep: {
    icon: Shovel,
    circle: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    en: "Land prep",
    kn: "ಭೂಮಿ ತಯಾರಿ",
    hi: "खेत तैयारी",
  },
  sowing: {
    icon: Sprout,
    circle: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
    en: "Sowing",
    kn: "ಬಿತ್ತನೆ",
    hi: "बुवाई",
  },
  irrigation: {
    icon: Droplets,
    circle: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
    en: "Irrigation",
    kn: "ನೀರಾವರಿ",
    hi: "सिंचाई",
  },
  fertilizer: {
    icon: FlaskConical,
    circle: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
    en: "Fertilizer",
    kn: "ಗೊಬ್ಬರ",
    hi: "खाद",
  },
  pest: {
    icon: Bug,
    circle: "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300",
    en: "Pest",
    kn: "ಕೀಟ",
    hi: "कीट",
  },
  care: {
    icon: HandHeart,
    circle: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    en: "Care",
    kn: "ಆರೈಕೆ",
    hi: "देखभाल",
  },
  harvest: {
    icon: Wheat,
    circle: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
    en: "Harvest",
    kn: "ಕೊಯ್ಲು",
    hi: "कटाई",
  },
};

/* ---------- shared trilingual stage titles ---------- */
const T = {
  landPrep: { en: "Land preparation", kn: "ಭೂಮಿ ಸಿದ್ಧಪಡಿಸುವಿಕೆ", hi: "खेत की तैयारी" },
  nurserySowing: { en: "Nursery sowing", kn: "ನರ್ಸರಿ ಬಿತ್ತನೆ", hi: "नर्सरी बुवाई" },
  sowing: { en: "Sowing", kn: "ಬಿತ್ತನೆ", hi: "बुवाई" },
  planting: { en: "Planting", kn: "ನೆಡುವಿಕೆ", hi: "रोपण" },
  transplanting: { en: "Transplanting", kn: "ಕಸಿ ಮಾಡುವಿಕೆ", hi: "रोपाई" },
  puddling: { en: "Puddling (land prep)", kn: "ಮಣ್ಣು ನೆರವೇರಿಸುವಿಕೆ", hi: "अपलीकरण (खेत तैयारी)" },
  irrigationWeekly: { en: "Irrigation - weekly", kn: "ನೀರಾವರಿ - ವಾರಕ್ಕೊಮ್ಮೆ", hi: "सिंचाई - साप्ताहिक" },
  irrigationMaintain: { en: "Maintain standing water", kn: "ಹೊಲದಲ್ಲಿ ನೀರು ತುಂಬಿಡಿ", hi: "खेत में पानी बनाए रखें" },
  irrigation10: { en: "Irrigation - every 10-12 days", kn: "ನೀರಾವರಿ - ಪ್ರತಿ 10-12 ದಿನ", hi: "सिंचाई - हर 10-12 दिन" },
  irrigation2wk: { en: "Irrigation - every 2 weeks", kn: "ನೀರಾವರಿ - ಪ್ರತಿ 2 ವಾರ", hi: "सिंचाई - हर 2 हफ्ते" },
  basalFert: { en: "Basal fertilizer dose", kn: "ಆಧಾರ ಗೊಬ್ಬರ ಪ್ರಮಾಣ", hi: "आधारभूत खाद" },
  topDressing1: { en: "First top dressing", kn: "ಮೊದಲ ಗೊಬ್ಬರ ಹಾಕುವಿಕೆ", hi: "पहली खाद डालना" },
  topDressing2: { en: "Second top dressing", kn: "ಎರಡನೇ ಗೊಬ್ಬರ ಹಾಕುವಿಕೆ", hi: "दूसरी खाद डालना" },
  topDressing3: { en: "Third top dressing", kn: "ಮೂರನೇ ಗೊಬ್ಬರ ಹಾಕುವಿಕೆ", hi: "तीसरी खाद डालना" },
  pest: { en: "Pest & disease monitoring", kn: "ಕೀಟ ಮತ್ತು ರೋಗ ಪರಿವೀಕ್ಷಣೆ", hi: "कीट व रोग निगरानी" },
  weeding: { en: "Weeding", kn: "ಕಳೆ ತೆಗೆಯುವಿಕೆ", hi: "निराई-गुड़ाई" },
  weedControl: { en: "Weed control", kn: "ಕಳೆ ನಿಯಂತ್ರಣ", hi: "खरपतवार नियंत्रण" },
  thinning: { en: "Thinning & gap filling", kn: "ಕಡಿತ ಮತ್ತು ಖಾಲಿ ಜಾಗ ತುಂಬುವಿಕೆ", hi: "विरलन व खाली स्थान भराई" },
  gapping: { en: "Gapping & weeding", kn: "ಖಾಲಿ ಜಾಗ ತುಂಬುವಿಕೆ ಮತ್ತು ಕಳೆ ತೆಗೆಯುವಿಕೆ", hi: "खाली स्थान भराई व निराई" },
  flowering: { en: "Flowering stage", kn: "ಹೂ ಬಿಡುವ ಹಂತ", hi: "फूल आने की अवस्था" },
  fruiting: { en: "Fruiting stage", kn: "ಹಣ್ಣು ಕಟ್ಟುವ ಹಂತ", hi: "फल लगने की अवस्था" },
  fruitingSupport: { en: "Fruiting support (staking)", kn: "ಹಣ್ಣಿಗೆ ಆಧಾರ (ಸ್ಟೇಕಿಂಗ್)", hi: "फल के लिए सहारा (स्टेकिंग)" },
  harvest: { en: "Harvest", kn: "ಕೊಯ್ಲು", hi: "कटाई" },
  firstPicking: { en: "First picking", kn: "ಮೊದಲ ಕೊಯ್ಲು", hi: "पहली तुड़ाई" },
  finalPicking: { en: "Final picking", kn: "ಕೊನೆಯ ಕೊಯ್ಲು", hi: "अंतिम तुड़ाई" },
  pickingRounds: { en: "Picking rounds", kn: "ಕೊಯ್ಲು ಸುತ್ತುಗಳು", hi: "तुड़ाई के चक्र" },
  earHead: { en: "Ear head emergence", kn: "ಕತ್ತಿ ಹೊಡೆಯುವ ಹಂತ", hi: "बाली निकलने की अवस्था" },
  panicle: { en: "Panicle initiation", kn: "ಸಂಪು ಪ್ರಾರಂಭ ಹಂತ", hi: "गुच्छा प्रारंभ" },
  tillering: { en: "Tillering stage", kn: "ಟಿಲರಿಂಗ್ ಹಂತ", hi: "टिलरिंग अवस्था" },
  crownRoot: { en: "Crown root irrigation", kn: "ಕಿರೀಟ ಬೇರಿನ ನೀರಾವರಿ", hi: "क्राउन रूट सिंचाई" },
  grainFilling: { en: "Grain filling", kn: "ಧಾನ್ಯ ತುಂಬುವ ಹಂತ", hi: "दाना भरने की अवस्था" },
  tasselling: { en: "Tasselling & silking", kn: "ಹೂಗೊಂಚಲು ಹಂತ", hi: "टैसेल व रेशम अवस्था" },
  pegging: { en: "Pegging stage", kn: "ಪೆಗ್ ಹೊರಡುವ ಹಂತ", hi: "पैग निकलने की अवस्था" },
  podDevelopment: { en: "Pod development", kn: "ಕಾಯಿ ಬೆಳೆಯುವ ಹಂತ", hi: "फली विकास" },
  gypsum: { en: "Gypsum application", kn: "ಜಿಪ್ಸಮ್ ಹಾಕುವಿಕೆ", hi: "जिप्सम डालना" },
  earthingUp: { en: "Earthing up", kn: "ಮಣ್ಣು ಸೇರಿಸುವಿಕೆ", hi: "मिट्टी चढ़ाना" },
  tuberFormation: { en: "Tuber formation", kn: "ಗೆಡ್ಡೆ ರೂಪುಗೊಳ್ಳುವ ಹಂತ", hi: "कंद बनने की अवस्था" },
  bulbDevelopment: { en: "Bulb development", kn: "ಈರುಳ್ಳಿ ಗಡ್ಡೆ ಬೆಳೆಯುವ ಹಂತ", hi: "प्याज की गांठ बनना" },
  budStage: { en: "Bud stage", kn: "ಮೊಗ್ಗು ಹಂತ", hi: "कली अवस्था" },
  squaring: { en: "Squaring & flowering", kn: "ಮೊಗ್ಗು ಮತ್ತು ಹೂವು ಹಂತ", hi: "कली व फूल अवस्था" },
  bollDevelopment: { en: "Boll development", kn: "ಹತ್ತಿ ಕಾಯಿ ಬೆಳೆಯುವ ಹಂತ", hi: "कपास की डोडी बनना" },
  desuckering: { en: "Desuckering", kn: "ಕಂದು ಚಿಗುರು ತೆಗೆಯುವಿಕೆ", hi: "अतिरिक्त सकर हटाना" },
  propping: { en: "Propping (support)", kn: "ಆಧಾರ ಕೊಡುವಿಕೆ", hi: "सहारा देना" },
  bunchCover: { en: "Bunch covering", kn: "ತೆರಪಿನ ಮುಸುಕು", hi: "गुच्छा ढकना" },
  manure: { en: "Organic manure application", kn: "ಸಾವಯವ ಗೊಬ್ಬರ ಹಾಕುವಿಕೆ", hi: "जैविक खाद डालना" },
  fertRound2: { en: "Fertilizer round 2", kn: "ಎರಡನೇ ಗೊಬ್ಬರ ಸುತ್ತು", hi: "दूसरा खाद चक्र" },
  fertRound3: { en: "Fertilizer round 3", kn: "ಮೂರನೇ ಗೊಬ್ಬರ ಸುತ್ತು", hi: "तीसरा खाद चक्र" },
  fertRound4: { en: "Fertilizer round 4", kn: "ನಾಲ್ಕನೇ ಗೊಬ್ಬರ ಸುತ್ತು", hi: "चौथा खाद चक्र" },
  pruning: { en: "Pruning & sanitation", kn: "ಕಾಯ್ಕ ಮತ್ತು ಶುಚಿಗೊಳಿಸುವಿಕೆ", hi: "छँटाई व सफाई" },
  preFlowering: { en: "Pre-flowering care", kn: "ಹೂ ಮೊದಲು ಆರೈಕೆ", hi: "फूल आने से पहले देखभाल" },
  fruitSet: { en: "Fruit set care", kn: "ಕಾಯಿ ಕಟ್ಟುವ ಆರೈಕೆ", hi: "फल बैठने की देखभाल" },
  fruitFly: { en: "Fruit fly monitoring", kn: "ಹಣ್ಣಿನ ನೊಣ ಪರಿವೀಕ್ಷಣೆ", hi: "फल मक्खी निगरानी" },
  shootTraining: { en: "Shoot training & tying", kn: "ಬಳ್ಳಿ ವ್ಯವಸ್ಥೆ ಮತ್ತು ಕಟ್ಟುವಿಕೆ", hi: "बेल प्रबंधन व बाँधना" },
  fruitThinning: { en: "Fruit set & thinning", kn: "ಕಾಯಿ ಕಟ್ಟುವಿಕೆ ಮತ್ತು ಕಡಿತ", hi: "फल बैठना व विरलन" },
  bunchBagging: { en: "Bunch care & bagging", kn: "ತೆರಪಿನ ಆರೈಕೆ ಮತ್ತು ಮುಸುಕು", hi: "गुच्छा देखभाल व थैली" },
  basinMulch: { en: "Basin cleaning & mulching", kn: "ಬೇಸಿನ್ ಶುಚಿ ಮತ್ತು ಒದ್ದೆ ಹಾಸು", hi: "बेसिन सफाई व मल्चिंग" },
  crownCleaning: { en: "Crown cleaning", kn: "ಕಿರೀಟ ಶುಚಿಗೊಳಿಸುವಿಕೆ", hi: "मुकुट सफाई" },
  beetleMonitoring: { en: "Rhinoceros beetle monitoring", kn: "ಕಂಬಣ ಕೀಟ ಪರಿವೀಕ್ಷಣೆ", hi: "राइनो बीटल निगरानी" },
  blossomBore: { en: "Blossom irrigation", kn: "ಬ್ಲಾಸಮ್ ನೀರಾವರಿ", hi: "ब्लॉसम सिंचाई" },
  blossomSet: { en: "Blossom & fruit set", kn: "ಹೂ ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ ಹಂತ", hi: "फूल व फल बैठना" },
  borerMonitoring: { en: "Borer monitoring", kn: "ಕೊರೆಯುವ ಹುಳು ಪರಿವೀಕ್ಷಣೆ", hi: "छेदक कीट निगरानी" },
  yellowLeaf: { en: "Yellow leaf disease monitoring", kn: "ಹಳದಿ ಎಲೆ ರೋಗ ಪರಿವೀಕ್ಷಣೆ", hi: "पीली पत्ती रोग निगरानी" },
  mulching: { en: "Mulching", kn: "ಒದ್ದೆ ಹಾಸು ಹಾಕುವಿಕೆ", hi: "मल्चिंग" },
  fymLime: { en: "FYM & lime application", kn: "ಸಗಣಿ ಮತ್ತು ಸುಣ್ಣ ಹಾಕುವಿಕೆ", hi: "गोबर खाद व चूना" },
  preMonsoonFert: { en: "Pre-monsoon fertilizer", kn: "ಮಳೆಗಾಲ ಪೂರ್ವ ಗೊಬ್ಬರ", hi: "मानसून पूर्व खाद" },
  pitDigging: { en: "Land prep & pit digging", kn: "ಭೂಮಿ ತಯಾರಿ ಮತ್ತು ಗುಂಡಿ ತೋಡುವಿಕೆ", hi: "खेत तैयारी व गड्ढा खुदाई" },
} as const;

type TitleKey = keyof typeof T;

const st = (title: TitleKey, fromDay: number, toDay: number, category: StageCategory): Stage => ({
  title: T[title],
  fromDay,
  toDay,
  category,
});

/* ---------- crop templates ---------- */
const CROP_TEMPLATES: CropTemplate[] = [
  {
    crop: "Tomato",
    durationDays: 110,
    stages: [
      st("landPrep", 0, 7, "landprep"),
      st("nurserySowing", 0, 10, "sowing"),
      st("transplanting", 25, 30, "sowing"),
      st("irrigationWeekly", 25, 100, "irrigation"),
      st("topDressing1", 30, 35, "fertilizer"),
      st("topDressing2", 45, 50, "fertilizer"),
      st("topDressing3", 60, 65, "fertilizer"),
      st("pest", 30, 100, "pest"),
      st("flowering", 45, 60, "care"),
      st("fruitingSupport", 60, 80, "care"),
      st("harvest", 80, 110, "harvest"),
    ],
  },
  {
    crop: "Paddy",
    durationDays: 120,
    stages: [
      st("nurserySowing", 0, 15, "sowing"),
      st("puddling", 15, 25, "landprep"),
      st("transplanting", 25, 30, "sowing"),
      st("topDressing1", 30, 40, "fertilizer"),
      st("weeding", 35, 45, "care"),
      st("topDressing2", 45, 55, "fertilizer"),
      st("irrigationMaintain", 30, 95, "irrigation"),
      st("pest", 30, 100, "pest"),
      st("panicle", 60, 75, "care"),
      st("harvest", 100, 120, "harvest"),
    ],
  },
  {
    crop: "Maize",
    durationDays: 100,
    stages: [
      st("landPrep", 0, 7, "landprep"),
      st("sowing", 0, 10, "sowing"),
      st("irrigation10", 10, 85, "irrigation"),
      st("thinning", 15, 20, "care"),
      st("topDressing1", 20, 25, "fertilizer"),
      st("topDressing2", 40, 45, "fertilizer"),
      st("pest", 20, 80, "pest"),
      st("tasselling", 50, 65, "care"),
      st("grainFilling", 65, 90, "care"),
      st("harvest", 90, 100, "harvest"),
    ],
  },
  {
    crop: "Ragi",
    durationDays: 105,
    stages: [
      st("landPrep", 0, 7, "landprep"),
      st("nurserySowing", 0, 15, "sowing"),
      st("transplanting", 20, 25, "sowing"),
      st("topDressing1", 25, 35, "fertilizer"),
      st("weeding", 30, 40, "care"),
      st("topDressing2", 45, 55, "fertilizer"),
      st("irrigationWeekly", 25, 95, "irrigation"),
      st("pest", 30, 95, "pest"),
      st("earHead", 55, 70, "care"),
      st("harvest", 95, 105, "harvest"),
    ],
  },
  {
    crop: "Groundnut",
    durationDays: 110,
    stages: [
      st("landPrep", 0, 7, "landprep"),
      st("sowing", 0, 10, "sowing"),
      st("irrigation10", 10, 95, "irrigation"),
      st("gapping", 20, 30, "care"),
      st("gypsum", 30, 40, "fertilizer"),
      st("pegging", 40, 60, "care"),
      st("pest", 20, 100, "pest"),
      st("podDevelopment", 60, 90, "care"),
      st("harvest", 100, 110, "harvest"),
    ],
  },
  {
    crop: "Cotton",
    durationDays: 160,
    stages: [
      st("landPrep", 0, 10, "landprep"),
      st("sowing", 0, 15, "sowing"),
      st("thinning", 20, 25, "care"),
      st("topDressing1", 25, 35, "fertilizer"),
      st("topDressing2", 50, 60, "fertilizer"),
      st("irrigation2wk", 15, 140, "irrigation"),
      st("pest", 30, 150, "pest"),
      st("squaring", 60, 90, "care"),
      st("bollDevelopment", 90, 130, "care"),
      st("firstPicking", 140, 160, "harvest"),
    ],
  },
  {
    crop: "Onion",
    durationDays: 110,
    stages: [
      st("nurserySowing", 0, 20, "sowing"),
      st("landPrep", 20, 30, "landprep"),
      st("transplanting", 30, 40, "sowing"),
      st("topDressing1", 40, 50, "fertilizer"),
      st("topDressing2", 55, 65, "fertilizer"),
      st("irrigationWeekly", 40, 100, "irrigation"),
      st("weeding", 40, 70, "care"),
      st("pest", 40, 100, "pest"),
      st("bulbDevelopment", 70, 100, "care"),
      st("harvest", 100, 110, "harvest"),
    ],
  },
  {
    crop: "Potato",
    durationDays: 90,
    stages: [
      st("landPrep", 0, 7, "landprep"),
      st("planting", 0, 10, "sowing"),
      st("topDressing1", 20, 30, "fertilizer"),
      st("earthingUp", 25, 35, "care"),
      st("irrigationWeekly", 10, 80, "irrigation"),
      st("pest", 20, 80, "pest"),
      st("tuberFormation", 45, 75, "care"),
      st("harvest", 80, 90, "harvest"),
    ],
  },
  {
    crop: "Chilli",
    durationDays: 150,
    stages: [
      st("nurserySowing", 0, 25, "sowing"),
      st("landPrep", 25, 35, "landprep"),
      st("transplanting", 35, 45, "sowing"),
      st("topDressing1", 50, 60, "fertilizer"),
      st("topDressing2", 80, 90, "fertilizer"),
      st("irrigationWeekly", 45, 140, "irrigation"),
      st("pest", 50, 140, "pest"),
      st("flowering", 60, 90, "care"),
      st("firstPicking", 100, 120, "harvest"),
      st("finalPicking", 120, 150, "harvest"),
    ],
  },
  {
    crop: "Jowar",
    durationDays: 110,
    stages: [
      st("landPrep", 0, 7, "landprep"),
      st("sowing", 0, 10, "sowing"),
      st("thinning", 15, 20, "care"),
      st("topDressing1", 20, 30, "fertilizer"),
      st("irrigation10", 10, 95, "irrigation"),
      st("weeding", 20, 35, "care"),
      st("pest", 20, 95, "pest"),
      st("grainFilling", 65, 90, "care"),
      st("harvest", 100, 110, "harvest"),
    ],
  },
  {
    crop: "Wheat",
    durationDays: 120,
    stages: [
      st("landPrep", 0, 7, "landprep"),
      st("sowing", 0, 10, "sowing"),
      st("crownRoot", 20, 25, "irrigation"),
      st("topDressing1", 20, 30, "fertilizer"),
      st("tillering", 25, 40, "care"),
      st("topDressing2", 40, 45, "fertilizer"),
      st("irrigation10", 10, 105, "irrigation"),
      st("pest", 30, 110, "pest"),
      st("grainFilling", 70, 100, "care"),
      st("harvest", 110, 120, "harvest"),
    ],
  },
  {
    crop: "Sunflower",
    durationDays: 100,
    stages: [
      st("landPrep", 0, 7, "landprep"),
      st("sowing", 0, 10, "sowing"),
      st("thinning", 15, 20, "care"),
      st("topDressing1", 20, 30, "fertilizer"),
      st("irrigation10", 15, 85, "irrigation"),
      st("pest", 20, 90, "pest"),
      st("budStage", 35, 50, "care"),
      st("flowering", 50, 65, "care"),
      st("harvest", 90, 100, "harvest"),
    ],
  },
  {
    crop: "Banana",
    durationDays: 365,
    stages: [
      st("pitDigging", 0, 15, "landprep"),
      st("planting", 0, 30, "sowing"),
      st("irrigationWeekly", 30, 330, "irrigation"),
      st("manure", 30, 60, "fertilizer"),
      st("fertRound2", 90, 120, "fertilizer"),
      st("fertRound3", 150, 180, "fertilizer"),
      st("fertRound4", 210, 240, "fertilizer"),
      st("desuckering", 120, 300, "care"),
      st("propping", 180, 300, "care"),
      st("pest", 60, 330, "pest"),
      st("bunchCover", 240, 300, "care"),
      st("harvest", 300, 365, "harvest"),
    ],
  },
  {
    crop: "Mango",
    durationDays: 180,
    stages: [
      st("pruning", 0, 15, "care"),
      st("manure", 15, 30, "fertilizer"),
      st("preFlowering", 30, 45, "care"),
      st("pest", 30, 45, "pest"),
      st("irrigation2wk", 30, 120, "irrigation"),
      st("flowering", 45, 75, "care"),
      st("fruitSet", 75, 105, "care"),
      st("fruitFly", 90, 150, "pest"),
      st("harvest", 120, 180, "harvest"),
    ],
  },
  {
    crop: "Grapes",
    durationDays: 160,
    stages: [
      st("pruning", 0, 10, "care"),
      st("basalFert", 10, 20, "fertilizer"),
      st("irrigationWeekly", 10, 150, "irrigation"),
      st("shootTraining", 20, 60, "care"),
      st("pest", 20, 140, "pest"),
      st("flowering", 40, 60, "care"),
      st("fruitThinning", 60, 80, "care"),
      st("bunchBagging", 80, 110, "care"),
      st("harvest", 130, 160, "harvest"),
    ],
  },
  {
    crop: "Coconut",
    durationDays: 180,
    stages: [
      st("basinMulch", 0, 15, "care"),
      st("manure", 15, 30, "fertilizer"),
      st("beetleMonitoring", 0, 180, "pest"),
      st("irrigationWeekly", 30, 150, "irrigation"),
      st("crownCleaning", 60, 90, "care"),
      st("fertRound2", 90, 120, "fertilizer"),
      st("pickingRounds", 120, 180, "harvest"),
    ],
  },
  {
    crop: "Coffee",
    durationDays: 210,
    stages: [
      st("pruning", 0, 20, "care"),
      st("fymLime", 20, 40, "fertilizer"),
      st("blossomBore", 30, 60, "irrigation"),
      st("preMonsoonFert", 40, 60, "fertilizer"),
      st("blossomSet", 60, 90, "care"),
      st("borerMonitoring", 60, 180, "pest"),
      st("weedControl", 60, 120, "care"),
      st("pickingRounds", 150, 210, "harvest"),
    ],
  },
  {
    crop: "Arecanut",
    durationDays: 210,
    stages: [
      st("basinMulch", 0, 15, "care"),
      st("manure", 15, 30, "fertilizer"),
      st("yellowLeaf", 0, 180, "pest"),
      st("irrigationWeekly", 30, 150, "irrigation"),
      st("fertRound2", 120, 150, "fertilizer"),
      st("pickingRounds", 150, 210, "harvest"),
    ],
  },
];

const GENERIC_TEMPLATE: CropTemplate = {
  crop: "Generic",
  durationDays: 120,
  stages: [
    st("landPrep", 0, 7, "landprep"),
    st("sowing", 0, 10, "sowing"),
    st("irrigationWeekly", 10, 100, "irrigation"),
    st("topDressing1", 25, 35, "fertilizer"),
    st("topDressing2", 55, 65, "fertilizer"),
    st("pest", 15, 110, "pest"),
    st("weeding", 20, 50, "care"),
    st("flowering", 50, 70, "care"),
    st("harvest", 100, 120, "harvest"),
  ],
};

const CROPS: { key: string; label: Trilingual }[] = [
  { key: "Tomato", label: { en: "Tomato", kn: "ಟೊಮ್ಯಾಟೊ", hi: "टमाटर" } },
  { key: "Paddy", label: { en: "Paddy", kn: "ಭತ್ತ", hi: "धान" } },
  { key: "Maize", label: { en: "Maize", kn: "ಮೆಕ್ಕೆ ಜೋಳ", hi: "मक्का" } },
  { key: "Ragi", label: { en: "Ragi (finger millet)", kn: "ರಾಗಿ", hi: "रागी" } },
  { key: "Groundnut", label: { en: "Groundnut", kn: "ಶೇಂಗಾ (ಕಡಲೆಕಾಯಿ)", hi: "मूंगफली" } },
  { key: "Cotton", label: { en: "Cotton", kn: "ಹತ್ತಿ", hi: "कपास" } },
  { key: "Onion", label: { en: "Onion", kn: "ಈರುಳ್ಳಿ", hi: "प्याज" } },
  { key: "Potato", label: { en: "Potato", kn: "ಆಲೂಗಡ್ಡೆ", hi: "आलू" } },
  { key: "Chilli", label: { en: "Chilli", kn: "ಮೆಣಸಿನಕಾಯಿ", hi: "मिर्च" } },
  { key: "Jowar", label: { en: "Jowar (sorghum)", kn: "ಜೋಳ", hi: "ज्वार" } },
  { key: "Wheat", label: { en: "Wheat", kn: "ಗೋಧಿ", hi: "गेहूं" } },
  { key: "Sunflower", label: { en: "Sunflower", kn: "ಸೂರ್ಯಕಾಂತಿ", hi: "सूरजमुखी" } },
  { key: "Banana", label: { en: "Banana", kn: "ಬಾಳೆ", hi: "केला" } },
  { key: "Mango", label: { en: "Mango", kn: "ಮಾವು", hi: "आम" } },
  { key: "Grapes", label: { en: "Grapes", kn: "ದ್ರಾಕ್ಷಿ", hi: "अंगूर" } },
  { key: "Coconut", label: { en: "Coconut", kn: "ತೆಂಗು", hi: "नारियल" } },
  { key: "Coffee", label: { en: "Coffee", kn: "ಕಾಫಿ", hi: "कॉफी" } },
  { key: "Arecanut", label: { en: "Arecanut", kn: "ಅಡಿಕೆ", hi: "सुपारी" } },
];

const TXT = {
  en: {
    subtitle: "Your crop activity timeline, day by day",
    farm: "Your farm",
    farmManual: "No farm (manual)",
    crop: "Crop",
    cropPlaceholder: "Select a crop",
    farmPlaceholder: "Select a farm",
    sowingDate: "Sowing / planting date",
    timeline: "Activity timeline",
    day: "Day",
    now: "NOW",
    addReminder: "Add reminder",
    summary: "Summary",
    totalDuration: "Total duration",
    activities: "Activities",
    waterActivities: "Water-related",
    print: "Print",
    loginReminder: "Please login to add reminders to your farm tasks.",
    createFarmFirst: "Create a farm first in My Farm, then add reminders.",
    reminderAdded: "Reminder added to your farm tasks.",
    reminderError: "Could not add reminder. Please try again.",
    pickFarm: "Pick a farm for this reminder",
    dueDate: "Due date",
    confirm: "Confirm",
    cancel: "Cancel",
    loadingFarms: "Loading your farms...",
    noStageDate: "Set a sowing date to see actual dates and the current stage.",
  },
  kn: {
    subtitle: "ನಿಮ್ಮ ಬೆಳೆಯ ಚಟುವಟಿಕೆಗಳ ದಿನದಂತೆ ಕಾಲಮಿತಿ",
    farm: "ನಿಮ್ಮ ಹೊಲ",
    farmManual: "ಹೊಲ ಇಲ್ಲ (ಕೈಯಿಂದ)",
    crop: "ಬೆಳೆ",
    cropPlaceholder: "ಬೆಳೆ ಆರಿಸಿ",
    farmPlaceholder: "ಹೊಲ ಆರಿಸಿ",
    sowingDate: "ಬಿತ್ತನೆ / ನೆಡುವ ದಿನಾಂಕ",
    timeline: "ಚಟುವಟಿಕೆ ಕಾಲಮಿತಿ",
    day: "ದಿನ",
    now: "ಈಗ",
    addReminder: "ಜ್ಞಾಪನೆ ಸೇರಿಸಿ",
    summary: "ಸಾರಾಂಶ",
    totalDuration: "ಒಟ್ಟು ಅವಧಿ",
    activities: "ಚಟುವಟಿಕೆಗಳು",
    waterActivities: "ನೀರಿನ ಚಟುವಟಿಕೆಗಳು",
    print: "ಮುದ್ರಿಸಿ",
    loginReminder: "ನಿಮ್ಮ ಹೊಲದ ಕಾರ್ಯಗಳಿಗೆ ಜ್ಞಾಪನೆ ಸೇರಿಸಲು ಲಾಗಿನ್ ಮಾಡಿ.",
    createFarmFirst: "ಮೊದಲು ನನ್ನ ಹೊಲದಲ್ಲಿ ಹೊಲ ಸೃಷ್ಟಿಸಿ, ನಂತರ ಜ್ಞಾಪನೆ ಸೇರಿಸಿ.",
    reminderAdded: "ಜ್ಞಾಪನೆ ನಿಮ್ಮ ಹೊಲದ ಕಾರ್ಯಗಳಿಗೆ ಸೇರಿಸಲಾಗಿದೆ.",
    reminderError: "ಜ್ಞಾಪನೆ ಸೇರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    pickFarm: "ಈ ಜ್ಞಾಪನೆಗೆ ಹೊಲ ಆರಿಸಿ",
    dueDate: "ಮುಕ್ತಾಯ ದಿನಾಂಕ",
    confirm: "ದೃಢೀಕರಿಸಿ",
    cancel: "ರದ್ದು",
    loadingFarms: "ನಿಮ್ಮ ಹೊಲಗಳು ಲೋಡ್ ಆಗುತ್ತಿವೆ...",
    noStageDate: "ನಿಜವಾದ ದಿನಾಂಕಗಳು ಮತ್ತು ಪ್ರಸ್ತುತ ಹಂತ ನೋಡಲು ಬಿತ್ತನೆ ದಿನಾಂಕ ಹಾಕಿ.",
  },
  hi: {
    subtitle: "आपकी फसल की गतिविधियां, दिन दर दिन",
    farm: "आपका खेत",
    farmManual: "कोई खेत नहीं (मैन्युअल)",
    crop: "फसल",
    cropPlaceholder: "फसल चुनें",
    farmPlaceholder: "खेत चुनें",
    sowingDate: "बुवाई / रोपण तिथि",
    timeline: "गतिविधि टाइमलाइन",
    day: "दिन",
    now: "अभी",
    addReminder: "रिमाइंडर जोड़ें",
    summary: "सारांश",
    totalDuration: "कुल अवधि",
    activities: "गतिविधियां",
    waterActivities: "पानी से जुड़ी गतिविधियां",
    print: "प्रिंट",
    loginReminder: "अपने खेत के कामों में रिमाइंडर जोड़ने के लिए लॉगिन करें.",
    createFarmFirst: "पहले 'मेरा खेत' में खेत बनाएं, फिर रिमाइंडर जोड़ें.",
    reminderAdded: "रिमाइंडर आपके खेत के कामों में जुड़ गया.",
    reminderError: "रिमाइंडर जोड़ा नहीं जा सका. फिर कोशिश करें.",
    pickFarm: "इस रिमाइंडर के लिए खेत चुनें",
    dueDate: "तारीख तक",
    confirm: "पुष्टि करें",
    cancel: "रद्द",
    loadingFarms: "आपके खेत लोड हो रहे हैं...",
    noStageDate: "असली तारीखें और मौजूदा चरण देखने के लिए बुवाई तिथि सेट करें.",
  },
} as const;

const LOCALE: Record<"en" | "kn" | "hi", string> = {
  en: "en-IN",
  kn: "kn-IN",
  hi: "hi-IN",
};

function parseDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const d = new Date(`${dateStr}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function fmtShort(date: Date, lang: "en" | "kn" | "hi"): string {
  try {
    return date.toLocaleDateString(LOCALE[lang], { day: "numeric", month: "short" });
  } catch {
    return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  }
}

function fmtDay(date: Date, lang: "en" | "kn" | "hi"): string {
  try {
    return date.toLocaleDateString(LOCALE[lang], { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }
}

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function CalendarView() {
  const { lang, t } = useI18n();
  const s = TXT[lang];
  const user = useAppStore((st) => st.user);
  const setView = useAppStore((st) => st.setView);

  const [farmId, setFarmId] = useState<string>("");
  const [cropKey, setCropKey] = useState<string>("");
  const [sowingDate, setSowingDate] = useState<string>("");

  /* fetch farms when logged in */
  const farmsQuery = useQuery({
    queryKey: ["calendar-farms"],
    queryFn: async () => {
      const res = await get<{ farms: FarmSummary[] }>("/api/farms");
      return res.farms;
    },
    enabled: !!user,
  });
  const farms = useMemo(() => farmsQuery.data ?? [], [farmsQuery.data]);

  /* prefill from first farm once loaded */
  const prefilledRef = React.useRef(false);
  useEffect(() => {
    if (user && farms.length > 0 && !prefilledRef.current) {
      prefilledRef.current = true;
      const first = farms[0];
      setFarmId(first.id);
      const crops = first.crops ?? [];
      if (crops.length > 0) {
        const crop =
          crops.find((c) => c.status === "active") ?? crops[0];
        const match = CROPS.find(
          (c) => c.key.toLowerCase() === crop.cropName.toLowerCase().split(" ")[0]
        );
        if (match) setCropKey(match.key);
        if (crop.sowingDate) {
          const d = new Date(crop.sowingDate);
          if (!Number.isNaN(d.getTime())) setSowingDate(toISODate(d));
        }
      }
    }
  }, [user, farms]);

  /* selected template */
  const template = useMemo(() => {
    if (!cropKey) return null;
    return CROP_TEMPLATES.find((tpl) => tpl.crop === cropKey) ?? GENERIC_TEMPLATE;
  }, [cropKey]);

  const stages = useMemo(() => {
    if (!template) return [];
    return [...template.stages].sort((a, b) => a.fromDay - b.fromDay || a.toDay - b.toDay);
  }, [template]);

  const baseDate = useMemo(() => parseDate(sowingDate), [sowingDate]);
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const dayDiffFromSowing = useMemo(() => {
    if (!baseDate) return null;
    const ms = today.getTime() - baseDate.getTime();
    return Math.floor(ms / (24 * 60 * 60 * 1000));
  }, [baseDate, today]);

  const waterCount = stages.filter((stg) => stg.category === "irrigation").length;

  /* reminder dialog state */
  const [dialogStage, setDialogStage] = useState<Stage | null>(null);
  const [dialogFarmId, setDialogFarmId] = useState<string>("");
  const [posting, setPosting] = useState(false);

  const dueDateFor = (stg: Stage): Date | null => {
    if (baseDate) return addDays(baseDate, stg.toDay);
    return addDays(today, stg.toDay);
  };

  const confirmReminder = async (selectedFarmId: string, stg: Stage) => {
    if (!selectedFarmId) return;
    setPosting(true);
    try {
      const due = dueDateFor(stg);
      await post("/api/tasks", {
        farmId: selectedFarmId,
        title: stg.title[lang],
        category: TASK_CATEGORY[stg.category],
        dueDate: due ? toISODate(due) : undefined,
      });
      toast.success(s.reminderAdded);
      setDialogStage(null);
    } catch {
      toast.error(s.reminderError);
    } finally {
      setPosting(false);
    }
  };

  const onAddReminder = (stg: Stage) => {
    if (!user) {
      toast.info(s.loginReminder, {
        action: { label: t("login"), onClick: () => setView("profile") },
      });
      return;
    }
    if (farmsQuery.isLoading) {
      toast.info(s.loadingFarms);
      return;
    }
    if (farms.length === 0) {
      toast.info(s.createFarmFirst, {
        action: { label: t("navFarm"), onClick: () => setView("farm") },
      });
      return;
    }
    if (farms.length === 1) {
      void confirmReminder(farms[0].id, stg);
      return;
    }
    setDialogFarmId(farms[0].id);
    setDialogStage(stg);
  };

  const selectedFarm = farms.find((f) => f.id === farmId) ?? null;

  const onFarmChange = (value: string) => {
    setFarmId(value);
    const farm = farms.find((f) => f.id === value);
    if (farm && farm.crops && farm.crops.length > 0) {
      const crop =
        farm.crops.find((c) => c.status === "active") ?? farm.crops[0];
      const match = CROPS.find(
        (c) => c.key.toLowerCase() === crop.cropName.toLowerCase().split(" ")[0]
      );
      if (match) setCropKey(match.key);
      if (crop.sowingDate) {
        const d = new Date(crop.sowingDate);
        if (!Number.isNaN(d.getTime())) setSowingDate(toISODate(d));
      }
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold">{t("featCalendar")}</h1>
        <p className="text-sm text-muted-foreground">{s.subtitle}</p>
      </div>

      {/* Input card */}
      <Card>
        <CardContent className="p-4 flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cal-farm">{s.farm}</Label>
              {user ? (
                <Select value={farmId} onValueChange={onFarmChange}>
                  <SelectTrigger id="cal-farm" className="w-full min-h-11 text-base">
                    <SelectValue placeholder={s.farmPlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    {farms.length === 0 && (
                      <SelectItem value="_none" disabled>
                        {s.farmManual}
                      </SelectItem>
                    )}
                    {farms.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.name}
                        {f.village ? ` - ${f.village}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="text-sm text-muted-foreground min-h-11 flex items-center px-3 rounded-md border border-dashed">
                  {s.farmManual}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cal-crop">{s.crop}</Label>
              <Select value={cropKey} onValueChange={setCropKey}>
                <SelectTrigger id="cal-crop" className="w-full min-h-11 text-base">
                  <SelectValue placeholder={s.cropPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {CROPS.map((c) => (
                    <SelectItem key={c.key} value={c.key}>
                      {c.label[lang]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cal-date">{s.sowingDate}</Label>
              <Input
                id="cal-date"
                type="date"
                value={sowingDate}
                onChange={(e) => setSowingDate(e.target.value)}
                className="min-h-11 text-base"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary card */}
      {template && (
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-sm">
                <Clock className="size-4 text-primary" />
                <span className="text-muted-foreground">{s.totalDuration}:</span>
                <span className="font-bold">
                  {template.durationDays} {s.day}
                </span>
              </div>
              <span className="text-border">|</span>
              <div className="flex items-center gap-1.5 text-sm">
                <Activity className="size-4 text-primary" />
                <span className="text-muted-foreground">{s.activities}:</span>
                <span className="font-bold">{stages.length}</span>
              </div>
              <span className="text-border">|</span>
              <div className="flex items-center gap-1.5 text-sm">
                <Droplets className="size-4 text-sky-600" />
                <span className="text-muted-foreground">{s.waterActivities}:</span>
                <span className="font-bold">{waterCount}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="ml-auto min-h-10 gap-2"
                onClick={() => window.print()}
              >
                <Printer className="size-4" />
                {s.print}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Timeline */}
      {cropKey && template ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="size-5 text-primary" />
              {CROPS.find((c) => c.key === cropKey)?.label[lang] ?? template.crop} - {s.timeline}
            </CardTitle>
            <CardDescription>
              {selectedFarm ? `${s.farm}: ${selectedFarm.name}` : s.noStageDate}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-col">
              {stages.map((stg, idx) => {
                const meta = CATEGORY_META[stg.category];
                const Icon = meta.icon;
                const isNow =
                  baseDate != null &&
                  dayDiffFromSowing != null &&
                  dayDiffFromSowing >= stg.fromDay &&
                  dayDiffFromSowing <= stg.toDay;
                const start = baseDate ? addDays(baseDate, stg.fromDay) : null;
                const end = baseDate ? addDays(baseDate, stg.toDay) : null;
                return (
                  <div key={idx} className="flex gap-3">
                    {/* icon column */}
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex size-10 shrink-0 items-center justify-center rounded-full ${meta.circle} ${
                          isNow ? "ring-2 ring-primary ring-offset-2" : ""
                        }`}
                      >
                        <Icon className="size-5" />
                      </div>
                      {idx < stages.length - 1 && (
                        <div className="w-0.5 flex-1 min-h-8 bg-border" aria-hidden="true" />
                      )}
                    </div>
                    {/* content column */}
                    <div
                      className={`flex-1 pb-5 ${isNow ? "rounded-lg ring-2 ring-primary p-3 bg-accent/50 -m-1 mb-4" : ""}`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="font-mono text-xs">
                          {s.day} {stg.fromDay}-{stg.toDay}
                        </Badge>
                        {start && end && (
                          <span className="text-xs text-muted-foreground">
                            {fmtShort(start, lang)} - {fmtShort(end, lang)}
                          </span>
                        )}
                        {isNow && (
                          <Badge className="bg-primary text-primary-foreground animate-pulse">
                            {s.now}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-base font-semibold leading-snug">{stg.title[lang]}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="min-h-9 gap-1.5"
                          onClick={() => onAddReminder(stg)}
                        >
                          <BellPlus className="size-4" />
                          {s.addReminder}
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            {s.noStageDate}
          </CardContent>
        </Card>
      )}

      {/* Reminder farm picker dialog */}
      <Dialog open={dialogStage != null} onOpenChange={(open) => !open && setDialogStage(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LogIn className="size-5 text-primary" />
              {s.pickFarm}
            </DialogTitle>
            <DialogDescription>
              {dialogStage?.title[lang] ?? ""}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-1">
            <Label>{s.farm}</Label>
            <Select value={dialogFarmId} onValueChange={setDialogFarmId}>
              <SelectTrigger className="w-full min-h-11 text-base">
                <SelectValue placeholder={s.farmPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {farms.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {dialogStage && (
              <p className="text-sm text-muted-foreground">
                {s.dueDate}:{" "}
                {(() => {
                  const due = dueDateFor(dialogStage);
                  return due ? fmtDay(due, lang) : "-";
                })()}
              </p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => setDialogStage(null)}>
              {t("cancel")}
            </Button>
            <Button
              className="min-h-11"
              disabled={!dialogFarmId || posting}
              onClick={() => dialogStage && confirmReminder(dialogFarmId, dialogStage)}
            >
              {posting ? t("loading") : s.confirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
