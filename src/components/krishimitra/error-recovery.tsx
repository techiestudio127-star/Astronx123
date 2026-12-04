"use client";

/**
 * Branded error-recovery card shared by global-error.tsx and error.tsx.
 *   - "Reload" handles transient crashes (e.g. network hiccup during
 *     hydration).
 *   - "Clear cached data & reload" unregisters any service worker, deletes
 *     every km-* cache and reloads - the cure for a stale cached bundle,
 *     which is the one failure mode users cannot fix themselves.
 */

import React, { useEffect, useState } from "react";

const TXT = {
  en: {
    title: "Something went wrong",
    body: "The app hit an unexpected problem while loading. Reloading usually fixes it.",
    reload: "Reload app",
    clear: "Clear cached data & reload",
    brand: "KrishiMitra AI",
  },
  kn: {
    title: "ಏನೋ ತಪ್ಪಾಗಿದೆ",
    body: "ಆ್ಯಪ್ ಲೋಡ್ ಆಗುವಾಗ ಅನಿರೀಕ್ಷಿತ ಸಮಸ್ಯೆ ಎದುರಾಗಿದೆ. ಮರುಲೋಡ್ ಮಾಡಿದರೆ ಸಾಮಾನ್ಯವಾಗಿ ಸರಿಯಾಗುತ್ತದೆ.",
    reload: "ಆ್ಯಪ್ ಮರುಲೋಡ್",
    clear: "ಸಂಗ್ರಹಿಸಿದ ದತ್ತಾಂಶ ಅಳಿಸಿ ಮರುಲೋಡ್",
    brand: "ಕೃಷಿಮಿತ್ರ AI",
  },
  hi: {
    title: "कुछ गड़बड़ हो गई",
    body: "ऐप लोड होते समय एक अनपेक्षित समस्या आई। रीलोड करने से आमतौर पर ठीक हो जाता है।",
    reload: "ऐप रीलोड करें",
    clear: "कैश डेटा साफ़ करके रीलोड करें",
    brand: "कृषिमित्र AI",
  },
} as const;

type LangKey = keyof typeof TXT;

function currentLang(): LangKey {
  try {
    const raw = localStorage.getItem("krishimitra-app");
    const lang = raw ? (JSON.parse(raw)?.state?.lang as string) : "";
    return lang === "hi" || lang === "en" ? (lang as LangKey) : "kn";
  } catch {
    return "kn";
  }
}

export async function purgeKmCaches() {
  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) await reg.unregister().catch(() => {});
    }
    if (typeof caches !== "undefined" && caches?.keys) {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith("km-") || k.startsWith("krishimitra-")).map((k) => caches.delete(k))
      );
    }
    try {
      localStorage.removeItem("km-market-crop");
      sessionStorage.removeItem("km-sw-reload");
    } catch {
      /* ignore */
    }
  } catch {
    /* best effort */
  }
  window.location.reload();
}

function SproutBadge() {
  return (
    <div
      style={{
        width: "3.25rem",
        height: "3.25rem",
        margin: "0 auto 0.9rem",
        borderRadius: "1rem",
        background: "#1e6b3a",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      aria-hidden
    >
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 20h10" />
        <path d="M12 20c0-4.4 0-7 -2-9.5" />
        <path d="M12 20c0-4.4 0-7 2-9.5" />
        <path d="M10 10.5C7.5 10.5 5.5 8.5 5.5 6c2.5 0 4.5 2 4.5 4.5Z" fill="#7fd6a4" stroke="#ffffff" />
        <path d="M14 10.5c2.5 0 4.5-2 4.5-4.5-2.5 0-4.5 2-4.5 4.5Z" fill="#7fd6a4" stroke="#ffffff" />
      </svg>
    </div>
  );
}

export default function ErrorRecoveryCard({ error, reset }: { error?: Error & { digest?: string }; reset?: () => void }) {
  /* lazy init - the recovery card is client-only in practice */
  const [lang] = useState<LangKey>(() => {
    if (typeof window === "undefined") return "kn";
    return currentLang();
  });

  useEffect(() => {
    if (error) console.error("[KrishiMitra] client error:", error);
  }, [error]);

  const t = TXT[lang];

  return (
    <main
      style={{
        maxWidth: "24rem",
        width: "100%",
        background: "rgba(255,255,255,0.97)",
        borderRadius: "1.25rem",
        boxShadow: "0 20px 60px rgba(0,0,0,0.35)",
        padding: "1.75rem",
        textAlign: "center",
      }}
      role="alert"
    >
      <SproutBadge />
      <h1 style={{ fontSize: "1.25rem", margin: "0 0 0.4rem", color: "#14311f" }}>{t.title}</h1>
      <p style={{ color: "#556", fontSize: "0.9rem", lineHeight: 1.6, margin: "0 0 1.25rem" }}>{t.body}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        <button
          type="button"
          onClick={() => (reset ? reset() : window.location.reload())}
          style={{
            minHeight: "2.9rem",
            borderRadius: "0.75rem",
            border: "none",
            background: "#1e6b3a",
            color: "#fff",
            fontSize: "1rem",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {t.reload}
        </button>
        <button
          type="button"
          onClick={() => void purgeKmCaches()}
          style={{
            minHeight: "2.9rem",
            borderRadius: "0.75rem",
            border: "1px solid #c9d8cd",
            background: "#fff",
            color: "#1e6b3a",
            fontSize: "0.95rem",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {t.clear}
        </button>
      </div>
      <p style={{ marginTop: "1.1rem", fontSize: "0.8rem", color: "#889" }}>{t.brand}</p>
    </main>
  );
}
