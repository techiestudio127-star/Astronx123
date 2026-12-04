"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { useTheme } from "next-themes";
import {
  Home, Sprout, Mic, LineChart, User, ArrowLeft, Sun, Moon, Languages,
  CloudSun, Calculator, MapPinned, ScrollText, CalendarDays, GraduationCap,
  Siren, FileText, Leaf, Bug, FlaskConical, WifiOff, Wifi,
} from "lucide-react";
import { useAppStore, VIEW_TITLES, type View } from "@/lib/stores";
import { useI18n, LANGUAGES } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import Landing from "./landing";
import WelcomeSplash from "./welcome-splash";
import HomeView from "./home-view";
import FarmView from "./farm-view";
import AssistantView from "./assistant-view";
import MarketView from "./market-view";
import ProfileView from "./profile-view";
import CropRecommendView from "./features/crop-recommend";
import DiseaseDetectView from "./features/disease-detect";
import FertilizerView from "./features/fertilizer";
import WeatherView from "./features/weather";
import CalculatorView from "./features/calculator";
import MarketFinderView from "./features/market-finder";
import SchemesView from "./features/schemes";
import CalendarView from "./features/calendar";
import LearningView from "./features/learning";
import EmergencyView from "./features/emergency";
import ReportView from "./features/report";

const FEATURE_ITEMS: { view: View; icon: React.ElementType; key: "featCrop" | "featDisease" | "featFertilizer" | "featWeather" | "featPrices" | "featFinder" | "featCalculator" | "featSchemes" | "featCalendar" | "featLearning" | "featEmergency" | "featReport" }[] = [
  { view: "crop", icon: Sprout, key: "featCrop" },
  { view: "disease", icon: Bug, key: "featDisease" },
  { view: "fertilizer", icon: FlaskConical, key: "featFertilizer" },
  { view: "weather", icon: CloudSun, key: "featWeather" },
  { view: "market", icon: LineChart, key: "featPrices" },
  { view: "finder", icon: MapPinned, key: "featFinder" },
  { view: "calculator", icon: Calculator, key: "featCalculator" },
  { view: "schemes", icon: ScrollText, key: "featSchemes" },
  { view: "calendar", icon: CalendarDays, key: "featCalendar" },
  { view: "learning", icon: GraduationCap, key: "featLearning" },
  { view: "emergency", icon: Siren, key: "featEmergency" },
  { view: "report", icon: FileText, key: "featReport" },
];

const MAIN_ITEMS: { view: View; icon: React.ElementType; key: "navHome" | "navFarm" | "navAssistant" | "navMarket" | "navProfile" }[] = [
  { view: "home", icon: Home, key: "navHome" },
  { view: "farm", icon: Sprout, key: "navFarm" },
  { view: "assistant", icon: Mic, key: "navAssistant" },
  { view: "market", icon: LineChart, key: "navMarket" },
  { view: "profile", icon: User, key: "navProfile" },
];

export function Logo({ size = 36, onClick }: { size?: number; onClick?: () => void }) {
  const content = (
    <>
      <div className="relative rounded-xl bg-primary p-1.5 shadow-sm">
        <Leaf className="h-5 w-5 text-primary-foreground" aria-hidden />
      </div>
      <div className="leading-tight">
        <span className="text-lg font-bold text-primary">KrishiMitra</span>
        <span className="ml-1 rounded bg-accent px-1 text-[10px] font-bold text-accent-foreground">AI</span>
      </div>
      <span className="sr-only">KrishiMitra AI</span>
    </>
  );
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="flex items-center gap-2 rounded-lg transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Go back"
      >
        {content}
      </button>
    );
  }
  return <div className="flex items-center gap-2">{content}</div>;
}

export function LanguageSwitcher() {
  const { lang, setLang } = useI18n();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="touch-target gap-1.5 rounded-full" aria-label="Select language">
          <Languages className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">{LANGUAGES.find((l) => l.code === lang)?.native}</span>
          <span className="sm:hidden">{lang.toUpperCase()}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        {LANGUAGES.map((l) => (
          <DropdownMenuItem
            key={l.code}
            onClick={() => setLang(l.code)}
            className={cn("cursor-pointer text-base", l.code === lang && "font-bold text-primary")}
          >
            {l.native} <span className="ml-auto text-xs text-muted-foreground">{l.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <Button
      variant="outline"
      size="icon"
      className="touch-target rounded-full"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      aria-label="Toggle dark mode"
    >
      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}

function OnlineBadge() {
  const online = useAppStore((s) => s.online);
  const { t } = useI18n();
  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        online ? "bg-secondary/15 text-primary" : "bg-destructive/10 text-destructive"
      )}
      role="status"
    >
      {online ? <Wifi className="h-3 w-3" aria-hidden /> : <WifiOff className="h-3 w-3" aria-hidden />}
      <span className="hidden sm:inline">{online ? t("online") : t("offline")}</span>
    </div>
  );
}

export function AppHeader({ title }: { title?: string }) {
  const setEntered = useAppStore((s) => s.setEntered);
  const { t } = useI18n();
  /** "Go back" -> the landing page interface with the seed animation.
   *  ONE single control, visible on EVERY view (home included), so there is
  *  never a second look-alike arrow and never a view without it. */
  const goBackToLanding = () => {
    useAppStore.getState().setView("home");
    setEntered(false);
  };
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 no-print">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <Logo size={36} onClick={goBackToLanding} />
        <Button
          variant="outline"
          size="sm"
          className="touch-target shrink-0 gap-1.5 rounded-full px-3"
          onClick={goBackToLanding}
          aria-label={t("goHome")}
          title={t("goHome")}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span className="hidden md:inline">{t("goHome")}</span>
        </Button>
        {title ? <h1 className="ml-1 hidden truncate text-base font-semibold lg:block">{title}</h1> : null}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="hidden sm:block"><OnlineBadge /></div>
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}

function Sidebar() {
  const { view, setView } = useAppStore();
  const { t } = useI18n();
  return (
    <nav
      className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-1 overflow-y-auto border-r border-border/60 bg-sidebar px-3 py-4 lg:flex no-print"
      aria-label="Main navigation"
    >
      <div className="mb-4 px-2"><Logo size={40} /></div>
      {MAIN_ITEMS.map((item) => (
        <button
          key={item.view}
          onClick={() => setView(item.view)}
          className={cn(
            "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition-colors hover:bg-sidebar-accent",
            view === item.view && "bg-primary/10 text-primary"
          )}
          aria-current={view === item.view ? "page" : undefined}
        >
          <item.icon className="h-5 w-5 shrink-0" aria-hidden />
          {t(item.key)}
        </button>
      ))}
      <div className="mb-2 mt-4 px-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        AI Tools
      </div>
      {FEATURE_ITEMS.map((item) => (
        <button
          key={item.view}
          onClick={() => setView(item.view)}
          className={cn(
            "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition-colors hover:bg-sidebar-accent",
            view === item.view && "bg-primary/10 text-primary"
          )}
          aria-current={view === item.view ? "page" : undefined}
        >
          <item.icon className="h-5 w-5 shrink-0" aria-hidden />
          {t(item.key)}
        </button>
      ))}
    </nav>
  );
}

function BottomNav() {
  const { view, setView } = useAppStore();
  const { t } = useI18n();
  const items = MAIN_ITEMS.filter((m) => m.view !== "assistant");
  return (
    <nav
      className="sticky bottom-0 z-40 border-t border-border/60 bg-background/95 backdrop-blur safe-bottom lg:hidden no-print"
      aria-label="Bottom navigation"
    >
      <div className="grid grid-cols-5 items-stretch">
        {items.slice(0, 2).map((item) => (
          <NavBtn key={item.view} item={item} active={view === item.view} onClick={() => setView(item.view)} label={t(item.key)} />
        ))}
        <div className="relative flex justify-center">
          <button
            onClick={() => setView("assistant")}
            className={cn(
              "absolute -top-6 flex h-14 w-14 flex-col items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform active:scale-95",
              view === "assistant" && "ring-4 ring-primary/25"
            )}
            aria-label={t("navAssistant")}
            aria-current={view === "assistant" ? "page" : undefined}
          >
            <Mic className="h-6 w-6" aria-hidden />
          </button>
          <span className="mt-3 text-[10px] text-muted-foreground">{t("navAssistant")}</span>
        </div>
        {items.slice(2).map((item) => (
          <NavBtn key={item.view} item={item} active={view === item.view} onClick={() => setView(item.view)} label={t(item.key)} />
        ))}
      </div>
    </nav>
  );
}

function NavBtn({
  item, active, onClick, label,
}: {
  item: { view: View; icon: React.ElementType };
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[10px] font-medium transition-colors",
        active ? "text-primary" : "text-muted-foreground"
      )}
      aria-current={active ? "page" : undefined}
    >
      <item.icon className="h-5 w-5" aria-hidden />
      <span className="truncate">{label}</span>
    </button>
  );
}

function CurrentView() {
  const { view } = useAppStore();
  switch (view) {
    case "home": return <HomeView />;
    case "farm": return <FarmView />;
    case "assistant": return <AssistantView />;
    case "market": return <MarketView />;
    case "profile": return <ProfileView />;
    case "crop": return <CropRecommendView />;
    case "disease": return <DiseaseDetectView />;
    case "fertilizer": return <FertilizerView />;
    case "weather": return <WeatherView />;
    case "calculator": return <CalculatorView />;
    case "finder": return <MarketFinderView />;
    case "schemes": return <SchemesView />;
    case "calendar": return <CalendarView />;
    case "learning": return <LearningView />;
    case "emergency": return <EmergencyView />;
    case "report": return <ReportView />;
    default: return <HomeView />;
  }
}

export function AppShell() {
  const { view } = useAppStore();
  const setUser = useAppStore((s) => s.setUser);
  const setSessionChecked = useAppStore((s) => s.setSessionChecked);
  const setLang = useAppStore((s) => s.setLang);
  const lang = useAppStore((s) => s.lang);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (!data || !data.farmer) {
          // Session is gone (expired cookie, cleared storage) - clear the
          // stale persisted user so mobile users never see "Could not load
          // farm details" for a login that no longer exists.
          setUser(null);
          return;
        }
        setUser(data.farmer);
        // Apply the account language only when the farmer has not explicitly
        // picked one on this device (their in-app choice must survive reloads).
        const langTouched = useAppStore.getState().langTouched;
        if (
          !langTouched &&
          data.farmer.language &&
          ["kn", "hi", "en"].includes(data.farmer.language)
        ) {
          setLang(data.farmer.language);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setSessionChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [setUser, setSessionChecked]);

  const title = VIEW_TITLES[view];

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <AppHeader title={title[lang] ?? title.en} />
        <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-3 py-4 sm:px-4 sm:py-6">
          <CurrentView />
        </main>
        <BottomNav />
      </div>
    </div>
  );
}

export default function AppRoot() {
  const entered = useAppStore((s) => s.entered);
  return (
    <>
      <WelcomeSplash />
      {entered ? <AppShell /> : <Landing onEnter={() => useAppStore.getState().setEntered(true)} />}
    </>
  );
}
