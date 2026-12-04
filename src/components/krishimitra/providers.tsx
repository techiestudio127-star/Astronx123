"use client";

import React, { useEffect, useState } from "react";
import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider } from "@/lib/i18n";
import { useAppStore } from "@/lib/stores";

/* ---- global install-prompt capture (PWA) ----
 * `beforeinstallprompt` is a ONE-SHOT event that Chrome fires early on page
 * load - usually long before the Profile view (the only place that used to
 * listen for it) is ever mounted. Once missed, the native install dialog can
 * never be shown again, which is why the Install button "did nothing".
 * We capture it once here, at app startup, and expose it globally so the
 * Profile card can prompt() it at any time later in the session.
 */
export type KmInstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

interface KmWindow extends Window {
  __kmInstallPrompt?: KmInstallEvent | null;
}

export function getInstallPrompt(): KmInstallEvent | null {
  if (typeof window === "undefined") return null;
  return (window as KmWindow).__kmInstallPrompt ?? null;
}

export function consumeInstallPrompt(): KmInstallEvent | null {
  if (typeof window === "undefined") return null;
  const w = window as KmWindow;
  const e = w.__kmInstallPrompt ?? null;
  w.__kmInstallPrompt = null;
  return e;
}

/** Drop the global one-shot event (it cannot be prompt()-ed twice). */
export function clearInstallPrompt() {
  if (typeof window === "undefined") return;
  (window as KmWindow).__kmInstallPrompt = null;
}

function InstallPromptCapture() {
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      (window as KmWindow).__kmInstallPrompt = e as KmInstallEvent;
      // Let any mounted UI (profile card) know a native prompt is ready.
      window.dispatchEvent(new Event("km-install-available"));
    };
    const onInstalled = () => {
      (window as KmWindow).__kmInstallPrompt = null;
      window.dispatchEvent(new Event("km-install-available"));
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return null;
}

function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    const onLoad = () => {
      // Register in every environment (dev included). The worker is
      // network-first for HTML and only caches immutable bundles, so it can
      // never serve a stale app, and a registered worker is what makes
      // Chrome/Edge fire the `beforeinstallprompt` event used by the
      // profile Install card.
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          // If an updated worker is waiting, activate it right away.
          if (reg.waiting) {
            reg.waiting.postMessage({ type: "SKIP_WAITING" });
          }
          reg.addEventListener("updatefound", () => {
            const installing = reg.installing;
            installing?.addEventListener("statechange", () => {
              if (installing.state === "installed" && navigator.serviceWorker.controller) {
                installing.postMessage({ type: "SKIP_WAITING" });
              }
            });
          });
        })
        .catch(() => {
          /* SW is optional - never block the app */
        });

      // When the new worker takes control (cache purge + fresh assets),
      // reload once so the page runs the updated bundle seamlessly.
      const reloaded = sessionStorage.getItem("km-sw-reload") === "1";
      if (!reloaded) {
        let didReload = false;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (didReload) return;
          didReload = true;
          try {
            sessionStorage.setItem("km-sw-reload", "1");
          } catch {
            /* ignore */
          }
          window.location.reload();
        });
      }
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad);
    return () => window.removeEventListener("load", onLoad);
  }, []);
  return null;
}

function OnlineIndicator() {
  const setOnline = useAppStore((s) => s.setOnline);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [setOnline]);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
        <I18nProvider>
          <InstallPromptCapture />
          <ServiceWorkerRegister />
          <OnlineIndicator />
          {children}
        </I18nProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
