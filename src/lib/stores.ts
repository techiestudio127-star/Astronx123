"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Lang = "kn" | "hi" | "en";

export type View =
  | "home"
  | "farm"
  | "assistant"
  | "market"
  | "profile"
  | "crop"
  | "disease"
  | "fertilizer"
  | "weather"
  | "calculator"
  | "finder"
  | "schemes"
  | "calendar"
  | "learning"
  | "emergency"
  | "report";

export interface FarmerInfo {
  id: string;
  name: string;
  phone: string;
  language: Lang;
}

interface AppState {
  lang: Lang;
  /** true once the farmer explicitly picked a language on this device -
   *  their choice then wins over the account language on every reload. */
  langTouched: boolean;
  setLang: (l: Lang) => void;

  entered: boolean; // passed the landing page
  setEntered: (v: boolean) => void;

  view: View;
  setView: (v: View) => void;

  user: FarmerInfo | null;
  setUser: (u: FarmerInfo | null) => void;

  /** True once the /api/auth/me session check has completed on this load.
   *  Farms queries wait for it so a stale persisted user with a dead session
   *  cookie can never fire a doomed request (the mobile
   *  "Could not load farm details" bug). */
  sessionChecked: boolean;
  setSessionChecked: (v: boolean) => void;

  online: boolean;
  setOnline: (v: boolean) => void;

  /** last AI results cached for offline viewing */
  lastCropRec: unknown | null;
  setLastCropRec: (v: unknown | null) => void;
  lastDisease: unknown | null;
  setLastDisease: (v: unknown | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      lang: "kn",
      langTouched: false,
      setLang: (lang) => set({ lang, langTouched: true }),

      entered: false,
      setEntered: (entered) => set({ entered }),

      view: "home",
      setView: (view) => set({ view }),

      user: null,
      setUser: (user) => set({ user }),

      sessionChecked: false,
      setSessionChecked: (sessionChecked) => set({ sessionChecked }),

      online: true,
      setOnline: (online) => set({ online }),

      lastCropRec: null,
      setLastCropRec: (v) => set({ lastCropRec: v }),
      lastDisease: null,
      setLastDisease: (v) => set({ lastDisease: v }),
    }),
    {
      name: "krishimitra-app",
      partialize: (s) => ({
        lang: s.lang,
        langTouched: s.langTouched,
        entered: s.entered,
        user: s.user,
        lastCropRec: s.lastCropRec,
        lastDisease: s.lastDisease,
      }),
    }
  )
);

/** Resolve a view's title from its name (trilingual). */
export const VIEW_TITLES: Record<View, { en: string; kn: string; hi: string }> = {
  home: { en: "Home", kn: "ಮುಖಪುಟ", hi: "होम" },
  farm: { en: "My Farm", kn: "ನನ್ನ ಹೊಲ", hi: "मेरा खेत" },
  assistant: { en: "AgriBot", kn: "AgriBot", hi: "AgriBot" },
  market: { en: "Market Prices", kn: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು", hi: "बाज़ार भाव" },
  profile: { en: "Profile", kn: "ಪ್ರೊಫೈಲ್", hi: "प्रोफ़ाइल" },
  crop: { en: "Crop Recommendation", kn: "ಬೆಳೆ ಶಿಫಾರಸು", hi: "फसल सुझाव" },
  disease: { en: "Disease Detection", kn: "ರೋಗ ಪತ್ತೆ", hi: "रोग पहचान" },
  fertilizer: { en: "Fertilizer Advisor", kn: "ಗೊಬ್ಬರ ಸಲಹೆ", hi: "खाद सलाह" },
  weather: { en: "Weather & Alerts", kn: "ಹವಾಮಾನ ಎಚ್ಚರಿಕೆ", hi: "मौसम व चेतावनी" },
  calculator: { en: "Profit Calculator", kn: "ಲಾಭ ಲೆಕ್ಕ", hi: "लाभ गणना" },
  finder: { en: "Nearby Markets", kn: "ಹತ್ತಿರದ ಮಾರುಕಟ್ಟೆ", hi: "नज़दीकी मंडी" },
  schemes: { en: "Govt Schemes", kn: "ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು", hi: "सरकारी योजनाएं" },
  calendar: { en: "Farm Calendar", kn: "ಕೃಷಿ ಕ್ಯಾಲೆಂಡರ್", hi: "कृषि कैलेंडर" },
  learning: { en: "Learning Centre", kn: "ಕಲಿಕಾ ಕೇಂದ್ರ", hi: "शिक्षण केंद्र" },
  emergency: { en: "Emergency Help", kn: "ತುರ್ತು ಸಹಾಯ", hi: "आपात सहायता" },
  report: { en: "Farm Report", kn: "ಫಾರ್ಮ್ ವರದಿ", hi: "फार्म रिपोर्ट" },
};
