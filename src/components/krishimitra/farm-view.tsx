"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  AlarmClock, Bug, CalendarDays, ChevronDown, Droplet, Droplets, FlaskConical,
  IndianRupee, Layers, Loader2, LocateFixed, MapPin, MoreHorizontal, Pencil,
  Plus, RefreshCcw, Ruler, ScanSearch, Sprout, Trash2, Truck, Users, Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n, type Lang } from "@/lib/i18n";
import { useAppStore } from "@/lib/stores";
import { KARNATAKA_DISTRICTS } from "@/lib/karnataka";
import { get, post, patch, del, ApiError, inr, num } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@/components/ui/tabs";
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { AuthCard } from "./auth-card";

/* ============================== types ============================== */

interface CropRecord {
  id: string;
  farmId: string;
  cropName: string;
  variety?: string | null;
  sowingDate?: string | null;
  harvestDate?: string | null;
  status: "planned" | "active" | "harvested";
  expectedYield?: number | null;
  expectedPrice?: number | null;
  notes?: string | null;
  createdAt?: string;
}

interface Expense {
  id: string;
  farmId: string;
  category: string;
  amount: number;
  note?: string | null;
  date: string;
  createdAt?: string;
}

interface FarmTask {
  id: string;
  farmId: string;
  title: string;
  category?: string | null;
  dueDate?: string | null;
  done: boolean;
  createdAt?: string;
}

interface FarmWithDetails {
  id: string;
  name: string;
  village?: string | null;
  district?: string | null;
  state?: string | null;
  landArea: number;
  areaUnit: string;
  soilType?: string | null;
  soilPh?: number | null;
  irrigation?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  crops: CropRecord[];
  expenses: Expense[];
  tasks: FarmTask[];
}

interface DiseaseReport {
  id: string;
  farmId?: string | null;
  cropName: string;
  imageData?: string | null;
  diagnosis: string;
  confidence?: number | null;
  severity?: string | null;
  recommendations?: string | null;
  createdAt: string;
}

type ConfirmKind = "farm" | "crop" | "expense" | "task" | "report";
type AskDelete = (kind: ConfirmKind, id: string, label: string) => void;

/* ============================== reference data ============================== */

const COMMON_CROPS = [
  "Tomato", "Paddy", "Maize", "Ragi", "Cotton", "Chilli", "Onion", "Potato",
  "Groundnut", "Banana", "Mango", "Coconut", "Grapes", "Coffee", "Arecanut",
  "Wheat", "Jowar",
];

const SOIL = {
  kn: { loamy: "ಲೋಮಿ", clay: "ಜೇಡಿಮಣ್ಣು", sandy: "ಮರಳು ಮಣ್ಣು", black: "ಕಪ್ಪು ಮಣ್ಣು", red: "ಕೆಂಪು ಮಣ್ಣು", alluvial: "ನದಿ ಮಣ್ಣು", laterite: "ಲ್ಯಾಟರೈಟ್", unknown: "ಗೊತ್ತಿಲ್ಲ" },
  hi: { loamy: "दोमट", clay: "चिकनी मिट्टी", sandy: "बलुई मिट्टी", black: "काली मिट्टी", red: "लाल मिट्टी", alluvial: "जलोढ़", laterite: "लैटेराइट", unknown: "नहीं पता" },
  en: { loamy: "Loamy", clay: "Clay", sandy: "Sandy", black: "Black", red: "Red", alluvial: "Alluvial", laterite: "Laterite", unknown: "Unknown" },
} as const;

const IRRIGATION = {
  kn: { rainfed: "ಮಳೆಯಾಧಾರಿತ", canal: "ಕಾಲುವೆ", borewell: "ಬೋರ್‌ವೆಲ್", drip: "ಡ್ರಿಪ್", sprinkler: "ಸ್ಪ್ರಿಂಕ್ಲರ್" },
  hi: { rainfed: "वर्षा आधारित", canal: "नहर", borewell: "बोरवेल", drip: "ड्रिप", sprinkler: "स्प्रिंकलर" },
  en: { rainfed: "Rainfed", canal: "Canal", borewell: "Borewell", drip: "Drip", sprinkler: "Sprinkler" },
} as const;

const STATUS = {
  kn: { planned: "ಯೋಜನೆ", active: "ಬೆಳೆಯುತ್ತಿದೆ", harvested: "ಕೊಯ್ಲಾಗಿದೆ" },
  hi: { planned: "योजना", active: "बढ़ रहा है", harvested: "कटाई पूरी" },
  en: { planned: "Planned", active: "Active", harvested: "Harvested" },
} as const;

const NEXT_STATUS: Record<string, "planned" | "active" | "harvested"> = {
  planned: "active",
  active: "harvested",
  harvested: "planned",
};

const UNIT = {
  kn: { acre: "ಎಕರೆ", hectare: "ಹೆಕ್ಟೇರು" },
  hi: { acre: "एकड़", hectare: "हेक्टेयर" },
  en: { acre: "Acre", hectare: "Hectare" },
} as const;

const SEASON = {
  kn: { kharif: "ಖಾರೀಫ್", rabi: "ರಬಿ", summer: "ಬೇಸಿಗೆ" },
  hi: { kharif: "खरीफ", rabi: "रबी", summer: "गर्मी" },
  en: { kharif: "Kharif", rabi: "Rabi", summer: "Summer" },
} as const;

const EXPCAT = {
  kn: { seed: "ಬೀಜ", fertilizer: "ಗೊಬ್ಬರ", pesticide: "ಕೀಟನಾಶಕ", labour: "ಕೂಲಿ", irrigation: "ನೀರಾವರಿ", transport: "ಸಾರಿಗೆ", equipment: "ಉಪಕರಣ", other: "ಇತರೆ" },
  hi: { seed: "बीज", fertilizer: "खाद", pesticide: "कीटनाशक", labour: "मज़दूरी", irrigation: "सिंचाई", transport: "परिवहन", equipment: "उपकरण", other: "अन्य" },
  en: { seed: "Seed", fertilizer: "Fertilizer", pesticide: "Pesticide", labour: "Labour", irrigation: "Irrigation", transport: "Transport", equipment: "Equipment", other: "Other" },
} as const;

const EXP_ICON: Record<string, React.ElementType> = {
  seed: Sprout,
  fertilizer: FlaskConical,
  pesticide: Bug,
  labour: Users,
  irrigation: Droplets,
  transport: Truck,
  equipment: Wrench,
  other: MoreHorizontal,
};

const TASKCAT = {
  kn: { sowing: "ಬಿತ್ತನೆ", irrigation: "ನೀರಾವರಿ", fertilizer: "ಗೊಬ್ಬರ", pest: "ಕೀಟ ನಿಯಂತ್ರಣ", harvest: "ಕೊಯ್ಲು", general: "ಸಾಮಾನ್ಯ" },
  hi: { sowing: "बुवाई", irrigation: "सिंचाई", fertilizer: "खाद", pest: "कीट नियंत्रण", harvest: "कटाई", general: "सामान्य" },
  en: { sowing: "Sowing", irrigation: "Irrigation", fertilizer: "Fertilizer", pest: "Pest control", harvest: "Harvest", general: "General" },
} as const;

const ERR = {
  kn: { network: "ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಇಲ್ಲ", auth: "ಮುಂದುವರಿಸಲು ಲಾಗಿನ್ ಮಾಡಿ", generic: "ಏನೋ ತಪ್ಪಾಗಿದೆ - ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ" },
  hi: { network: "इंटरनेट कनेक्शन नहीं है", auth: "जारी रखने के लिए लॉगिन करें", generic: "कुछ गड़बड़ हो गई - फिर कोशिश करें" },
  en: { network: "No internet connection", auth: "Please login to continue", generic: "Something went wrong - try again" },
} as const;

/* ============================== text ============================== */

const T = {
  kn: {
    guestTitle: "ನಿಮ್ಮ ಹೊಲವನ್ನು ಉಳಿಸಿ",
    guestBody: "ಬೆಳೆಗಳು, ಖರ್ಚುಗಳನ್ನು ಉಳಿಸಲು ಮತ್ತು ವೈಯಕ್ತಿಕ ಸಲಹೆ ಪಡೆಯಲು ನಿಮ್ಮ ಉಚಿತ ಹೊಲ ಪ್ರೊಫೈಲ್ ಮಾಡಿ",
    tabOverview: "ಒಟ್ಟು ನೋಟ",
    tabCrops: "ಬೆಳೆಗಳು",
    tabExpenses: "ಖರ್ಚುಗಳು",
    tabTasks: "ಕೆಲಸಗಳು",
    tabHealth: "ಆರೋಗ್ಯ",
    addFarm: "ಹೊಸ ಹೊಲ ಸೇರಿಸಿ",
    editFarm: "ಹೊಲ ಬದಲಿಸಿ",
    farmName: "ಹೊಲದ ಹೆಸರು",
    farmNamePh: "ಉದಾ: ರಮೇಶನ ಹೊಲ",
    village: "ಹಳ್ಳಿ",
    district: "ಜಿಲ್ಲೆ",
    districtPh: "ಜಿಲ್ಲೆ ಆಯ್ಕೆ ಮಾಡಿ",
    landArea: "ಭೂಮಿಯ ವಿಸ್ತೀರ್ಣ",
    areaUnit: "ಏಕಮಾನ",
    soilType: "ಮಣ್ಣಿನ ಬಗೆ",
    soilPh: "ಮಣ್ಣಿನ pH (ಐಚ್ಛಿಕ)",
    irrigation: "ನೀರಾವರಿ",
    location: "ಪ್ರಸ್ತುತ ಸ್ಥಳ ಬಳಸಿ",
    locating: "ಸ್ಥಳ ಹುಡುಕುತ್ತಿದೆ...",
    locFailed: "ಸ್ಥಳ ಸಿಗಲಿಲ್ಲ - ಅನುಮತಿ ನೀಡಿ",
    lat: "ಅಕ್ಷಾಂಶ",
    lon: "ರೇಖಾಂಶ",
    noFarms: "ಇನ್ನೂ ಹೊಲಗಳಿಲ್ಲ",
    noFarmsBody: "ಟ್ರ್ಯಾಕಿಂಗ್ ಪ್ರಾರಂಭಿಸಲು ನಿಮ್ಮ ಮೊದಲ ಹೊಲವನ್ನು ಸೇರಿಸಿ",
    statCrops: "ಚಟುವಟಿಕೆ ಬೆಳೆಗಳು",
    statExpenses: "ಈ ಋತು ಖರ್ಚು",
    statTasks: "ಬಾಕಿ ಕೆಲಸಗಳು",
    selectFarm: "ಹೊಲ ಆಯ್ಕೆ ಮಾಡಿ",
    addCrop: "ಬೆಳೆ ಸೇರಿಸಿ",
    cropName: "ಬೆಳೆ",
    cropNamePh: "ಉದಾ: ಟೊಮ್ಯಾಟೊ",
    variety: "ತಳಿ (ಐಚ್ಛಿಕ)",
    varietyPh: "ಉದಾ: ಹೈಬ್ರಿಡ್",
    status: "ಸ್ಥಿತಿ",
    sowingDate: "ಬಿತ್ತನೆ ದಿನ",
    harvestDate: "ಕೊಯ್ಲು ದಿನ (ಐಚ್ಛಿಕ)",
    expectedYield: "ನಿರೀಕ್ಷಿತ ಇಳುವಳಿ (ಕ್ವಿಂಟಾಲ್)",
    expectedPrice: "ನಿರೀಕ್ಷಿತ ಬೆಲೆ (₹/ಕ್ವಿಂಟಾಲ್)",
    notes: "ಟಿಪ್ಪಣಿ (ಐಚ್ಛಿಕ)",
    notesPh: "ಏನಾದರೂ ಬರೆಯಿರಿ...",
    category: "ಬಗೆ",
    quintal: "ಕ್ವಿಂಟಾಲ್",
    changeStatus: "ಸ್ಥಿತಿ ಬದಲಿಸಿ",
    noCrops: "ಇನ್ನೂ ಬೆಳೆಗಳಿಲ್ಲ",
    noCropsBody: "ನೆಡಲಿರುವ ಅಥವಾ ಬೆಳೆಯುತ್ತಿರುವ ಬೆಳೆಗಳನ್ನು ಸೇರಿಸಿ",
    addExpense: "ಖರ್ಚು ಸೇರಿಸಿ",
    amount: "ಮೊತ್ತ (₹)",
    expDate: "ದಿನಾಂಕ",
    note: "ಟಿಪ್ಪಣಿ (ಐಚ್ಛಿಕ)",
    notePh: "ಉದಾ: ಬೀಜ ಖರೀದಿ",
    totalSeason: "ಈ ಋತುವಿನ ಒಟ್ಟು",
    noExpenses: "ಇನ್ನೂ ಖರ್ಚುಗಳಿಲ್ಲ",
    noExpensesBody: "ಬೀಜ, ಗೊಬ್ಬರ, ಕೂಲಿ ಖರ್ಚುಗಳನ್ನು ಇಲ್ಲಿ ಉಳಿಸಿ",
    addTask: "ಕೆಲಸ ಸೇರಿಸಿ",
    taskTitle: "ಏನು ಮಾಡಬೇಕು?",
    taskTitlePh: "ಉದಾ: ಗೊಬ್ಬರ ಹಾಕಿ",
    taskDue: "ಅಂತಿಮ ದಿನ (ಐಚ್ಛಿಕ)",
    overdue: "ಸಮಯ ಮೀರಿದೆ",
    noTasks: "ಇನ್ನೂ ಕೆಲಸಗಳಿಲ್ಲ",
    noTasksBody: "ಬಿತ್ತನೆ, ನೀರು, ಗೊಬ್ಬರ ಕೆಲಸಗಳನ್ನು ಇಲ್ಲಿ ಯೋಜಿಸಿ",
    healthEmpty: "ಇನ್ನೂ ರೋಗ ವರದಿಗಳಿಲ್ಲ",
    healthEmptyBody: "AI ರೋಗ ಪತ್ತೆಯಿಂದ ನಿಮ್ಮ ಬೆಳೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ",
    checkWithAI: "AI ನಿಂದ ಪರಿಶೀಲಿಸಿ",
    recommendations: "ಶಿಫಾರಸುಗಳು",
    sevLow: "ಕಡಿಮೆ",
    sevMedium: "ಮಧ್ಯಮ",
    sevHigh: "ಹೆಚ್ಚು",
    delFarmTitle: "ಹೊಲವನ್ನು ಅಳಿಸಬೇಕೆ?",
    delCropTitle: "ಬೆಳೆಯನ್ನು ಅಳಿಸಬೇಕೆ?",
    delExpenseTitle: "ಖರ್ಚನ್ನು ಅಳಿಸಬೇಕೆ?",
    delTaskTitle: "ಕೆಲಸವನ್ನು ಅಳಿಸಬೇಕೆ?",
    delReportTitle: "ವರದಿಯನ್ನು ಅಳಿಸಬೇಕೆ?",
    delBody: "ಇದನ್ನು ಹಿಂಪಡೆಯಲಾಗುವುದಿಲ್ಲ.",
    saved: "ಉಳಿಸಲಾಗಿದೆ",
    deleted: "ಅಳಿಸಲಾಗಿದೆ",
    eFarmName: "ಹೊಲದ ಹೆಸರು ನಮೂದಿಸಿ",
    eCropName: "ಬೆಳೆಯ ಹೆಸರು ನಮೂದಿಸಿ",
    eAmount: "ಮೊತ್ತ 0 ಕ್ಕಿಂತ ಹೆಚ್ಚು ಇರಬೇಕು",
    eTaskTitle: "ಕೆಲಸದ ವಿವರ ನಮೂದಿಸಿ",
    errorLoad: "ಮಾಹಿತಿ ಲೋಡ್ ಆಗಲಿಲ್ಲ",
  },
  hi: {
    guestTitle: "अपने खेत की जानकारी सेव करें",
    guestBody: "फसलें, खर्चे सेव करने और व्यक्तिगत सलाह पाने के लिए अपना मुफ्त खेत प्रोफ़ाइल बनाएं",
    tabOverview: "सारांश",
    tabCrops: "फसलें",
    tabExpenses: "खर्चे",
    tabTasks: "काम",
    tabHealth: "स्वास्थ्य",
    addFarm: "नया खेत जोड़ें",
    editFarm: "खेत संपादित करें",
    farmName: "खेत का नाम",
    farmNamePh: "जैसे: रमेश का खेत",
    village: "गांव",
    district: "जिला",
    districtPh: "जिला चुनें",
    landArea: "ज़मीन का क्षेत्रफल",
    areaUnit: "इकाई",
    soilType: "मिट्टी का प्रकार",
    soilPh: "मिट्टी का pH (वैकल्पिक)",
    irrigation: "सिंचाई",
    location: "वर्तमान स्थान इस्तेमाल करें",
    locating: "स्थान खोज रहे हैं...",
    locFailed: "स्थान नहीं मिला - अनुमति दें",
    lat: "अक्षांश",
    lon: "देशांतर",
    noFarms: "अभी कोई खेत नहीं",
    noFarmsBody: "ट्रैकिंग शुरू करने के लिए अपना पहला खेत जोड़ें",
    statCrops: "चालू फसलें",
    statExpenses: "इस मौसम खर्च",
    statTasks: "बाकी काम",
    selectFarm: "खेत चुनें",
    addCrop: "फसल जोड़ें",
    cropName: "फसल",
    cropNamePh: "जैसे: टमाटर",
    variety: "किस्म (वैकल्पिक)",
    varietyPh: "जैसे: हाइब्रिड",
    status: "स्थिति",
    sowingDate: "बुवाई की तारीख",
    harvestDate: "कटाई की तारीख (वैकल्पिक)",
    expectedYield: "अपेक्षित उपज (क्विंटल)",
    expectedPrice: "अपेक्षित भाव (₹/क्विंटल)",
    notes: "नोट (वैकल्पिक)",
    notesPh: "कुछ लिखें...",
    quintal: "क्विंटल",
    changeStatus: "स्थिति बदलें",
    noCrops: "अभी कोई फसल नहीं",
    noCropsBody: "बोई गई या उग रही फसलें यहां जोड़ें",
    addExpense: "खर्चा जोड़ें",
    amount: "राशि (₹)",
    expDate: "तारीख",
    note: "नोट (वैकल्पिक)",
    notePh: "जैसे: बीज खरीद",
    category: "श्रेणी",
    totalSeason: "इस मौसम का कुल",
    noExpenses: "अभी कोई खर्चा नहीं",
    noExpensesBody: "बीज, खाद, मज़दूरी के खर्चे यहां सेव करें",
    addTask: "काम जोड़ें",
    taskTitle: "क्या करना है?",
    taskTitlePh: "जैसे: खाद डालें",
    taskDue: "तारीख (वैकल्पिक)",
    overdue: "समय बीत गया",
    noTasks: "अभी कोई काम नहीं",
    noTasksBody: "बुवाई, सिंचाई, खाद के काम यहां योजना बनाएं",
    healthEmpty: "अभी कोई रोग रिपोर्ट नहीं",
    healthEmptyBody: "AI रोग पहचान से अपनी फसलें जांचें",
    checkWithAI: "AI से जांचें",
    recommendations: "सुझाव",
    sevLow: "कम",
    sevMedium: "मध्यम",
    sevHigh: "अधिक",
    delFarmTitle: "खेत हटाएं?",
    delCropTitle: "फसल हटाएं?",
    delExpenseTitle: "खर्चा हटाएं?",
    delTaskTitle: "काम हटाएं?",
    delReportTitle: "रिपोर्ट हटाएं?",
    delBody: "इसे वापस नहीं किया जा सकता।",
    saved: "सेव हो गया",
    deleted: "हटा दिया गया",
    eFarmName: "खेत का नाम डालें",
    eCropName: "फसल का नाम डालें",
    eAmount: "राशि 0 से ज़्यादा होनी चाहिए",
    eTaskTitle: "काम का विवरण डालें",
    errorLoad: "जानकारी लोड नहीं हुई",
  },
  en: {
    guestTitle: "Save your farm details",
    guestBody: "Create your free farm profile to save crops, expenses and get personalized advice",
    tabOverview: "Overview",
    tabCrops: "Crops",
    tabExpenses: "Expenses",
    tabTasks: "Tasks",
    tabHealth: "Health",
    addFarm: "Add Farm",
    editFarm: "Edit Farm",
    farmName: "Farm name",
    farmNamePh: "e.g. Ramesh Farm",
    village: "Village",
    district: "District",
    districtPh: "Select district",
    landArea: "Land area",
    areaUnit: "Unit",
    soilType: "Soil type",
    soilPh: "Soil pH (optional)",
    irrigation: "Irrigation",
    location: "Use current location",
    locating: "Finding location...",
    locFailed: "Location not found - grant permission",
    lat: "Latitude",
    lon: "Longitude",
    noFarms: "No farms yet",
    noFarmsBody: "Add your first farm to start tracking",
    statCrops: "Active crops",
    statExpenses: "This season",
    statTasks: "Pending tasks",
    selectFarm: "Select farm",
    addCrop: "Add Crop",
    cropName: "Crop",
    cropNamePh: "e.g. Tomato",
    variety: "Variety (optional)",
    varietyPh: "e.g. Hybrid",
    status: "Status",
    sowingDate: "Sowing date",
    harvestDate: "Harvest date (optional)",
    expectedYield: "Expected yield (quintal)",
    expectedPrice: "Expected price (₹/quintal)",
    notes: "Notes (optional)",
    notesPh: "Write something...",
    quintal: "quintal",
    changeStatus: "Change status",
    noCrops: "No crops recorded",
    noCropsBody: "Add crops you have sown or are growing",
    addExpense: "Add Expense",
    amount: "Amount (₹)",
    expDate: "Date",
    note: "Note (optional)",
    notePh: "e.g. Seed purchase",
    category: "Category",
    totalSeason: "This season total",
    noExpenses: "No expenses yet",
    noExpensesBody: "Save seed, fertilizer and labour costs here",
    addTask: "Add Task",
    taskTitle: "What needs to be done?",
    taskTitlePh: "e.g. Apply fertilizer",
    taskDue: "Due date (optional)",
    overdue: "Overdue",
    noTasks: "No tasks yet",
    noTasksBody: "Plan sowing, irrigation and fertilizer jobs here",
    healthEmpty: "No disease reports yet",
    healthEmptyBody: "Check your crops with AI disease detection",
    checkWithAI: "Check with AI",
    recommendations: "Recommendations",
    sevLow: "Low",
    sevMedium: "Medium",
    sevHigh: "High",
    delFarmTitle: "Delete farm?",
    delCropTitle: "Delete crop?",
    delExpenseTitle: "Delete expense?",
    delTaskTitle: "Delete task?",
    delReportTitle: "Delete report?",
    delBody: "This cannot be undone.",
    saved: "Saved",
    deleted: "Deleted",
    eFarmName: "Enter farm name",
    eCropName: "Enter crop name",
    eAmount: "Amount must be more than 0",
    eTaskTitle: "Enter task details",
    errorLoad: "Could not load data",
  },
} as const;

/* ============================== helpers ============================== */

function errText(lang: Lang, e: unknown): string {
  const msg = e instanceof ApiError ? e.message : "";
  if (msg === "network_error") return ERR[lang].network;
  if (msg === "auth_required") return ERR[lang].auth;
  return ERR[lang].generic;
}

function fmtDate(iso?: string | null): string {
  if (!iso) return "-";
  try {
    return format(new Date(iso), "dd MMM yyyy");
  } catch {
    return "-";
  }
}

function toInputDate(iso?: string | null): string {
  if (!iso) return "";
  try {
    return format(new Date(iso), "yyyy-MM-dd");
  } catch {
    return "";
  }
}

function isoFromInput(v: string): string | undefined {
  if (!v) return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

function todayInput(): string {
  return format(new Date(), "yyyy-MM-dd");
}

/** Current crop season window (kharif Jun-Oct, rabi Nov-Mar, summer Apr-May). */
function seasonStart(now = new Date()): { key: "kharif" | "rabi" | "summer"; start: Date } {
  const m = now.getMonth();
  if (m >= 3 && m <= 4) return { key: "summer", start: new Date(now.getFullYear(), 3, 1) };
  if (m >= 5 && m <= 9) return { key: "kharif", start: new Date(now.getFullYear(), 5, 1) };
  const y = m >= 10 ? now.getFullYear() : now.getFullYear() - 1;
  return { key: "rabi", start: new Date(y, 10, 1) };
}

/** Parse the free-form recommendations JSON into displayable sections. */
function parseRecs(
  json?: string | null
): { list?: string[]; sections?: { title: string; items: string[] }[]; text?: string } {
  if (!json) return {};
  try {
    const parsed = JSON.parse(json) as unknown;
    if (Array.isArray(parsed)) {
      const items = parsed.map((x) => String(x)).filter(Boolean);
      return items.length ? { list: items } : {};
    }
    if (parsed && typeof parsed === "object") {
      const sections: { title: string; items: string[] }[] = [];
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (Array.isArray(v)) {
          const items = v.map((x) => String(x)).filter(Boolean);
          if (items.length) sections.push({ title: k, items });
        } else if (typeof v === "string" && v.trim()) {
          sections.push({ title: k, items: [v] });
        }
      }
      return sections.length ? { sections } : {};
    }
    if (typeof parsed === "string" && parsed.trim()) return { text: parsed };
    return {};
  } catch {
    return json.trim() ? { text: json } : {};
  }
}

/* ============================== farm form dialog ============================== */

interface FarmFormState {
  name: string;
  village: string;
  district: string;
  landArea: string;
  areaUnit: "acre" | "hectare";
  soilType: string;
  soilPh: string;
  irrigation: string;
  latitude: string;
  longitude: string;
}

function emptyForm(): FarmFormState {
  return {
    name: "",
    village: "",
    district: "",
    landArea: "1",
    areaUnit: "acre",
    soilType: "unknown",
    soilPh: "",
    irrigation: "rainfed",
    latitude: "",
    longitude: "",
  };
}

function FarmFormDialog({
  open,
  onOpenChange,
  farm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  farm?: FarmWithDetails | null;
}) {
  const { lang, t } = useI18n();
  const s = T[lang];
  const qc = useQueryClient();
  const [form, setForm] = useState<FarmFormState>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFormError(null);
      setForm(
        farm
          ? {
              name: farm.name ?? "",
              village: farm.village ?? "",
              district: farm.district ?? "",
              landArea: String(farm.landArea ?? 1),
              areaUnit: farm.areaUnit === "hectare" ? "hectare" : "acre",
              soilType: farm.soilType ?? "unknown",
              soilPh: farm.soilPh != null ? String(farm.soilPh) : "",
              irrigation: farm.irrigation ?? "rainfed",
              latitude: farm.latitude != null ? String(farm.latitude) : "",
              longitude: farm.longitude != null ? String(farm.longitude) : "",
            }
          : emptyForm()
      );
    }
  }, [open, farm]);

  function set<K extends keyof FarmFormState>(key: K, value: FarmFormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function fillLocation() {
    if (!("geolocation" in navigator)) {
      toast.error(s.locFailed);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setLocating(false);
      },
      () => {
        setLocating(false);
        toast.error(s.locFailed);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setFormError(s.eFarmName);
      return;
    }
    setBusy(true);
    setFormError(null);
    const nOrNull = (v: string) => {
      const n = Number(v);
      return v !== "" && !Number.isNaN(n) ? n : undefined;
    };
    const body = {
      name,
      village: form.village.trim() || undefined,
      district: form.district || undefined,
      state: "Karnataka",
      landArea: Number(form.landArea) > 0 ? Number(form.landArea) : 1,
      areaUnit: form.areaUnit,
      soilType: form.soilType || undefined,
      soilPh: nOrNull(form.soilPh),
      irrigation: form.irrigation || undefined,
      latitude: nOrNull(form.latitude),
      longitude: nOrNull(form.longitude),
    };
    try {
      if (farm) await patch(`/api/farms/${farm.id}`, body);
      else await post("/api/farms", body);
      await qc.invalidateQueries({ queryKey: ["farms"] });
      toast.success(s.saved);
      onOpenChange(false);
    } catch (err) {
      setFormError(errText(lang, err));
    } finally {
      setBusy(false);
    }
  }

  const soilKeys = ["loamy", "clay", "sandy", "black", "red", "alluvial", "laterite", "unknown"] as const;
  const irrKeys = ["rainfed", "canal", "borewell", "drip", "sprinkler"] as const;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">{farm ? s.editFarm : s.addFarm}</DialogTitle>
          <DialogDescription className="text-sm">{farm ? farm.name : s.noFarmsBody}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="f-name" className="text-base">{s.farmName} *</Label>
            <Input
              id="f-name"
              className="min-h-11 text-base"
              placeholder={s.farmNamePh}
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="f-village" className="text-base">{s.village}</Label>
              <Input
                id="f-village"
                className="min-h-11 text-base"
                value={form.village}
                onChange={(e) => set("village", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-base">{s.district}</Label>
              <Select value={form.district} onValueChange={(v) => set("district", v)}>
                <SelectTrigger className="min-h-11 w-full text-base" aria-label={s.district}>
                  <SelectValue placeholder={s.districtPh} />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {KARNATAKA_DISTRICTS.map((d) => (
                    <SelectItem key={d} value={d} className="text-base">{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="f-area" className="text-base">{s.landArea}</Label>
              <Input
                id="f-area"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.1"
                className="min-h-11 text-base"
                value={form.landArea}
                onChange={(e) => set("landArea", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-base">{s.areaUnit}</Label>
              <Select value={form.areaUnit} onValueChange={(v) => set("areaUnit", v as "acre" | "hectare")}>
                <SelectTrigger className="min-h-11 w-full text-base" aria-label={s.areaUnit}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="acre" className="text-base">{UNIT[lang].acre}</SelectItem>
                  <SelectItem value="hectare" className="text-base">{UNIT[lang].hectare}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-base">{s.soilType}</Label>
              <Select value={form.soilType} onValueChange={(v) => set("soilType", v)}>
                <SelectTrigger className="min-h-11 w-full text-base" aria-label={s.soilType}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {soilKeys.map((k) => (
                    <SelectItem key={k} value={k} className="text-base">{SOIL[lang][k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-base">{s.irrigation}</Label>
              <Select value={form.irrigation} onValueChange={(v) => set("irrigation", v)}>
                <SelectTrigger className="min-h-11 w-full text-base" aria-label={s.irrigation}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {irrKeys.map((k) => (
                    <SelectItem key={k} value={k} className="text-base">{IRRIGATION[lang][k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="f-ph" className="text-base">{s.soilPh}</Label>
            <Input
              id="f-ph"
              type="number"
              inputMode="decimal"
              min="0"
              max="14"
              step="0.1"
              className="min-h-11 text-base"
              value={form.soilPh}
              onChange={(e) => set("soilPh", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="f-lat" className="text-base">{s.lat}</Label>
                <Input
                  id="f-lat"
                  type="number"
                  inputMode="decimal"
                  step="0.000001"
                  className="min-h-11 text-base"
                  value={form.latitude}
                  onChange={(e) => set("latitude", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-lon" className="text-base">{s.lon}</Label>
                <Input
                  id="f-lon"
                  type="number"
                  inputMode="decimal"
                  step="0.000001"
                  className="min-h-11 text-base"
                  value={form.longitude}
                  onChange={(e) => set("longitude", e.target.value)}
                />
              </div>
            </div>
            <Button type="button" variant="outline" onClick={fillLocation} disabled={locating} className="w-full min-h-11 text-sm">
              {locating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <LocateFixed className="h-4 w-4" aria-hidden />}
              {locating ? s.locating : s.location}
            </Button>
          </div>
          {formError && (
            <Alert variant="destructive">
              <AlertDescription className="text-sm">{formError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter className="flex-row gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy} className="flex-1 min-h-11 text-base">
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={busy} className="flex-1 min-h-11 text-base">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ============================== shared bits ============================== */

function FarmSelect({
  farms,
  value,
  onChange,
}: {
  farms: FarmWithDetails[];
  value: string;
  onChange: (id: string) => void;
}) {
  const { lang } = useI18n();
  const s = T[lang];
  if (farms.length <= 1) return null;
  const current = farms.find((f) => f.id === value) ?? farms[0];
  return (
    <Select value={current.id} onValueChange={onChange}>
      <SelectTrigger className="min-h-11 w-full text-base sm:w-auto sm:min-w-52" aria-label={s.selectFarm}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {farms.map((f) => (
          <SelectItem key={f.id} value={f.id} className="text-base">{f.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function StatusBadge({ status }: { status: CropRecord["status"] }) {
  const { lang } = useI18n();
  const label = STATUS[lang][status] ?? status;
  const cls =
    status === "active"
      ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
      : status === "planned"
        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300"
        : "bg-muted text-muted-foreground";
  return (
    <Badge variant="outline" className={cn("text-xs", cls)}>
      {label}
    </Badge>
  );
}

function SeverityBadge({ severity }: { severity?: string | null }) {
  const { lang } = useI18n();
  const s = T[lang];
  const sev = (severity ?? "").toLowerCase();
  if (!sev) return null;
  const label = sev === "low" ? s.sevLow : sev === "medium" ? s.sevMedium : sev === "high" ? s.sevHigh : sev;
  const cls =
    sev === "low"
      ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
      : sev === "medium"
        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300"
        : sev === "high"
          ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
          : "";
  return (
    <Badge variant="outline" className={cn("text-xs", cls)}>
      {label}
    </Badge>
  );
}

function TabHeader({ farms, farmId, onFarmChange, onAdd, addLabel }: {
  farms: FarmWithDetails[];
  farmId: string;
  onFarmChange: (id: string) => void;
  onAdd: () => void;
  addLabel: string;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <FarmSelect farms={farms} value={farmId} onChange={onFarmChange} />
      <Button onClick={onAdd} className="min-h-11 text-base w-full sm:w-auto">
        <Plus className="h-4 w-4" aria-hidden />
        {addLabel}
      </Button>
    </div>
  );
}

/* ============================== crops tab ============================== */

function CropsTab({
  farms,
  farmId,
  onFarmChange,
  onAskDelete,
}: {
  farms: FarmWithDetails[];
  farmId: string;
  onFarmChange: (id: string) => void;
  onAskDelete: AskDelete;
}) {
  const { lang, t } = useI18n();
  const s = T[lang];
  const qc = useQueryClient();
  const [dlgOpen, setDlgOpen] = useState(false);
  const [cycling, setCycling] = useState<string | null>(null);
  const selected = farms.find((f) => f.id === farmId) ?? farms[0];
  const crops = [...(selected?.crops ?? [])].sort(
    (a, b) =>
      (b.createdAt ? new Date(b.createdAt).getTime() : 0) -
      (a.createdAt ? new Date(a.createdAt).getTime() : 0)
  );

  async function cycle(c: CropRecord) {
    const next = NEXT_STATUS[c.status] ?? "active";
    setCycling(c.id);
    try {
      await patch(`/api/crops/${c.id}`, { status: next });
      await qc.invalidateQueries({ queryKey: ["farms"] });
      toast.success(s.saved);
    } catch (e) {
      toast.error(errText(lang, e));
    } finally {
      setCycling(null);
    }
  }

  return (
    <div className="space-y-4">
      <TabHeader farms={farms} farmId={farmId} onFarmChange={onFarmChange} onAdd={() => setDlgOpen(true)} addLabel={s.addCrop} />

      {crops.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <Sprout className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden />
          <p className="font-medium text-base">{s.noCrops}</p>
          <p className="text-sm text-muted-foreground">{s.noCropsBody}</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {crops.map((c) => (
            <Card key={c.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold">{c.cropName}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  {c.variety && <p className="text-sm text-muted-foreground">{c.variety}</p>}
                  {c.sowingDate && (
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                      {fmtDate(c.sowingDate)}
                    </p>
                  )}
                  <p className="text-sm">
                    {c.expectedYield != null && <span>{num(c.expectedYield)} {s.quintal}</span>}
                    {c.expectedYield != null && c.expectedPrice != null && <span className="mx-1.5">·</span>}
                    {c.expectedPrice != null && (
                      <span className="inline-flex items-center font-medium">
                        <IndianRupee className="h-3.5 w-3.5" aria-hidden />
                        {num(c.expectedPrice, 0)}/{s.quintal}
                      </span>
                    )}
                  </p>
                  {c.notes && <p className="text-sm italic text-muted-foreground">{c.notes}</p>}
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-11 w-11"
                    onClick={() => cycle(c)}
                    disabled={cycling === c.id}
                    title={s.changeStatus}
                    aria-label={s.changeStatus}
                  >
                    {cycling === c.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <RefreshCcw className="h-4 w-4" aria-hidden />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-11 w-11 text-destructive hover:text-destructive"
                    onClick={() => onAskDelete("crop", c.id, c.cropName)}
                    aria-label={t("delete")}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <CropDialog
        open={dlgOpen}
        onOpenChange={setDlgOpen}
        farmId={selected?.id ?? ""}
      />
    </div>
  );
}

function CropDialog({ open, onOpenChange, farmId }: { open: boolean; onOpenChange: (v: boolean) => void; farmId: string }) {
  const { lang, t } = useI18n();
  const s = T[lang];
  const qc = useQueryClient();
  const [cropName, setCropName] = useState("");
  const [variety, setVariety] = useState("");
  const [status, setStatus] = useState<"planned" | "active" | "harvested">("planned");
  const [sowingDate, setSowingDate] = useState("");
  const [harvestDate, setHarvestDate] = useState("");
  const [expectedYield, setExpectedYield] = useState("");
  const [expectedPrice, setExpectedPrice] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCropName("");
      setVariety("");
      setStatus("planned");
      setSowingDate("");
      setHarvestDate("");
      setExpectedYield("");
      setExpectedPrice("");
      setNotes("");
      setFormError(null);
    }
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = cropName.trim();
    if (!name) {
      setFormError(s.eCropName);
      return;
    }
    setBusy(true);
    setFormError(null);
    const nOrNull = (v: string) => {
      const n = Number(v);
      return v !== "" && !Number.isNaN(n) ? n : undefined;
    };
    try {
      await post("/api/crops", {
        farmId,
        cropName: name,
        variety: variety.trim() || undefined,
        status,
        sowingDate: isoFromInput(sowingDate),
        harvestDate: isoFromInput(harvestDate),
        expectedYield: nOrNull(expectedYield),
        expectedPrice: nOrNull(expectedPrice),
        notes: notes.trim() || undefined,
      });
      await qc.invalidateQueries({ queryKey: ["farms"] });
      toast.success(s.saved);
      onOpenChange(false);
    } catch (err) {
      setFormError(errText(lang, err));
    } finally {
      setBusy(false);
    }
  }

  const statusKeys = ["planned", "active", "harvested"] as const;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">{s.addCrop}</DialogTitle>
          <DialogDescription className="text-sm">{s.noCropsBody}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="c-name" className="text-base">{s.cropName} *</Label>
            <Input
              id="c-name"
              list="common-crops"
              className="min-h-11 text-base"
              placeholder={s.cropNamePh}
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              autoComplete="off"
            />
            <datalist id="common-crops">
              {COMMON_CROPS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="c-variety" className="text-base">{s.variety}</Label>
              <Input
                id="c-variety"
                className="min-h-11 text-base"
                placeholder={s.varietyPh}
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-base">{s.status}</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as "planned" | "active" | "harvested")}>
                <SelectTrigger className="min-h-11 w-full text-base" aria-label={s.status}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusKeys.map((k) => (
                    <SelectItem key={k} value={k} className="text-base">{STATUS[lang][k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="c-sow" className="text-base">{s.sowingDate}</Label>
              <Input
                id="c-sow"
                type="date"
                className="min-h-11 text-base"
                value={sowingDate}
                onChange={(e) => setSowingDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-harv" className="text-base">{s.harvestDate}</Label>
              <Input
                id="c-harv"
                type="date"
                className="min-h-11 text-base"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="c-yield" className="text-base">{s.expectedYield}</Label>
              <Input
                id="c-yield"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.1"
                className="min-h-11 text-base"
                value={expectedYield}
                onChange={(e) => setExpectedYield(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-price" className="text-base">{s.expectedPrice}</Label>
              <Input
                id="c-price"
                type="number"
                inputMode="decimal"
                min="0"
                step="1"
                className="min-h-11 text-base"
                value={expectedPrice}
                onChange={(e) => setExpectedPrice(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c-notes" className="text-base">{s.notes}</Label>
            <Textarea
              id="c-notes"
              rows={2}
              className="text-base"
              placeholder={s.notesPh}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          {formError && (
            <Alert variant="destructive">
              <AlertDescription className="text-sm">{formError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter className="flex-row gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy} className="flex-1 min-h-11 text-base">
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={busy || !farmId} className="flex-1 min-h-11 text-base">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ============================== expenses tab ============================== */

function ExpensesTab({
  farms,
  farmId,
  onFarmChange,
  onAskDelete,
}: {
  farms: FarmWithDetails[];
  farmId: string;
  onFarmChange: (id: string) => void;
  onAskDelete: AskDelete;
}) {
  const { lang, t } = useI18n();
  const s = T[lang];
  const [dlgOpen, setDlgOpen] = useState(false);
  const selected = farms.find((f) => f.id === farmId) ?? farms[0];
  const season = seasonStart();
  const expenses = [...(selected?.expenses ?? [])].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const seasonTotal = expenses
    .filter((e) => new Date(e.date) >= season.start)
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const byCat = new Map<string, number>();
  for (const e of expenses) {
    const cat = e.category || "other";
    byCat.set(cat, (byCat.get(cat) ?? 0) + (Number(e.amount) || 0));
  }

  return (
    <div className="space-y-4">
      <TabHeader farms={farms} farmId={farmId} onFarmChange={onFarmChange} onAdd={() => setDlgOpen(true)} addLabel={s.addExpense} />

      <Card className="p-4">
        <p className="text-sm text-muted-foreground">
          {s.totalSeason} ({SEASON[lang][season.key]})
        </p>
        <p className="text-2xl font-bold text-primary">{inr(seasonTotal)}</p>
        {byCat.size > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {[...byCat.entries()].map(([cat, sum]) => {
              const Icon = EXP_ICON[cat] ?? MoreHorizontal;
              return (
                <Badge key={cat} variant="secondary" className="gap-1.5 px-2.5 py-1.5 text-sm">
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                  {EXPCAT[lang][cat as keyof typeof EXPCAT.en] ?? cat}: {inr(sum, true)}
                </Badge>
              );
            })}
          </div>
        )}
      </Card>

      {expenses.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <IndianRupee className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden />
          <p className="font-medium text-base">{s.noExpenses}</p>
          <p className="text-sm text-muted-foreground">{s.noExpensesBody}</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {expenses.map((e) => {
            const Icon = EXP_ICON[e.category] ?? MoreHorizontal;
            return (
              <Card key={e.id} className="p-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Icon className="h-5 w-5 text-primary" aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-medium">
                      {EXPCAT[lang][e.category as keyof typeof EXPCAT.en] ?? e.category}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {e.note ? `${e.note} · ` : ""}
                      {fmtDate(e.date)}
                    </p>
                  </div>
                  <span className="shrink-0 text-base font-bold">{inr(e.amount)}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 shrink-0 text-destructive hover:text-destructive"
                    onClick={() => onAskDelete("expense", e.id, EXPCAT[lang][e.category as keyof typeof EXPCAT.en] ?? e.category)}
                    aria-label={t("delete")}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ExpenseDialog open={dlgOpen} onOpenChange={setDlgOpen} farmId={selected?.id ?? ""} />
    </div>
  );
}

function ExpenseDialog({ open, onOpenChange, farmId }: { open: boolean; onOpenChange: (v: boolean) => void; farmId: string }) {
  const { lang, t } = useI18n();
  const s = T[lang];
  const qc = useQueryClient();
  const [category, setCategory] = useState("seed");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCategory("seed");
      setAmount("");
      setNote("");
      setDate(todayInput());
      setFormError(null);
    }
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(amount);
    if (!amount || Number.isNaN(amt) || amt <= 0) {
      setFormError(s.eAmount);
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      await post("/api/expenses", {
        farmId,
        category,
        amount: amt,
        note: note.trim() || undefined,
        date: isoFromInput(date),
      });
      await qc.invalidateQueries({ queryKey: ["farms"] });
      toast.success(s.saved);
      onOpenChange(false);
    } catch (err) {
      setFormError(errText(lang, err));
    } finally {
      setBusy(false);
    }
  }

  const catKeys = ["seed", "fertilizer", "pesticide", "labour", "irrigation", "transport", "equipment", "other"] as const;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">{s.addExpense}</DialogTitle>
          <DialogDescription className="text-sm">{s.noExpensesBody}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-base">{s.category}</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="min-h-11 w-full text-base" aria-label={s.category}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {catKeys.map((k) => {
                  const Icon = EXP_ICON[k] ?? MoreHorizontal;
                  return (
                    <SelectItem key={k} value={k} className="text-base">
                      <span className="inline-flex items-center gap-2">
                        <Icon className="h-4 w-4" aria-hidden />
                        {EXPCAT[lang][k]}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="e-amount" className="text-base">{s.amount} *</Label>
            <Input
              id="e-amount"
              type="number"
              inputMode="decimal"
              min="1"
              step="1"
              className="min-h-11 text-base"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="e-date" className="text-base">{s.expDate}</Label>
            <Input
              id="e-date"
              type="date"
              className="min-h-11 text-base"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="e-note" className="text-base">{s.note}</Label>
            <Input
              id="e-note"
              className="min-h-11 text-base"
              placeholder={s.notePh}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          {formError && (
            <Alert variant="destructive">
              <AlertDescription className="text-sm">{formError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter className="flex-row gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy} className="flex-1 min-h-11 text-base">
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={busy || !farmId} className="flex-1 min-h-11 text-base">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ============================== tasks tab ============================== */

function TasksTab({
  farms,
  farmId,
  onFarmChange,
  onAskDelete,
}: {
  farms: FarmWithDetails[];
  farmId: string;
  onFarmChange: (id: string) => void;
  onAskDelete: AskDelete;
}) {
  const { lang, t } = useI18n();
  const s = T[lang];
  const qc = useQueryClient();
  const [dlgOpen, setDlgOpen] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const selected = farms.find((f) => f.id === farmId) ?? farms[0];
  const todayStr = todayInput();
  const tasks = [...(selected?.tasks ?? [])].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const da = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
    const db = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
    return da - db;
  });

  function isOverdue(task: FarmTask): boolean {
    if (!task.dueDate || task.done) return false;
    return toInputDate(task.dueDate) < todayStr;
  }

  async function toggle(task: FarmTask, done: boolean) {
    setToggling(task.id);
    try {
      await patch(`/api/tasks/${task.id}`, { done });
      await qc.invalidateQueries({ queryKey: ["farms"] });
    } catch (e) {
      toast.error(errText(lang, e));
    } finally {
      setToggling(null);
    }
  }

  return (
    <div className="space-y-4">
      <TabHeader farms={farms} farmId={farmId} onFarmChange={onFarmChange} onAdd={() => setDlgOpen(true)} addLabel={s.addTask} />

      {tasks.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <AlarmClock className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden />
          <p className="font-medium text-base">{s.noTasks}</p>
          <p className="text-sm text-muted-foreground">{s.noTasksBody}</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => {
            const overdue = isOverdue(task);
            return (
              <Card key={task.id} className={cn("p-3", overdue && "border-destructive/50")}>
                <div className="flex items-start gap-3">
                  <Checkbox
                    checked={task.done}
                    onCheckedChange={(v) => toggle(task, v === true)}
                    disabled={toggling === task.id}
                    className="mt-1 h-6 w-6"
                    aria-label={task.title}
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className={cn("text-base font-medium leading-snug", task.done && "line-through text-muted-foreground")}>
                      {task.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {task.category && (
                        <Badge variant="secondary" className="text-xs">
                          {TASKCAT[lang][task.category as keyof typeof TASKCAT.en] ?? task.category}
                        </Badge>
                      )}
                      {task.dueDate && (
                        <span className={cn("inline-flex items-center gap-1 text-xs", overdue ? "font-medium text-destructive" : "text-muted-foreground")}>
                          {overdue && <AlarmClock className="h-3.5 w-3.5" aria-hidden />}
                          {fmtDate(task.dueDate)}
                          {overdue && ` · ${s.overdue}`}
                        </span>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 shrink-0 text-destructive hover:text-destructive"
                    onClick={() => onAskDelete("task", task.id, task.title)}
                    aria-label={t("delete")}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <TaskDialog open={dlgOpen} onOpenChange={setDlgOpen} farmId={selected?.id ?? ""} />
    </div>
  );
}

function TaskDialog({ open, onOpenChange, farmId }: { open: boolean; onOpenChange: (v: boolean) => void; farmId: string }) {
  const { lang, t } = useI18n();
  const s = T[lang];
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("general");
  const [dueDate, setDueDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTitle("");
      setCategory("general");
      setDueDate("");
      setFormError(null);
    }
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError(s.eTaskTitle);
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      await post("/api/tasks", {
        farmId,
        title: trimmed,
        category,
        dueDate: isoFromInput(dueDate),
      });
      await qc.invalidateQueries({ queryKey: ["farms"] });
      toast.success(s.saved);
      onOpenChange(false);
    } catch (err) {
      setFormError(errText(lang, err));
    } finally {
      setBusy(false);
    }
  }

  const catKeys = ["sowing", "irrigation", "fertilizer", "pest", "harvest", "general"] as const;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">{s.addTask}</DialogTitle>
          <DialogDescription className="text-sm">{s.noTasksBody}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="t-title" className="text-base">{s.taskTitle} *</Label>
            <Input
              id="t-title"
              className="min-h-11 text-base"
              placeholder={s.taskTitlePh}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-base">{s.category}</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="min-h-11 w-full text-base" aria-label={s.category}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {catKeys.map((k) => (
                  <SelectItem key={k} value={k} className="text-base">{TASKCAT[lang][k]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="t-due" className="text-base">{s.taskDue}</Label>
            <Input
              id="t-due"
              type="date"
              className="min-h-11 text-base"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          {formError && (
            <Alert variant="destructive">
              <AlertDescription className="text-sm">{formError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter className="flex-row gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy} className="flex-1 min-h-11 text-base">
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={busy || !farmId} className="flex-1 min-h-11 text-base">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ============================== health tab ============================== */

function HealthTab({ onAskDelete }: { onAskDelete: AskDelete }) {
  const { lang, t } = useI18n();
  const s = T[lang];
  const setView = useAppStore((st) => st.setView);
  const reportsQuery = useQuery({
    queryKey: ["reports"],
    queryFn: () => get<{ reports: DiseaseReport[] }>("/api/disease-reports"),
  });

  const reports = reportsQuery.data?.reports ?? [];

  if (reportsQuery.isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  if (reportsQuery.isError) {
    return (
      <Alert variant="destructive">
        <AlertDescription className="text-sm">{s.errorLoad}</AlertDescription>
      </Alert>
    );
  }

  if (reports.length === 0) {
    return (
      <Card className="p-8 text-center space-y-3">
        <ScanSearch className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden />
        <p className="font-medium text-base">{s.healthEmpty}</p>
        <p className="text-sm text-muted-foreground">{s.healthEmptyBody}</p>
        <Button onClick={() => setView("disease")} className="min-h-11 text-base">
          <Bug className="h-4 w-4" aria-hidden />
          {s.checkWithAI}
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {reports.map((r) => {
        const conf =
          typeof r.confidence === "number" && !Number.isNaN(r.confidence)
            ? r.confidence <= 1
              ? Math.round(r.confidence * 100)
              : Math.round(r.confidence)
            : null;
        const recs = parseRecs(r.recommendations);
        return (
          <Card key={r.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <p className="text-base font-bold">
                  {r.cropName} - {r.diagnosis}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {conf != null && <Badge variant="secondary" className="text-xs">{conf}%</Badge>}
                  <SeverityBadge severity={r.severity} />
                  <span className="text-xs text-muted-foreground">{fmtDate(r.createdAt)}</span>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 shrink-0 text-destructive hover:text-destructive"
                onClick={() => onAskDelete("report", r.id, r.cropName)}
                aria-label={t("delete")}
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
            </div>
            {r.imageData && (
              <img src={r.imageData} alt={r.diagnosis} className="mt-3 max-h-24 rounded-md border object-cover" />
            )}
            {(recs.list || recs.sections || recs.text) && (
              <Collapsible className="mt-2">
                <CollapsibleTrigger className="group inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-primary">
                  <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
                  {s.recommendations}
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-2 space-y-2 text-sm">
                  {recs.list && (
                    <ul className="list-disc space-y-1 pl-5">
                      {recs.list.map((item, i) => <li key={i}>{item}</li>)}
                    </ul>
                  )}
                  {recs.sections?.map((sec, i) => (
                    <div key={i}>
                      <p className="font-semibold">{sec.title}</p>
                      <ul className="list-disc space-y-1 pl-5">
                        {sec.items.map((item, j) => <li key={j}>{item}</li>)}
                      </ul>
                    </div>
                  ))}
                  {recs.text && <p>{recs.text}</p>}
                </CollapsibleContent>
              </Collapsible>
            )}
          </Card>
        );
      })}
    </div>
  );
}

/* ============================== main view ============================== */

export default function FarmView() {
  const { lang, t } = useI18n();
  const s = T[lang];
  const user = useAppStore((st) => st.user);
  const qc = useQueryClient();
  const [tab, setTab] = useState("overview");
  const [farmId, setFarmId] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editFarm, setEditFarm] = useState<FarmWithDetails | null>(null);
  const [confirm, setConfirm] = useState<{ kind: ConfirmKind; id: string; label: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const farmsQuery = useQuery({
    queryKey: ["farms"],
    queryFn: () => get<{ farms: FarmWithDetails[] }>("/api/farms"),
    enabled: !!user,
  });
  const farms = farmsQuery.data?.farms ?? [];
  const selected = farms.find((f) => f.id === farmId) ?? farms[0];
  const season = seasonStart();
  const pendingTasks = farms.reduce(
    (sum, f) => sum + f.tasks.filter((task) => !task.done).length,
    0
  );
  const askDelete: AskDelete = (kind, id, label) => setConfirm({ kind, id, label });

  async function doDelete() {
    if (!confirm) return;
    setDeleting(true);
    const paths: Record<ConfirmKind, string> = {
      farm: `/api/farms/${confirm.id}`,
      crop: `/api/crops/${confirm.id}`,
      expense: `/api/expenses/${confirm.id}`,
      task: `/api/tasks/${confirm.id}`,
      report: `/api/disease-reports/${confirm.id}`,
    };
    try {
      await del(paths[confirm.kind]);
      await qc.invalidateQueries({ queryKey: confirm.kind === "report" ? ["reports"] : ["farms"] });
      toast.success(s.deleted);
    } catch (e) {
      toast.error(errText(lang, e));
    } finally {
      setDeleting(false);
      setConfirm(null);
    }
  }

  /* ---------- guest ---------- */
  if (!user) {
    return (
      <div className="space-y-4 p-4">
        <Card className="space-y-3 p-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Sprout className="h-8 w-8 text-primary" aria-hidden />
          </div>
          <h2 className="text-xl font-bold">{s.guestTitle}</h2>
          <p className="text-base text-muted-foreground">{s.guestBody}</p>
        </Card>
        <Card className="p-6">
          <AuthCard onSuccess={() => farmsQuery.refetch()} />
        </Card>
      </div>
    );
  }

  /* ---------- loading ---------- */
  if (farmsQuery.isLoading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  /* ---------- error ---------- */
  if (farmsQuery.isError) {
    return (
      <div className="space-y-4 p-4">
        <Alert variant="destructive">
          <AlertDescription className="text-base">{s.errorLoad}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => farmsQuery.refetch()} className="w-full min-h-11 text-base">
          {t("retry")}
        </Button>
      </div>
    );
  }

  const confirmTitle = confirm
    ? confirm.kind === "farm"
      ? s.delFarmTitle
      : confirm.kind === "crop"
        ? s.delCropTitle
        : confirm.kind === "expense"
          ? s.delExpenseTitle
          : confirm.kind === "task"
            ? s.delTaskTitle
            : s.delReportTitle
    : "";

  return (
    <div className="space-y-4 p-4">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid h-11 w-full grid-cols-5">
          <TabsTrigger value="overview" className="px-1 text-xs sm:text-sm">{s.tabOverview}</TabsTrigger>
          <TabsTrigger value="crops" className="px-1 text-xs sm:text-sm">{s.tabCrops}</TabsTrigger>
          <TabsTrigger value="expenses" className="px-1 text-xs sm:text-sm">{s.tabExpenses}</TabsTrigger>
          <TabsTrigger value="tasks" className="px-1 text-xs sm:text-sm">
            {s.tabTasks}
            {pendingTasks > 0 && <span className="ml-1 font-bold">({pendingTasks})</span>}
          </TabsTrigger>
          <TabsTrigger value="health" className="px-1 text-xs sm:text-sm">{s.tabHealth}</TabsTrigger>
        </TabsList>

        {/* ---------- OVERVIEW ---------- */}
        <TabsContent value="overview" className="space-y-4">
          <Button onClick={() => setAddOpen(true)} className="w-full min-h-12 text-base">
            <Plus className="h-5 w-5" aria-hidden />
            {s.addFarm}
          </Button>

          {farms.length === 0 ? (
            <Card className="space-y-3 p-8 text-center">
              <MapPin className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden />
              <p className="text-base font-medium">{s.noFarms}</p>
              <p className="text-sm text-muted-foreground">{s.noFarmsBody}</p>
            </Card>
          ) : (
            farms.map((farm) => {
              const activeCrops = farm.crops.filter((c) => c.status === "active").length;
              const seasonSpend = farm.expenses
                .filter((e) => new Date(e.date) >= season.start)
                .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
              const pending = farm.tasks.filter((task) => !task.done).length;
              const loc = [farm.village, farm.district].filter(Boolean).join(", ");
              return (
                <Card key={farm.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-bold leading-snug">{farm.name}</h3>
                    <div className="flex shrink-0 gap-1.5">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-11 w-11"
                        onClick={() => setEditFarm(farm)}
                        aria-label={t("edit")}
                        title={t("edit")}
                      >
                        <Pencil className="h-4 w-4" aria-hidden />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-11 w-11 text-destructive hover:text-destructive"
                        onClick={() => setConfirm({ kind: "farm", id: farm.id, label: farm.name })}
                        aria-label={t("delete")}
                        title={t("delete")}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                    {loc && (
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                        {loc}
                      </p>
                    )}
                    <p className="flex items-center gap-1.5">
                      <Ruler className="h-4 w-4 shrink-0" aria-hidden />
                      {num(farm.landArea)} {UNIT[lang][farm.areaUnit as keyof typeof UNIT.en] ?? farm.areaUnit}
                    </p>
                    {farm.soilType && (
                      <p className="flex items-center gap-1.5">
                        <Layers className="h-4 w-4 shrink-0" aria-hidden />
                        {SOIL[lang][farm.soilType as keyof typeof SOIL.en] ?? farm.soilType}
                      </p>
                    )}
                    {farm.irrigation && (
                      <p className="flex items-center gap-1.5">
                        <Droplet className="h-4 w-4 shrink-0" aria-hidden />
                        {IRRIGATION[lang][farm.irrigation as keyof typeof IRRIGATION.en] ?? farm.irrigation}
                      </p>
                    )}
                  </div>
                  {farm.soilPh != null && (
                    <Badge variant="secondary" className="mt-2 text-xs">
                      pH {num(farm.soilPh)}
                    </Badge>
                  )}
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <div className="rounded-lg bg-muted p-2 text-center">
                      <p className="text-lg font-bold text-primary">{activeCrops}</p>
                      <p className="text-[10px] leading-tight text-muted-foreground">{s.statCrops}</p>
                    </div>
                    <div className="rounded-lg bg-muted p-2 text-center">
                      <p className="text-lg font-bold text-primary">{inr(seasonSpend, true)}</p>
                      <p className="text-[10px] leading-tight text-muted-foreground">{s.statExpenses}</p>
                    </div>
                    <div className="rounded-lg bg-muted p-2 text-center">
                      <p className="text-lg font-bold text-primary">{pending}</p>
                      <p className="text-[10px] leading-tight text-muted-foreground">{s.statTasks}</p>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </TabsContent>

        {/* ---------- CROPS ---------- */}
        <TabsContent value="crops">
          <CropsTab farms={farms} farmId={selected?.id ?? ""} onFarmChange={setFarmId} onAskDelete={askDelete} />
        </TabsContent>

        {/* ---------- EXPENSES ---------- */}
        <TabsContent value="expenses">
          <ExpensesTab farms={farms} farmId={selected?.id ?? ""} onFarmChange={setFarmId} onAskDelete={askDelete} />
        </TabsContent>

        {/* ---------- TASKS ---------- */}
        <TabsContent value="tasks">
          <TasksTab farms={farms} farmId={selected?.id ?? ""} onFarmChange={setFarmId} onAskDelete={askDelete} />
        </TabsContent>

        {/* ---------- HEALTH ---------- */}
        <TabsContent value="health">
          <HealthTab onAskDelete={askDelete} />
        </TabsContent>
      </Tabs>

      {/* add / edit farm dialog */}
      <FarmFormDialog open={addOpen} onOpenChange={setAddOpen} farm={null} />
      <FarmFormDialog open={!!editFarm} onOpenChange={(v) => !v && setEditFarm(null)} farm={editFarm} />

      {/* shared delete confirmation */}
      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg">{confirmTitle}</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              {confirm?.label}
              <br />
              {s.delBody}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2">
            <AlertDialogCancel disabled={deleting} className="flex-1 min-h-11 text-base">
              {t("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                doDelete();
              }}
              className="flex-1 min-h-11 bg-destructive text-base text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
