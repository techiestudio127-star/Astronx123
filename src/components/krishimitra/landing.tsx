"use client";

import React, { useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import {
  ArrowRight,
  Bug,
  Calculator,
  CalendarDays,
  CloudSun,
  FileText,
  FlaskConical,
  GraduationCap,
  IndianRupee,
  Languages,
  Leaf,
  LineChart,
  MapPinned,
  Mic,
  Moon,
  PiggyBank,
  ScrollText,
  ShieldCheck,
  Siren,
  Sparkles,
  Sprout,
  Sun,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import FarmAnimation from "./farm-animation";
import { LANGUAGES, useI18n, type TKey } from "@/lib/i18n";
import type { Lang } from "@/lib/stores";
import { cn } from "@/lib/utils";

const TXT = {
  en: {
    langLabel: "Choose language",
    badge: "AI for every farmer",
    headline: "Your Farm. Your Future. Powered by AI.",
    sub: "From choosing the right crop to finding the right market, KrishiMitra AI helps Indian farmers make smarter farming decisions.",
    getStarted: "Get Started",
    explore: "Explore AI Features",
    trustLang: "Works in Kannada · Hindi · English",
    trustVoice: "Voice assistant included",
    imgAlt: "Indian farmer using KrishiMitra AI app in green field",
    featTitle: "Everything you need, in one app",
    featSub: "12 smart tools that guide you from sowing to selling",
    howTitle: "How it works",
    step1: "Ask in your language",
    step1d: "Speak or type your question in your language",
    step2: "Get instant AI advice",
    step2d: "Clear, practical advice for your farm",
    step3: "Act & sell at better prices",
    step3d: "Follow the steps and sell at better prices",
    whyTitle: "Why farmers choose KrishiMitra",
    b1: "Increase income",
    b1d: "Choose the right time and market to sell",
    b2: "Reduce expenses",
    b2d: "Avoid wrong inputs and unnecessary costs",
    b3: "Prevent crop loss",
    b3d: "Early warnings for disease and bad weather",
    b4: "Your language + voice",
    b4d: "Just speak - no typing needed",
    footTag: "KrishiMitra AI - Empowering Farmers. Growing a Smarter India.",
    footNote: "AI estimates only - always consult your local agriculture officer.",
    footPrivacy: "Your data stays private - we never sell your information.",
  },
  kn: {
    langLabel: "ಭಾಷೆ ಆಯ್ಕೆ ಮಾಡಿ",
    badge: "ಎಲ್ಲಾ ರೈತರಿಗೆ AI",
    headline: "ನಿಮ್ಮ ಹೊಲ. ನಿಮ್ಮ ಭವಿಷ್ಯ. AI ಶಕ್ತಿಯಿಂದ.",
    sub: "ಸರಿಯಾದ ಬೆಳೆ ಆಯ್ಕೆಯಿಂದ ಸರಿಯಾದ ಮಾರುಕಟ್ಟೆಯವರೆಗೆ, ಕೃಷಿಮಿತ್ರ AI ಭಾರತೀಯ ರೈತರಿಗೆ ಬುದ್ಧಿವಂತ ಕೃಷಿ ನಿರ್ಧಾರಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ.",
    getStarted: "ಪ್ರಾರಂಭಿಸಿ",
    explore: "AI ವೈಶಿಷ್ಟ್ಯಗಳನ್ನು ನೋಡಿ",
    trustLang: "ಕನ್ನಡ · ಹಿಂದಿ · ಇಂಗ್ಲಿಷ್ ಬೆಂಬಲ",
    trustVoice: "ಧ್ವನಿ ಸಹಾಯಕ ಲಭ್ಯವಿದೆ",
    imgAlt: "ಹಸಿರು ಹೊಲದಲ್ಲಿ ಕೃಷಿಮಿತ್ರ AI ಆ್ಯಪ್ ಬಳಸುವ ಭಾರತೀಯ ರೈತ",
    featTitle: "ಎಲ್ಲವೂ ಒಂದೇ ಆ್ಯಪ್‌ನಲ್ಲಿ",
    featSub: "ಬಿತ್ತನೆಯಿಂದ ಮಾರಾಟದವರೆಗೆ ಮಾರ್ಗದರ್ಶನ ನೀಡುವ 12 ಸ್ಮಾರ್ಟ್ ಉಪಕರಣಗಳು",
    howTitle: "ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
    step1: "ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಕೇಳಿ",
    step1d: "ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಪ್ರಶ್ನೆಯನ್ನು ಮಾತನಾಡಿ ಅಥವಾ ಬರೆಯಿರಿ",
    step2: "ತಕ್ಷಣ AI ಸಲಹೆ ಪಡೆಯಿರಿ",
    step2d: "ನಿಮ್ಮ ಹೊಲಕ್ಕೆ ಸ್ಪಷ್ಟ ಮತ್ತು ಉಪಯುಕ್ತ ಸಲಹೆ",
    step3: "ಕ್ರಮ ತೆಗೆದು ಉತ್ತಮ ಬೆಲೆಗೆ ಮಾರಿ",
    step3d: "ಹಂತಗಳನ್ನು ಅನುಸರಿಸಿ ಉತ್ತಮ ಬೆಲೆಗೆ ಮಾರಿ",
    whyTitle: "ರೈತರು ಕೃಷಿಮಿತ್ರ ಏಕೆ ಆಯ್ಕೆ ಮಾಡುತ್ತಾರೆ",
    b1: "ಆದಾಯ ಹೆಚ್ಚಿಸಿ",
    b1d: "ಮಾರಾಟಕ್ಕೆ ಸರಿಯಾದ ಸಮಯ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಆಯ್ಕೆ ಮಾಡಿ",
    b2: "ಖರ್ಚು ಕಡಿಮೆ ಮಾಡಿ",
    b2d: "ಅನಗತ್ಯ ಖರ್ಚು ಮತ್ತು ತಪ್ಪು ಖರೀದಿ ತಪ್ಪಿಸಿ",
    b3: "ಬೆಳೆ ನಷ್ಟ ತಡೆಗಟ್ಟಿ",
    b3d: "ರೋಗ ಮತ್ತು ಅಡ್ಡ ಹವಾಮಾನಕ್ಕೆ ಬೇಗಿನ ಎಚ್ಚರಿಕೆ",
    b4: "ನಿಮ್ಮ ಭಾಷೆ + ಧ್ವನಿ",
    b4d: "ಮಾತನಾಡಿದರೆ ಸಾಕು - ಟೈಪ್ ಅಗತ್ಯವಿಲ್ಲ",
    footTag: "ಕೃಷಿಮಿತ್ರ AI - ರೈತರಿಗೆ ಶಕ್ತಿ. ಸ್ಮಾರ್ಟ ಭಾರತಕ್ಕೆ ಬೆಳವಣಿಗೆ.",
    footNote: "AI ಅಂದಾಜು ಮಾತ್ರ - ಯಾವಾಗಲೂ ನಿಮ್ಮ ಸ್ಥಳೀಯ ಕೃಷಿ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    footPrivacy: "ನಿಮ್ಮ ಮಾಹಿತಿ ಖಾಸಗಿ - ನಾವು ಅದನ್ನು ಎಂದಿಗೂ ಮಾರಾಟ ಮಾಡುವುದಿಲ್ಲ.",
  },
  hi: {
    langLabel: "भाषा चुनें",
    badge: "हर किसान के लिए AI",
    headline: "आपका खेत। आपका भविष्य। AI की शक्ति से।",
    sub: "सही फसल चुनने से लेकर सही बाज़ार खोजने तक, कृषिमित्र AI भारतीय किसानों को स्मार्ट फ़ार्मिंग निर्णय लेने में मदद करता है।",
    getStarted: "शुरू करें",
    explore: "AI सुविधाएं देखें",
    trustLang: "कन्नड़ · हिंदी · अंग्रेज़ी समर्थन",
    trustVoice: "वॉयस असिस्टेंट शामिल",
    imgAlt: "हरे खेत में कृषिमित्र AI ऐप उपयोग करता भारतीय किसान",
    featTitle: "सब कुछ एक ही ऐप में",
    featSub: "बुवाई से बिक्री तक मार्गदर्शन देने वाले 12 स्मार्ट टूल",
    howTitle: "यह कैसे काम करता है",
    step1: "अपनी भाषा में पूछें",
    step1d: "अपनी भाषा में सवाल बोलें या लिखें",
    step2: "तुरंत AI सलाह पाएं",
    step2d: "आपके खेत के लिए स्पष्ट और उपयोगी सलाह",
    step3: "कदम उठाएं, बेहतर भाव पर बेचें",
    step3d: "सुझाव अपनाएं और बेहतर भाव पर बेचें",
    whyTitle: "किसान कृषिमित्र क्यों चुनते हैं",
    b1: "आय बढ़ाएं",
    b1d: "बेचने के लिए सही समय और मंडी चुनें",
    b2: "खर्च घटाएं",
    b2d: "गलत खरीद और बेकार खर्च से बचें",
    b3: "फसल नुकसान रोकें",
    b3d: "रोग और खराब मौसम की समय पर चेतावनी",
    b4: "आपकी भाषा + आवाज़",
    b4d: "बस बोलें - टाइप करने की ज़रूरत नहीं",
    footTag: "कृषिमित्र AI - किसानों को सशक्त बनाना. स्मार्ट भारत बनाना.",
    footNote: "केवल AI अनुमान - हमेशा अपने स्थानीय कृषि अधिकारी से परामर्श लें.",
    footPrivacy: "आपकी जानकारी गोपनीय - हम इसे कभी नहीं बेचते.",
  },
} as const;

/** 12 feature cards; names come from the shared i18n dict (featCrop...). */
const FEATURES: { icon: React.ElementType; key: TKey; desc: Record<Lang, string> }[] = [
  {
    icon: Sprout,
    key: "featCrop",
    desc: {
      en: "Get the best crops for your soil, season and budget",
      kn: "ನಿಮ್ಮ ಮಣ್ಣು, ಋತು ಮತ್ತು ಬಜೆಟ್‌ಗೆ ಸೂಕ್ತ ಬೆಳೆಗಳನ್ನು ತಿಳಿಯಿರಿ",
      hi: "अपनी मिट्टी, मौसम और बजट के लिए सही फसल जानें",
    },
  },
  {
    icon: Bug,
    key: "featDisease",
    desc: {
      en: "Take a photo of the leaf and detect diseases early",
      kn: "ಎಲೆಯ ಫೋಟೋ ತೆಗೆದು ರೋಗವನ್ನು ಬೇಗ ಪತ್ತೆ ಮಾಡಿ",
      hi: "पत्ती की फोटो लें और रोग समय पर पहचानें",
    },
  },
  {
    icon: FlaskConical,
    key: "featFertilizer",
    desc: {
      en: "Right fertilizer, right dose, at the right time",
      kn: "ಸರಿಯಾದ ಗೊಬ್ಬರ, ಸರಿಯಾದ ಪ್ರಮಾಣ, ಸರಿಯಾದ ಸಮಯದಲ್ಲಿ",
      hi: "सही खाद, सही मात्रा, सही समय पर",
    },
  },
  {
    icon: CloudSun,
    key: "featWeather",
    desc: {
      en: "7-day forecast, rain alerts and farming tips",
      kn: "7 ದಿನಗಳ ಮುನ್ಸೂಚನೆ, ಮಳೆ ಎಚ್ಚರಿಕೆ ಮತ್ತು ಕೃಷಿ ಸಲಹೆಗಳು",
      hi: "7 दिन का पूर्वानुमान, बारिश अलर्ट और खेती सुझाव",
    },
  },
  {
    icon: LineChart,
    key: "featPrices",
    desc: {
      en: "Today's mandi prices for your crops",
      kn: "ನಿಮ್ಮ ಬೆಳೆಗಳ ಇಂದಿನ ಮಂಡಿ ಬೆಲೆಗಳು",
      hi: "आपकी फसलों के आज के मंडी भाव",
    },
  },
  {
    icon: MapPinned,
    key: "featFinder",
    desc: {
      en: "Find nearby markets and compare rates",
      kn: "ಹತ್ತಿರದ ಮಾರುಕಟ್ಟೆಗಳನ್ನು ಹುಡುಕಿ, ದರಗಳನ್ನು ಹೋಲಿಸಿ",
      hi: "नज़दीकी मंडी खोजें और भाव तुलना करें",
    },
  },
  {
    icon: Calculator,
    key: "featCalculator",
    desc: {
      en: "Know your profit before you sow",
      kn: "ಬಿತ್ತುವ ಮೊದಲೇ ನಿಮ್ಮ ಲಾಭ ತಿಳಿಯಿರಿ",
      hi: "बोने से पहले अपना लाभ जानें",
    },
  },
  {
    icon: ScrollText,
    key: "featSchemes",
    desc: {
      en: "Government schemes and subsidies for farmers",
      kn: "ರೈತರಿಗಾಗಿ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಮತ್ತು ಸಬ್ಸಿಡಿಗಳು",
      hi: "किसानों के लिए सरकारी योजनाएं और सब्सिडी",
    },
  },
  {
    icon: CalendarDays,
    key: "featCalendar",
    desc: {
      en: "Season-wise sowing and harvest guide",
      kn: "ಋತುವಿನಂತೆ ಬಿತ್ತನೆ ಮತ್ತು ಕೊಯ್ಲು ಮಾರ್ಗದರ್ಶಿ",
      hi: "मौसम अनुसार बुवाई और कटाई गाइड",
    },
  },
  {
    icon: GraduationCap,
    key: "featLearning",
    desc: {
      en: "Learn modern farming in simple language",
      kn: "ಸರಳ ಭಾಷೆಯಲ್ಲಿ ಆಧುನಿಕ ಕೃಷಿ ಕಲಿಯಿರಿ",
      hi: "सरल भाषा में आधुनिक खेती सीखें",
    },
  },
  {
    icon: Siren,
    key: "featEmergency",
    desc: {
      en: "Helpline numbers for pests, weather and more",
      kn: "ಕೀಟ, ಹವಾಮಾನ ಇನ್ನಿತರ ತುರ್ತು ದೂರವಾಣಿ ಸಂಖ್ಯೆಗಳು",
      hi: "कीट, मौसम व अन्य हेल्पलाइन नंबर",
    },
  },
  {
    icon: FileText,
    key: "featReport",
    desc: {
      en: "Complete report of your farm, crops and expenses",
      kn: "ನಿಮ್ಮ ಹೊಲ, ಬೆಳೆಗಳು ಮತ್ತು ಖರ್ಚುಗಳ ಸಂಪೂರ್ಣ ವರದಿ",
      hi: "आपके खेत, फसलों और खर्चों की पूरी रिपोर्ट",
    },
  },
];

const HOW_STEPS: { icon: React.ElementType; title: "step1" | "step2" | "step3"; desc: "step1d" | "step2d" | "step3d" }[] = [
  { icon: Mic, title: "step1", desc: "step1d" },
  { icon: Sparkles, title: "step2", desc: "step2d" },
  { icon: TrendingUp, title: "step3", desc: "step3d" },
];

const BENEFITS: { icon: React.ElementType; title: "b1" | "b2" | "b3" | "b4"; desc: "b1d" | "b2d" | "b3d" | "b4d" }[] = [
  { icon: IndianRupee, title: "b1", desc: "b1d" },
  { icon: PiggyBank, title: "b2", desc: "b2d" },
  { icon: ShieldCheck, title: "b3", desc: "b3d" },
  { icon: Mic, title: "b4", desc: "b4d" },
];

/** Hydration-safe "client mounted" flag without setState-in-effect. */
const emptySubscribe = () => () => {};
function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const dark = mounted && theme === "dark";
  return (
    <Button
      variant="outline"
      size="icon"
      className="h-10 w-10 shrink-0 rounded-full sm:h-11 sm:w-11"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label="Toggle dark mode"
    >
      {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
    </Button>
  );
}

export default function Landing({ onEnter }: { onEnter: () => void }) {
  const { lang, setLang, t } = useI18n();
  const s = TXT[lang];

  const scrollToFeatures = () => {
    document.getElementById("features")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-primary p-1.5 shadow-sm">
              <Leaf className="h-5 w-5 text-primary-foreground" aria-hidden />
            </div>
            <span className="text-lg font-bold tracking-tight text-primary">KrishiMitra</span>
            <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">AI</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div
              className="flex items-center gap-0.5 rounded-full border border-border/70 bg-card p-1"
              role="group"
              aria-label={s.langLabel}
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLang(l.code)}
                  aria-pressed={lang === l.code}
                  className={cn(
                    "min-h-9 rounded-full px-2.5 text-xs font-semibold transition-colors sm:min-h-10 sm:px-3.5 sm:text-sm",
                    lang === l.code
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                  )}
                >
                  {l.native}
                </button>
              ))}
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden" aria-label="KrishiMitra AI introduction">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <div className="absolute -top-24 right-0 h-72 w-72 rounded-full bg-secondary/20 blur-3xl" />
            <div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
          </div>
          <div className="relative mx-auto flex min-h-[85vh] max-w-6xl items-center px-3 py-10 sm:px-4 lg:py-16">
            <div className="grid w-full items-center gap-10 lg:grid-cols-2 lg:gap-12">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="flex flex-col items-start gap-5"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary sm:text-sm">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  {s.badge}
                </span>
                <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                  {s.headline}
                </h1>
                <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">{s.sub}</p>
                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    <Button onClick={onEnter} size="lg" className="min-h-12 gap-2 px-6 text-base">
                      {s.getStarted}
                      <ArrowRight className="h-5 w-5" aria-hidden />
                    </Button>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    <Button onClick={scrollToFeatures} variant="outline" size="lg" className="min-h-12 px-6 text-base">
                      {s.explore}
                    </Button>
                  </motion.div>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Languages className="h-4 w-4 text-primary" aria-hidden />
                    {s.trustLang}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Mic className="h-4 w-4 text-primary" aria-hidden />
                    {s.trustVoice}
                  </span>
                </div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.12, ease: "easeOut" }}
              >
                {/* Animated hero: seed sowing -> rain -> sun -> plant grows */}
                <div className="overflow-hidden rounded-3xl border border-border/60 shadow-xl">
                  <FarmAnimation />
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" aria-labelledby="features-title" className="scroll-mt-16 bg-primary/5">
          <div className="mx-auto max-w-6xl px-3 py-14 sm:px-4 sm:py-16">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            >
              <h2 id="features-title" className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
                {s.featTitle}
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-center text-sm text-muted-foreground sm:text-base">
                {s.featSub}
              </p>
            </motion.div>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {FEATURES.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={onEnter}
                  className="group flex min-h-24 flex-col items-start gap-2 rounded-xl border border-border/70 bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                    <f.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="text-sm font-semibold leading-snug">{t(f.key)}</span>
                  <span className="text-xs leading-relaxed text-muted-foreground">{f.desc[lang]}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section aria-labelledby="how-title" className="mx-auto max-w-6xl px-3 py-14 sm:px-4 sm:py-16">
          <h2 id="how-title" className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
            {s.howTitle}
          </h2>
          <div className="relative mt-10">
            <div
              className="absolute left-[17%] right-[17%] top-7 hidden border-t-2 border-dashed border-primary/30 md:block"
              aria-hidden
            />
            <div className="grid gap-8 md:grid-cols-3 md:gap-6">
              {HOW_STEPS.map((step, i) => (
                <div key={step.title} className="relative z-10 flex flex-col items-center gap-3 text-center">
                  <div className="relative">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
                      <step.icon className="h-6 w-6" aria-hidden />
                    </span>
                    <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-accent-foreground ring-2 ring-background">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold">{s[step.title]}</h3>
                  <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">{s[step.desc]}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits strip */}
        <section aria-labelledby="why-title" className="mx-auto max-w-6xl px-3 pb-14 sm:px-4 sm:pb-16">
          <div className="rounded-3xl border border-primary/10 bg-primary/5 p-5 sm:p-8">
            <h2 id="why-title" className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
              {s.whyTitle}
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {BENEFITS.map((b) => (
                <div key={b.title} className="flex flex-col items-start gap-2.5 rounded-2xl border border-border/70 bg-card p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary/20 text-primary">
                    <b.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="text-sm font-bold">{s[b.title]}</span>
                  <span className="text-xs leading-relaxed text-muted-foreground">{s[b.desc]}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Sticky footer */}
      <footer className="mt-auto border-t border-border/60 bg-card/50">
        <div className="mx-auto max-w-6xl px-3 py-8 text-center sm:px-4">
          <p className="text-sm font-semibold text-foreground">{s.footTag}</p>
          <p className="mx-auto mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">{s.footNote}</p>
          <p className="mx-auto mt-1.5 flex max-w-2xl items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
            {s.footPrivacy}
          </p>
          <p className="mt-3 text-[11px] text-muted-foreground/70">© {new Date().getFullYear()} KrishiMitra AI</p>
        </div>
      </footer>
    </div>
  );
}
