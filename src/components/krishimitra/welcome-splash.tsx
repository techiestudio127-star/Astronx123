"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Leaf, Sprout, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n";

/**
 * Warm multilingual welcome shown once when the website opens.
 * - Sunrise gradient sky, rising sun with soft rays, drifting leaves
 * - Greeting cycles Kannada -> Hindi -> English, subtitle uses the UI language
 * - Auto-dismisses after ~3.6s (shorter when reduced motion is preferred)
 * - Shows once per browser session (sessionStorage gate)
 */

const GREETINGS: { text: string; lang: string }[] = [
  { text: "ನಮಸ್ಕಾರ, ರೈತ ಮಿತ್ರರೇ!", lang: "kn" },
  { text: "नमस्ते, किसान मित्र!", lang: "hi" },
  { text: "Welcome, farmer friend!", lang: "en" },
];

const SKIP_LABEL = {
  en: "Skip",
  kn: "ಬಿಟ್ಟು ಬಿಡಿ",
  hi: "छोड़ें",
} as const;

const SESSION_KEY = "km-welcome-v1";

const emptySubscribe = () => () => {};
function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );
}

interface Particle {
  id: number;
  x: number;
  delay: number;
  dur: number;
  size: number;
  drift: number;
}

export default function WelcomeSplash() {
  const { lang, t } = useI18n();
  const reduced = usePrefersReducedMotion();
  /* lazy init: read the session gate once (client-only component, ssr disabled) */
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem(SESSION_KEY) !== "1";
    } catch {
      return true; // private mode - show the welcome every load
    }
  });
  const [greetIdx, setGreetIdx] = useState(0);

  /* mark as shown once per browser session (external system write) */
  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* ignore */
    }
  }, [visible]);

  const DURATION = reduced ? 1900 : 3900;

  /* auto dismiss + greeting cycle */
  useEffect(() => {
    if (!visible) return;
    const close = window.setTimeout(() => setVisible(false), DURATION);
    const cycle = reduced
      ? undefined
      : window.setInterval(() => setGreetIdx((i) => (i + 1) % GREETINGS.length), Math.floor(DURATION / 3.4));
    return () => {
      window.clearTimeout(close);
      if (cycle) window.clearInterval(cycle);
    };
  }, [visible, DURATION, reduced]);

  /* lock scroll while the splash is up */
  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [visible]);

  const particles = useMemo<Particle[]>(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        id: i,
        x: 6 + ((i * 37) % 88),
        delay: (i % 5) * 0.45,
        dur: 3.2 + (i % 4) * 0.7,
        size: 12 + (i % 3) * 7,
        drift: (i % 2 === 0 ? 1 : -1) * (14 + (i % 3) * 10),
      })),
    []
  );

  const greeting = GREETINGS[greetIdx % GREETINGS.length];

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="welcome-splash"
          role="dialog"
          aria-modal="true"
          aria-label="Welcome to KrishiMitra AI"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#0c3b2e] via-[#12503a] to-[#3f6212]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.05, filter: "blur(6px)" }}
          transition={{ duration: 0.55, ease: "easeOut" }}
        >
          {/* sunrise glow */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%]" aria-hidden>
            <div className="absolute bottom-[-38%] left-1/2 h-[130%] w-[130%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(251,191,36,0.55),rgba(251,191,36,0.18),transparent)] blur-2xl" />
          </div>

          {/* rising sun with soft rotating rays */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute bottom-[16%] left-1/2 -translate-x-1/2"
            initial={reduced ? false : { y: 140, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: reduced ? 0.4 : 1.5, ease: "easeOut" }}
          >
            <div className="relative flex h-44 w-44 items-center justify-center sm:h-56 sm:w-56">
              <motion.div
                className="absolute inset-0 text-amber-300/70"
                animate={reduced ? undefined : { rotate: 360 }}
                transition={{ duration: 26, repeat: Infinity, ease: "linear" }}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <span
                    key={i}
                    className="absolute left-1/2 top-1/2 h-16 w-[3px] origin-top -translate-x-1/2 rounded-full bg-gradient-to-b from-amber-200/80 to-transparent sm:h-24"
                    style={{ transform: `translateX(-50%) rotate(${i * 30}deg)` }}
                  />
                ))}
              </motion.div>
              <div className="absolute h-24 w-24 rounded-full bg-gradient-to-t from-amber-500 to-amber-200 shadow-[0_0_80px_30px_rgba(251,191,36,0.45)] sm:h-28 sm:w-28" />
              <Sun className="relative h-11 w-11 text-amber-50 sm:h-12 sm:w-12" strokeWidth={1.6} />
            </div>
          </motion.div>

          {/* drifting leaves */}
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {particles.map((p) => (
              <motion.span
                key={p.id}
                className="absolute text-emerald-200/50"
                style={{ left: `${p.x}%`, bottom: -30 }}
                animate={
                  reduced
                    ? { opacity: 0 }
                    : { y: -720, x: [0, p.drift, 0], rotate: [0, 180, 320], opacity: [0, 0.9, 0] }
                }
                transition={{ duration: p.dur, delay: p.delay, repeat: Infinity, ease: "easeIn" }}
              >
                <Leaf style={{ width: p.size, height: p.size }} />
              </motion.span>
            ))}
          </div>

          {/* logo + greeting */}
          <div className="relative z-10 flex flex-col items-center gap-4 px-6 text-center">
            <motion.div
              initial={reduced ? false : { scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.15 }}
              className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white/95 shadow-xl shadow-emerald-950/40"
            >
              <Sprout className="h-10 w-10 text-emerald-700" aria-hidden />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28, duration: 0.5 }}
              className="text-3xl font-bold tracking-tight text-white sm:text-4xl"
            >
              KrishiMitra <span className="rounded-lg bg-amber-300 px-1.5 text-emerald-950">AI</span>
            </motion.h1>

            <div className="mt-1 flex min-h-[3.5rem] flex-col items-center justify-center sm:min-h-[4rem]">
              <AnimatePresence mode="wait">
                <motion.p
                  key={greeting.lang}
                  className="text-xl font-semibold text-amber-100 sm:text-2xl"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  lang={greeting.lang}
                >
                  {greeting.text}
                </motion.p>
              </AnimatePresence>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.6 }}
                className="mt-2 max-w-md text-sm leading-relaxed text-emerald-50/85 sm:text-base"
              >
                {t("tagline")}
              </motion.p>
            </div>
          </div>

          {/* progress + skip */}
          <motion.button
            type="button"
            onClick={() => setVisible(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="absolute bottom-14 z-10 rounded-full border border-white/25 bg-white/10 px-5 py-2 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
            aria-label={SKIP_LABEL.en}
          >
            {SKIP_LABEL[lang] ?? SKIP_LABEL.en}
          </motion.button>

          <div className="absolute bottom-0 left-0 h-1 w-full bg-white/10" aria-hidden>
            <motion.div
              className="h-full bg-gradient-to-r from-amber-300 to-emerald-300"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: DURATION / 1000, ease: "linear" }}
            />
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
