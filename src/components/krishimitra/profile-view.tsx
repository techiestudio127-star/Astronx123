"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import {
  Check, CheckCircle2, Download, Globe, Info, Languages, Loader2, LogOut,
  MapPin, Monitor, Moon, Plus, ShieldCheck, Sun, Trash2, WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useAppStore, type Lang } from "@/lib/stores";
import { get, post, del, ApiError } from "@/lib/api-client";
import { getInstallPrompt, clearInstallPrompt, type KmInstallEvent } from "@/components/krishimitra/providers";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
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
import { AuthCard } from "./auth-card";
import { KARNATAKA_DISTRICTS } from "@/lib/karnataka";

/* ============================== types ============================== */

interface SavedMarket {
  id: string;
  farmerId: string;
  name: string;
  district: string;
  address?: string | null;
  createdAt?: string;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const ERR = {
  kn: { network: "ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಇಲ್ಲ", generic: "ಏನೋ ತಪ್ಪಾಗಿದೆ - ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ" },
  hi: { network: "इंटरनेट कनेक्शन नहीं है", generic: "कुछ गड़बड़ हो गई - फिर कोशिश करें" },
  en: { network: "No internet connection", generic: "Something went wrong - try again" },
} as const;

function errText(lang: Lang, e: unknown): string {
  const msg = e instanceof ApiError ? e.message : "";
  if (msg === "network_error") return ERR[lang].network;
  return ERR[lang].generic;
}

/* ============================== text ============================== */

const T = {
  kn: {
    // guest
    benefitsTitle: "ಲಾಗಿನ್ ಮಾಡಿದರೆ ಸಿಗುವದು",
    benefit1: "ನಿಮ್ಮ ಹೊಲ, ಬೆಳೆ ಮತ್ತು ಖರ್ಚುಗಳನ್ನು ಉಳಿಸಿ",
    benefit2: "AI ಸಲಹೆ ಮತ್ತು ರೋಗ ವರದಿಗಳ ಪೂರ್ಣ ಇತಿಹಾಸ",
    benefit3: "ನೆಚ್ಚಿನ ಮಾರುಕಟ್ಟೆಗಳನ್ನು ಉಳಿಸಿ - ಬೇಗ ಬೆಲೆ ನೋಡಿ",
    // profile card
    farmer: "ರೈತ",
    // preferences
    prefsTitle: "ಆದ್ಯತೆಗಳು",
    langLabel: "ಭಾಷೆ",
    themeLabel: "ಥೀಮ್",
    light: "ಹಗಲು",
    dark: "ರಾತ್ರಿ",
    system: "ಸಾಧನ",
    // install
    installTitle: "ಫೋನ್‌ನಲ್ಲಿ ಆ್ಯಪ್ ಅಳವಡಿಸಿ",
    installBtn: "ಆ್ಯಪ್ ಅಳವಡಿಸಿ",
    installHint: "ಒಂದು ಒತ್ತುವಿಕೆಯಲ್ಲೇ ಬ್ರೌಸರ್ ಅಳವಡಿಸುವ ಪೆಟ್ಟಿಗೆ ತೆರೆಯುತ್ತದೆ - ದೃಢೀಕರಿಸಿದರೆ ಆ್ಯಪ್ ಅಳವಡಿಯುತ್ತದೆ.",
    newTabHint: "ಆ್ಯಪ್ ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯಲಾಗಿದೆ - ಅಲ್ಲಿ 'ಅಳವಡಿಸಿ' ಒತ್ತಿರಾ.",
    installed: "ಆ್ಯಪ್ ಅಳವಡಿಸಲಾಗಿದೆ",
    installDialog: "KrishiMitra AI ಅಳವಡಿಸಿ",
    stepByStep: "ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಹೇಗೆ ಅಳವಡಿಸುವುದು",
    yourPlatform: "ಈ ಸಾಧನದಲ್ಲಿ",
    installNow: "ಆ್ಯಪ್ ಅಳವಡಿಸಿ",
    iosSteps:
      "1. ಈ ಆ್ಯಪ್ ಅನ್ನು Safari ನಲ್ಲಿ ತೆರೆಯಿರಿ. 2. ಹಂಚಿಕೆ (Share) ಬಟನ್ ಒತ್ತಿರಿ. 3. ಕೆಳಗೆ ಸ್ಕ್ರಾಲ್ ಮಾಡಿ 'ಮುಖಪುಟದ ತೆರೆಗೆ ಸೇರಿಸಿ' ಒತ್ತಿರಿ. 4. 'ಸೇರಿಸು' ಒತ್ತಿದರೆ ಆ್ಯಪ್ ಸಾಮಾನ್ಯ ಆ್ಯಪ್‌ನಂತೆ ಅಳವಡಿಯುತ್ತದೆ.",
    androidSteps:
      "1. Chrome ನ ಮೂರು ಹಂತದ ಮೆನು ಒತ್ತಿರಿ. 2. 'ಆ್ಯಪ್ ಅಳವಡಿಸಿ' ಅಥವಾ 'ಮುಖಪುಟದ ತೆರೆಗೆ ಸೇರಿಸಿ' ಒತ್ತಿರಿ. 3. ದೃಢೀಕರಿಸಿದರೆ ಆ್ಯಪ್ ಅಳವಡಿಯುತ್ತದೆ.",
    desktopSteps:
      "1. Chrome/Edge ನಲ್ಲಿ ವಿಳಾಸ ಪಟ್ಟಿಯ ಬಲಭಾಗದಲ್ಲಿ ಅಳವಡಿಸುವ ಚಿಹ್ನೆ ನೋಡಿರಿ. 2. ಅದನ್ನು ಒತ್ತಿ 'ಅಳವಡಿಸಿ' ಆಯ್ಕೆ ಮಾಡಿರಿ. 3. ಆ್ಯಪ್ ತನ್ನದೇ ಆದ ಕಿಟಕಿಯಲ್ಲಿ ತೆರೆಯುತ್ತದೆ.",
    autoPrompt: "ಸೂಚನೆ: ಬೆಂಬಲವಿರುವ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಅಳವಡಿಸುವ ಪ್ರಶ್ನೆ ತಾನಾಗಿಯೇ ಕಾಣಿಸುತ್ತದೆ - ಆಗ 'ಅಳವಡಿಸಿ' ಒತ್ತಿರಿ.",
    closeHint: "ಮುಚ್ಚಿ",
    // markets
    marketsTitle: "ಉಳಿಸಿದ ಮಾರುಕಟ್ಟೆಗಳು",
    marketsEmpty: "ನೀವು ಮಾರಾಟ ಮಾಡುವ ಮಾರುಕಟ್ಟೆಗಳನ್ನು ಉಳಿಸಿ - ಬೇಗ ಪ್ರವೇಶಕ್ಕೆ",
    addMarket: "ಪ್ರಸ್ತುತ ಮಾರುಕಟ್ಟೆ ಉಳಿಸಿ",
    marketName: "ಮಾರುಕಟ್ಟೆಯ ಹೆಸರು",
    marketNamePh: "ಉದಾ: ಮಂಡ್ಯ APMC",
    marketDistrict: "ಜಿಲ್ಲೆ",
    marketDistrictPh: "ಜಿಲ್ಲೆ ಆಯ್ಕೆ ಮಾಡಿ",
    marketAddress: "ವಿಳಾಸ (ಐಚ್ಛಿಕ)",
    marketAddressPh: "ಉದಾ: ಮಂಡ್ಯ ಮಾರುಕಟ್ಟೆ ಆವರಣ",
    delMarketTitle: "ಮಾರುಕಟ್ಟೆಯನ್ನು ಅಳಿಸಬೇಕೆ?",
    delBody: "ಇದನ್ನು ಹಿಂಪಡೆಯಲಾಗುವುದಿಲ್ಲ.",
    saved: "ಉಳಿಸಲಾಗಿದೆ",
    deleted: "ಅಳಿಸಲಾಗಿದೆ",
    eMarketName: "ಮಾರುಕಟ್ಟೆಯ ಹೆಸರು ನಮೂದಿಸಿ",
    // offline
    offlineTitle: "ಆಫ್‌ಲೈನ್ ಬಳಕೆ",
    offlineOk: "ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
    offlineOk1: "ಉಳಿಸಿದ ಹೊಲದ ಮಾಹಿತಿ",
    offlineOk2: "ಕೊನೆಯ AI ಫಲಿತಾಂಶಗಳು",
    offlineOk3: "ಹಿಂದೆ ತೆರೆದ ಪುಟಗಳು",
    offlineNo: "ಇಂಟರ್ನೆಟ್ ಬೇಕು",
    offlineNo1: "ನೇರ ಹವಾಮಾನ",
    offlineNo2: "AI ಸಲಹೆ",
    offlineNo3: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು",
    // about
    aboutTitle: "ಆ್ಯಪ್ ಬಗ್ಗೆ",
    version: "KrishiMitra AI v1.0",
    vision: "ಕರ್ನಾಟಕದ ಪ್ರತಿಯೊಬ್ಬ ರೈತರಿಗಾಗಿ - ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಸರಳ ತಂತ್ರಜ್ಞಾನ.",
    // logout
    logoutBtn: "ಲಾಗ್‌ಔಟ್",
    logoutTitle: "ಲಾಗ್‌ಔಟ್ ಮಾಡಬೇಕೆ?",
    logoutBody: "ನಿಮ್ಮ ಮಾಹಿತಿ ಸಾಧನದಲ್ಲಿ ಉಳಿಯುತ್ತದೆ.",
    loggedOut: "ಲಾಗ್‌ಔಟ್ ಆಯಿತು",
    errorLoad: "ಮಾಹಿತಿ ಲೋಡ್ ಆಗಲಿಲ್ಲ",
  },
  hi: {
    benefitsTitle: "लॉगिन के फ़ायदे",
    benefit1: "अपने खेत, फसलें और खर्चे सेव करें",
    benefit2: "AI सलाह और रोग रिपोर्ट का पूरा इतिहास",
    benefit3: "पसंदीदा मंडियां सेव करें - जल्दी भाव देखें",
    farmer: "किसान",
    prefsTitle: "प्राथमिकताएं",
    langLabel: "भाषा",
    themeLabel: "थीम",
    light: "लाइट",
    dark: "डार्क",
    system: "सिस्टम",
    installTitle: "फोन पर ऐप इंस्टॉल करें",
    installBtn: "ऐप इंस्टॉल करें",
    installHint: "एक टैप में ब्राउज़र इंस्टॉल डायलॉग खुलता है - कन्फर्म करें और ऐप इंस्टॉल हो जाएगा.",
    newTabHint: "ऐप नए टैब में खुल गया - वहां 'इंस्टॉल करें' दबाएं.",
    installed: "ऐप इंस्टॉल हो गया",
    installDialog: "KrishiMitra AI इंस्टॉल करें",
    stepByStep: "अपने डिवाइस पर कैसे इंस्टॉल करें",
    yourPlatform: "इस डिवाइस पर",
    installNow: "ऐप इंस्टॉल करें",
    iosSteps:
      "1. यह ऐप Safari में खोलें. 2. शेयर बटन (तीर वाला वर्ग) दबाएं. 3. नीचे स्क्रॉल कर 'होम स्क्रीन पर जोड़ें' दबाएं. 4. 'जोड़ें' दबाएं - ऐप इंस्टॉल हो जाएगा.",
    androidSteps:
      "1. Chrome का तीन-बिंदु मेनू खोलें. 2. 'ऐप इंस्टॉल करें' या 'होम स्क्रीन पर जोड़ें' दबाएं. 3. पुष्टि करें - ऐप इंस्टॉल हो जाएगा.",
    desktopSteps:
      "1. Chrome/Edge में एड्रेस बार के दाईं ओर इंस्टॉल आइकन देखें. 2. उसे दबाकर 'इंस्टॉल करें' चुनें. 3. ऐप अपनी अलग विंडो में खुलेगा.",
    autoPrompt: "सुझाव: सपोर्ट वाले ब्राउज़र में इंस्टॉल प्रॉम्प्ट अपने आप आता है - तब 'इंस्टॉल करें' दबाएं.",
    closeHint: "बंद करें",
    marketsTitle: "सेव की गई मंडियां",
    marketsEmpty: "जिन मंडियों में बेचते हैं उन्हें सेव करें - जल्दी पहुंच के लिए",
    addMarket: "मंडी सेव करें",
    marketName: "मंडी का नाम",
    marketNamePh: "जैसे: मंड्या APMC",
    marketDistrict: "जिला",
    marketDistrictPh: "जिला चुनें",
    marketAddress: "पता (वैकल्पिक)",
    marketAddressPh: "जैसे: मंड्या मार्केट यार्ड",
    delMarketTitle: "मंडी हटाएं?",
    delBody: "इसे वापस नहीं किया जा सकता।",
    saved: "सेव हो गया",
    deleted: "हटा दिया गया",
    eMarketName: "मंडी का नाम डालें",
    offlineTitle: "ऑफ़लाइन उपयोग",
    offlineOk: "ऑफ़लाइन में काम करता है",
    offlineOk1: "सेव की गई खेत की जानकारी",
    offlineOk2: "पिछले AI परिणाम",
    offlineOk3: "पहले खोले गए पेज",
    offlineNo: "इंटरनेट चाहिए",
    offlineNo1: "लाइव मौसम",
    offlineNo2: "AI सलाह",
    offlineNo3: "बाज़ार भाव",
    aboutTitle: "ऐप के बारे में",
    version: "KrishiMitra AI v1.0",
    vision: "कर्नाटक के हर किसान के लिए - आपकी भाषा में सरल तकनीक।",
    logoutBtn: "लॉगआउट",
    logoutTitle: "लॉगआउट करें?",
    logoutBody: "आपकी जानकारी डिवाइस पर रहेगी।",
    loggedOut: "लॉगआउट हो गया",
    errorLoad: "जानकारी लोड नहीं हुई",
  },
  en: {
    benefitsTitle: "What login unlocks",
    benefit1: "Save your farms, crops and expenses",
    benefit2: "Full history of AI advice and disease reports",
    benefit3: "Save favourite markets for quick price checks",
    farmer: "Farmer",
    prefsTitle: "Preferences",
    langLabel: "Language",
    themeLabel: "Theme",
    light: "Light",
    dark: "Dark",
    system: "System",
    installTitle: "Install app on phone",
    installBtn: "Install app",
    installHint: "One tap opens the browser install dialog - confirm and the app installs.",
    newTabHint: "App opened in a new tab - tap Install there.",
    installed: "App installed",
    installDialog: "Install KrishiMitra AI",
    stepByStep: "How to install on your device",
    yourPlatform: "On this device",
    installNow: "Install app",
    iosSteps:
      "1. Open this app in Safari. 2. Tap the Share button (square with arrow). 3. Scroll and tap 'Add to Home Screen'. 4. Tap 'Add' - the app installs like a normal app.",
    androidSteps:
      "1. Tap the three-dot menu in Chrome. 2. Tap 'Install app' or 'Add to Home screen'. 3. Confirm - the app installs.",
    desktopSteps:
      "1. In Chrome/Edge look for the install icon in the address bar (right side). 2. Click it and choose 'Install'. 3. The app opens in its own window.",
    autoPrompt: "Tip: in a supported browser the install prompt appears by itself - then just tap Install.",
    closeHint: "Close",
    marketsTitle: "Saved markets",
    marketsEmpty: "Save markets you sell at for quick access",
    addMarket: "Save market",
    marketName: "Market name",
    marketNamePh: "e.g. Mandya APMC",
    marketDistrict: "District",
    marketDistrictPh: "Select district",
    marketAddress: "Address (optional)",
    marketAddressPh: "e.g. Mandya Market Yard",
    delMarketTitle: "Delete market?",
    delBody: "This cannot be undone.",
    saved: "Saved",
    deleted: "Deleted",
    eMarketName: "Enter market name",
    offlineTitle: "Offline use",
    offlineOk: "Works offline",
    offlineOk1: "Your saved farm info",
    offlineOk2: "Last AI results",
    offlineOk3: "Pages you opened before",
    offlineNo: "Needs internet",
    offlineNo1: "Live weather",
    offlineNo2: "AI advice",
    offlineNo3: "Market prices",
    aboutTitle: "About this app",
    version: "KrishiMitra AI v1.0",
    vision: "Built for every farmer in Karnataka - simple technology in your language.",
    logoutBtn: "Logout",
    logoutTitle: "Logout?",
    logoutBody: "Your data stays on this device.",
    loggedOut: "Logged out",
    errorLoad: "Could not load data",
  },
} as const;

/* ============================== helpers ============================== */

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `+91 XXXXXX${digits.slice(-4)}`;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/* ============================== small pieces ============================== */

function LangPills() {
  const { lang } = useI18n();
  const setLang = useAppStore((s) => s.setLang);
  const pills: { code: Lang; native: string }[] = [
    { code: "kn", native: "ಕನ್ನಡ" },
    { code: "hi", native: "हिंदी" },
    { code: "en", native: "English" },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {pills.map((p) => (
        <button
          key={p.code}
          type="button"
          onClick={() => setLang(p.code)}
          className={cn(
            "min-h-12 rounded-lg border-2 text-base font-medium transition-colors",
            lang === p.code
              ? "border-primary bg-primary/10 text-primary"
              : "border-border text-muted-foreground"
          )}
        >
          {p.native}
        </button>
      ))}
    </div>
  );
}

function ThemeButtons() {
  const { theme, setTheme } = useTheme();
  const { lang } = useI18n();
  const s = T[lang];
  const options: { value: string; label: string; icon: React.ElementType }[] = [
    { value: "light", label: s.light, icon: Sun },
    { value: "dark", label: s.dark, icon: Moon },
    { value: "system", label: s.system, icon: Monitor },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => setTheme(o.value)}
          className={cn(
            "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg border-2 text-sm font-medium transition-colors",
            theme === o.value
              ? "border-primary bg-primary/10 text-primary"
              : "border-border text-muted-foreground"
          )}
        >
          <o.icon className="h-5 w-5" aria-hidden />
          {o.label}
        </button>
      ))}
    </div>
  );
}

type InstallPlatform = "ios" | "android" | "desktop";

function detectPlatform(): InstallPlatform {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua) && !("MSStream" in window)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "desktop";
}

/** True when the app runs inside a preview/sandboxed iframe. Browsers block
 *  install prompts from cross-origin iframes, so the direct native dialog
 *  cannot fire there - we reopen the app in its own top-level tab instead. */
function isInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true; // cross-origin frame access threw -> we are framed
  }
}

/** Resolve quickly with the captured one-shot install event. `beforeinstallprompt`
 *  normally fires long before the user reaches this card (it is captured globally
 *  at startup), but on a very fresh load it can arrive late - wait briefly for it
 *  instead of instantly showing instructions. Kept well inside the ~5s transient
 *  user-activation window so ev.prompt() still counts as a user gesture. */
function waitForInstallPrompt(ms: number): Promise<KmInstallEvent | null> {
  const existing = getInstallPrompt();
  if (existing) return Promise.resolve(existing);
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      window.removeEventListener("km-install-available", onAvailable);
      resolve(getInstallPrompt());
    };
    const onAvailable = () => done();
    const timer = window.setTimeout(done, ms);
    window.addEventListener("km-install-available", onAvailable);
  });
}

/* "1. Do this. 2. Do that." -> ["Do this.", "Do that."] */
function splitSteps(raw: string): string[] {
  return raw
    .split(/\s*\d+\.\s*/)
    .map((step) => step.trim())
    .filter(Boolean);
}

function InstallCard() {
  const { lang } = useI18n();
  const s = T[lang];
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [dlgOpen, setDlgOpen] = useState(false);
  const [waiting, setWaiting] = useState(false);
  // Lazy initializer: SSR-safe (detectPlatform returns "desktop" without a
  // navigator) and never re-renders - the platform cannot change mid-session.
  const [platform] = useState<InstallPlatform>(() => detectPlatform());

  useEffect(() => {
    const syncPrompt = () => setPromptEvent(getInstallPrompt());
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    // Standalone = the app is already installed (Android/desktop display-mode,
    // or the iOS-only "standalone" navigator flag once added to home screen).
    const mq = window.matchMedia("(display-mode: standalone)");
    const iosStandalone =
      "standalone" in navigator &&
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const sync = () => setInstalled(mq.matches || iosStandalone);
    sync();
    syncPrompt();
    mq.addEventListener?.("change", sync);
    // The one-shot beforeinstallprompt event is captured globally at app
    // startup (providers.tsx); this card just mirrors its current state, so
    // the native dialog still works even when the event fired before this
    // view was ever opened.
    window.addEventListener("km-install-available", syncPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      mq.removeEventListener?.("change", sync);
      window.removeEventListener("km-install-available", syncPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function fallbackInstall() {
    // No native event. If we are inside a preview/sandbox iframe the browser
    // blocks install prompts entirely - reopen the app in its own top-level
    // tab with ONE tap, where the native install dialog is available.
    if (isInIframe()) {
      try {
        window.open(window.location.href, "_blank");
        toast(s.newTabHint);
      } catch {
        /* popup blocked - fall through to instructions */
        setDlgOpen(true);
      }
      return;
    }
    // iOS Safari (and rare unsupported browsers) cannot install
    // programmatically - the short device steps are the only option there.
    setDlgOpen(true);
  }

  async function install() {
    // DIRECT PATH: the one-shot beforeinstallprompt event is captured globally
    // at app startup (providers.tsx). Tap -> native install dialog immediately.
    let ev = promptEvent ?? getInstallPrompt();
    if (!ev) {
      // Event has not fired yet (very fresh load) - wait a moment for it.
      setWaiting(true);
      try {
        ev = (await waitForInstallPrompt(1500)) as BeforeInstallPromptEvent | null;
      } catch {
        ev = null;
      }
      setWaiting(false);
    }
    if (ev) {
      try {
        await ev.prompt(); // native bottom-sheet / dialog opens right away
        const choice = await ev.userChoice;
        if (choice.outcome === "accepted") {
          setInstalled(true);
          setPromptEvent(null);
          clearInstallPrompt();
        }
        // dismissed -> KEEP the event so the next tap re-opens the dialog
      } catch {
        // event went stale (used elsewhere / page state changed) - forget it
        setPromptEvent(null);
        clearInstallPrompt();
        fallbackInstall();
      }
      return;
    }
    fallbackInstall();
  }

  const steps = splitSteps(
    platform === "ios" ? s.iosSteps : platform === "android" ? s.androidSteps : s.desktopSteps
  );

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
            {installed ? (
              <Check className="h-5 w-5 text-green-600" aria-hidden />
            ) : (
              <Download className="h-5 w-5 text-primary" aria-hidden />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold">{s.installTitle}</p>
            {installed ? (
              <p className="flex items-center gap-1 text-sm text-green-700 dark:text-green-400">
                <Check className="h-4 w-4" aria-hidden />
                {s.installed}
              </p>
            ) : (
              <>
                <Button onClick={install} size="sm" disabled={waiting} className="mt-1.5 min-h-11 text-sm">
                  {waiting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Download className="h-4 w-4" aria-hidden />
                  )}
                  {s.installNow}
                </Button>
                <p className="mt-1 text-xs text-muted-foreground">{s.installHint}</p>
              </>
            )}
          </div>
        </div>
      </CardContent>

      <Dialog open={dlgOpen} onOpenChange={setDlgOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-lg">{s.installDialog}</DialogTitle>
            <DialogDescription className="text-sm">{s.stepByStep}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm font-medium">
              {s.yourPlatform}:{" "}
              <span className="font-semibold text-primary">
                {platform === "ios" ? "iOS" : platform === "android" ? "Android" : "Desktop"}
              </span>
            </p>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="text-xs text-muted-foreground">{s.autoPrompt}</p>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setDlgOpen(false)}
              className="flex-1 min-h-11 text-base"
            >
              {s.closeHint}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

/* ============================== saved markets ============================== */

function SavedMarketsCard() {
  const { lang, t } = useI18n();
  const s = T[lang];
  const qc = useQueryClient();
  const [dlgOpen, setDlgOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [district, setDistrict] = useState("");
  const [address, setAddress] = useState("");

  const marketsQuery = useQuery({
    queryKey: ["saved-markets"],
    queryFn: () => get<{ markets: SavedMarket[] }>("/api/saved-markets"),
  });
  const markets = marketsQuery.data?.markets ?? [];

  useEffect(() => {
    if (dlgOpen) {
      setName("");
      setDistrict("");
      setAddress("");
      setFormError(null);
    }
  }, [dlgOpen]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError(s.eMarketName);
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      await post("/api/saved-markets", {
        name: trimmed,
        district: district || undefined,
        address: address.trim() || undefined,
      });
      await qc.invalidateQueries({ queryKey: ["saved-markets"] });
      toast.success(s.saved);
      setDlgOpen(false);
    } catch (err) {
      setFormError(errText(lang, err));
    } finally {
      setBusy(false);
    }
  }

  async function doDelete() {
    if (!confirmId) return;
    setDeleting(true);
    try {
      await del(`/api/saved-markets/${confirmId.id}`);
      await qc.invalidateQueries({ queryKey: ["saved-markets"] });
      toast.success(s.deleted);
    } catch (err) {
      toast.error(errText(lang, err));
    } finally {
      setDeleting(false);
      setConfirmId(null);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-base font-semibold">
            <MapPin className="h-5 w-5 text-primary" aria-hidden />
            {s.marketsTitle}
          </p>
          <Button onClick={() => setDlgOpen(true)} size="sm" className="min-h-11 text-sm">
            <Plus className="h-4 w-4" aria-hidden />
            {s.addMarket}
          </Button>
        </div>

        {marketsQuery.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : marketsQuery.isError ? (
          <Alert variant="destructive">
            <AlertDescription className="text-sm">{s.errorLoad}</AlertDescription>
          </Alert>
        ) : markets.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">{s.marketsEmpty}</p>
        ) : (
          <div className="space-y-2">
            {markets.map((m) => (
              <div key={m.id} className="flex items-center gap-2 rounded-lg border p-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-base font-medium">{m.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[m.district, m.address].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 shrink-0 text-destructive hover:text-destructive"
                  onClick={() => setConfirmId({ id: m.id, name: m.name })}
                  aria-label={t("delete")}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={dlgOpen} onOpenChange={setDlgOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-lg">{s.addMarket}</DialogTitle>
            <DialogDescription className="text-sm">{s.marketsEmpty}</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="m-name" className="text-base">{s.marketName} *</Label>
              <Input
                id="m-name"
                className="min-h-11 text-base"
                placeholder={s.marketNamePh}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-base">{s.marketDistrict}</Label>
              <Select value={district} onValueChange={setDistrict}>
                <SelectTrigger className="min-h-11 w-full text-base" aria-label={s.marketDistrict}>
                  <SelectValue placeholder={s.marketDistrictPh} />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {KARNATAKA_DISTRICTS.map((d) => (
                    <SelectItem key={d} value={d} className="text-base">{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="m-addr" className="text-base">{s.marketAddress}</Label>
              <Input
                id="m-addr"
                className="min-h-11 text-base"
                placeholder={s.marketAddressPh}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            {formError && (
              <Alert variant="destructive">
                <AlertDescription className="text-sm">{formError}</AlertDescription>
              </Alert>
            )}
            <DialogFooter className="flex-row gap-2">
              <Button type="button" variant="outline" onClick={() => setDlgOpen(false)} disabled={busy} className="flex-1 min-h-11 text-base">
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

      <AlertDialog open={!!confirmId} onOpenChange={(o) => !o && setConfirmId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg">{s.delMarketTitle}</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              {confirmId?.name}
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
    </Card>
  );
}

/* ============================== main view ============================== */

export default function ProfileView() {
  const { lang, t } = useI18n();
  const s = T[lang];
  const user = useAppStore((st) => st.user);
  const setUser = useAppStore((st) => st.setUser);
  const setView = useAppStore((st) => st.setView);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function doLogout() {
    setLoggingOut(true);
    try {
      await post("/api/auth/logout", {});
      setUser(null);
      toast.success(s.loggedOut);
      setView("home");
    } catch (e) {
      toast.error(errText(lang, e));
    } finally {
      setLoggingOut(false);
      setLogoutOpen(false);
    }
  }

  /* ---------- guest ---------- */
  if (!user) {
    return (
      <div className="space-y-4 p-4">
        <Card className="p-4">
          <p className="mb-3 flex items-center gap-2 text-base font-semibold">
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden />
            {s.benefitsTitle}
          </p>
          <ul className="space-y-2.5">
            {[s.benefit1, s.benefit2, s.benefit3].map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-base">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-6">
          <AuthCard />
        </Card>
        <InstallCard />
      </div>
    );
  }

  /* ---------- logged in ---------- */
  return (
    <div className="space-y-4 p-4">
      {/* profile card */}
      <Card>
        <CardContent className="flex items-center gap-4 p-4">
          <Avatar className="h-16 w-16">
            <AvatarFallback className="bg-primary/10 text-xl font-bold text-primary">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-lg font-bold">{user.name}</p>
            <p className="text-sm text-muted-foreground">{maskPhone(user.phone)}</p>
            <Badge className="mt-1.5">{s.farmer}</Badge>
          </div>
        </CardContent>
      </Card>

      {/* preferences */}
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex items-center gap-2">
            <Languages className="h-5 w-5 text-primary" aria-hidden />
            <p className="text-base font-semibold">{s.prefsTitle}</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">{s.langLabel}</p>
            <LangPills />
          </div>
          <Separator />
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">{s.themeLabel}</p>
            <ThemeButtons />
          </div>
        </CardContent>
      </Card>

      {/* PWA install */}
      <InstallCard />

      {/* saved markets */}
      <SavedMarketsCard />

      {/* offline info */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <p className="flex items-center gap-2 text-base font-semibold">
            <WifiOff className="h-5 w-5 text-primary" aria-hidden />
            {s.offlineTitle}
          </p>
          <div>
            <p className="mb-1.5 text-sm font-medium text-green-700 dark:text-green-400">{s.offlineOk}</p>
            <ul className="space-y-1">
              {[s.offlineOk1, s.offlineOk2, s.offlineOk3].map((x) => (
                <li key={x} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Check className="h-3.5 w-3.5 shrink-0 text-green-600" aria-hidden />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-destructive">
              <Globe className="h-3.5 w-3.5" aria-hidden />
              {s.offlineNo}
            </p>
            <ul className="space-y-1">
              {[s.offlineNo1, s.offlineNo2, s.offlineNo3].map((x) => (
                <li key={x} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Info className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* about */}
      <Card>
        <CardContent className="space-y-2 p-4">
          <p className="text-base font-bold">{t("appName")}</p>
          <p className="text-sm text-muted-foreground">{t("tagline")}</p>
          <p className="text-xs text-muted-foreground">{s.version}</p>
          <p className="text-sm">{s.vision}</p>
          <div className="rounded-lg bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
            {t("disclaimerAI")}
          </div>
        </CardContent>
      </Card>

      {/* logout */}
      <Button
        variant="outline"
        onClick={() => setLogoutOpen(true)}
        className="w-full min-h-12 text-base text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <LogOut className="h-5 w-5" aria-hidden />
        {s.logoutBtn}
      </Button>

      <AlertDialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg">{s.logoutTitle}</AlertDialogTitle>
            <AlertDialogDescription className="text-base">{s.logoutBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2">
            <AlertDialogCancel disabled={loggingOut} className="flex-1 min-h-11 text-base">
              {t("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={loggingOut}
              onClick={(e) => {
                e.preventDefault();
                doLogout();
              }}
              className="flex-1 min-h-11 bg-destructive text-base text-destructive-foreground hover:bg-destructive/90"
            >
              {loggingOut && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {t("logout")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
