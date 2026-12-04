"use client";

import React, { createContext, useContext, useEffect } from "react";
import { useAppStore, type Lang } from "@/lib/stores";

export type { Lang };

/**
 * Lightweight trilingual i18n system for KrishiMitra AI.
 * Shared/global keys live here. Module-specific text uses the
 * `pick(lang, {en, kn, hi})` helper or inline dicts inside components.
 */

export const LANGUAGES: { code: Lang; label: string; native: string }[] = [
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ" },
  { code: "hi", label: "Hindi", native: "हिंदी" },
  { code: "en", label: "English", native: "English" },
];

const dict = {
  // App / Nav
  appName: { kn: "ಕೃಷಿಮಿತ್ರ AI", hi: "कृषिमित्र AI", en: "KrishiMitra AI" },
  tagline: {
    kn: "ಬೀಜದಿಂದ ಮಾರುಕಟ್ಟೆಯವರೆಗೆ ನಿಮ್ಮ ಬುದ್ಧಿವಂತ ಕೃಷಿ ಸಂಗಾತಿ",
    hi: "बीज से बाज़ार तक आपका बुद्धिमान कृषि साथी",
    en: "Your Intelligent Farming Partner – From Seed to Market",
  },
  navHome: { kn: "ಮುಖಪುಟ", hi: "होम", en: "Home" },
  goHome: { kn: "ಹಿಂದಿರುಗಿ", hi: "वापस जाएं", en: "Go back" },
  navFarm: { kn: "ನನ್ನ ಹೊಲ", hi: "मेरा खेत", en: "My Farm" },
  navAssistant: { kn: "AgriBot", hi: "AgriBot", en: "AgriBot" },
  navMarket: { kn: "ಮಾರುಕಟ್ಟೆ", hi: "बाज़ार", en: "Market" },
  navProfile: { kn: "ಪ್ರೊಫೈಲ್", hi: "प्रोफ़ाइल", en: "Profile" },
  // Common
  save: { kn: "ಉಳಿಸಿ", hi: "सेव करें", en: "Save" },
  cancel: { kn: "ರದ್ದು", hi: "रद्द करें", en: "Cancel" },
  back: { kn: "ಹಿಂದೆ", hi: "वापस", en: "Back" },
  submit: { kn: "ಸಲ್ಲಿಸಿ", hi: "जमा करें", en: "Submit" },
  retry: { kn: "ಮರುಪ್ರಯತ್ನ", hi: "फिर कोशिश करें", en: "Try Again" },
  loading: { kn: "ನಿರೀಕ್ಷಿಸಿ...", hi: "प्रतीक्षा करें...", en: "Loading..." },
  delete: { kn: "ಅಳಿಸಿ", hi: "हटाएं", en: "Delete" },
  edit: { kn: "ಬದಲಿಸಿ", hi: "संपादित करें", en: "Edit" },
  close: { kn: "ಮುಚ್ಚಿ", hi: "बंद करें", en: "Close" },
  ok: { kn: "ಸರಿ", hi: "ठीक है", en: "OK" },
  add: { kn: "ಸೇರಿಸಿ", hi: "जोड़ें", en: "Add" },
  offline: { kn: "ಆಫ್‌ಲೈನ್", hi: "ऑफ़लाइन", en: "Offline" },
  online: { kn: "ಆನ್‌ಲೈನ್", hi: "ऑनलाइन", en: "Online" },
  login: { kn: "ಲಾಗಿನ್", hi: "लॉगिन", en: "Login" },
  register: { kn: "ನೋಂದಣಿ", hi: "रजिस्टर", en: "Register" },
  logout: { kn: "ಲಾಗ್‌ಔಟ್", hi: "लॉगआउट", en: "Logout" },
  disclaimerAI: {
    kn: "ಇದು AI ಅಂದಾಜು. ಲಾಭದ ಗ್ಯಾರಂಟಿ ಇಲ್ಲ. ಸ್ಥಳೀಯ ಕೃಷಿ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    hi: "यह AI अनुमान है। लाभ की गारंटी नहीं। कृपया स्थानीय कृषि अधिकारी से परामर्श करें।",
    en: "This is an AI estimate. Profits are not guaranteed. Please consult your local agriculture officer.",
  },
  // Feature names (used in nav, home quick actions)
  featCrop: { kn: "ಬೆಳೆ ಶಿಫಾರಸು", hi: "फसल सुझाव", en: "Crop Recommendation" },
  featDisease: { kn: "ರೋಗ ಪತ್ತೆ", hi: "रोग पहचान", en: "Disease Detection" },
  featFertilizer: { kn: "ಗೊಬ್ಬರ ಸಲಹೆ", hi: "खाद सलाह", en: "Fertilizer Advisor" },
  featWeather: { kn: "ಹವಾಮಾನ", hi: "मौसम", en: "Weather" },
  featPrices: { kn: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು", hi: "बाज़ार भाव", en: "Market Prices" },
  featFinder: { kn: "ಹತ್ತಿರದ ಮಾರುಕಟ್ಟೆ", hi: "नज़दीकी मंडी", en: "Nearby Markets" },
  featCalculator: { kn: "ಲಾಭ ಲೆಕ್ಕ", hi: "लाभ गणना", en: "Profit Calculator" },
  featSchemes: { kn: "ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು", hi: "सरकारी योजनाएं", en: "Govt Schemes" },
  featCalendar: { kn: "ಕೃಷಿ ಕ್ಯಾಲೆಂಡರ್", hi: "कृषि कैलेंडर", en: "Farm Calendar" },
  featLearning: { kn: "ಕಲಿಕಾ ಕೇಂದ್ರ", hi: "शिक्षण केंद्र", en: "Learning Centre" },
  featEmergency: { kn: "ತುರ್ತು ಸಹಾಯ", hi: "आपात सहायता", en: "Emergency Help" },
  featReport: { kn: "ಫಾರ್ಮ್ ವರದಿ", hi: "फार्म रिपोर्ट", en: "Farm Report" },
} as const;

export type TKey = keyof typeof dict;

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const lang = useAppStore((s) => s.lang);
  const setLang = useAppStore((s) => s.setLang);

  useEffect(() => {
    document.documentElement.lang = lang === "kn" ? "kn" : lang === "hi" ? "hi" : "en";
  }, [lang]);

  const t = React.useCallback(
    (key: TKey) => {
      const entry = dict[key] as Record<Lang, string> | undefined;
      if (!entry) return String(key);
      return entry[lang] ?? entry.en;
    },
    [lang]
  );

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

/** Pick a trilingual value by current language with English fallback. */
export function pick<T>(lang: Lang, values: { en: T; kn: T; hi: T }): T {
  return values[lang] ?? values.en;
}
