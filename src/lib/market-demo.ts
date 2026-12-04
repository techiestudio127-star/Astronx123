/**
 * Deterministic demo data for market prices.
 * Used by /api/market/prices when DATA_GOV_API_KEY is not configured or the
 * live data.gov.in (AGMARKNET) fetch fails. Same inputs always produce the
 * same prices on the same day (hash-seeded mulberry32 PRNG).
 */
import { MARKETS, distanceKm, type MarketInfo } from "@/lib/karnataka";

export type Lang = "en" | "kn" | "hi";

export interface CropPriceRange {
  low: number;
  high: number;
}

/** Base price ranges in ₹/quintal (modal price roughly near the midpoint). */
export const BASE_PRICES: Record<string, CropPriceRange> = {
  Tomato: { low: 1200, high: 2600 },
  Onion: { low: 900, high: 2100 },
  Potato: { low: 1000, high: 1900 },
  Paddy: { low: 2100, high: 2400 },
  Wheat: { low: 2400, high: 2600 },
  Maize: { low: 2000, high: 2250 },
  Ragi: { low: 3600, high: 3900 },
  Jowar: { low: 3300, high: 3700 },
  Groundnut: { low: 6000, high: 6600 },
  Cotton: { low: 7000, high: 7600 },
  Chilli: { low: 12000, high: 26000 },
  "Pigeon Pea (Tur)": { low: 7000, high: 7600 },
  Soybean: { low: 4600, high: 5100 },
  Sunflower: { low: 6000, high: 6900 },
  Coconut: { low: 1600, high: 2600 },
  Arecanut: { low: 32000, high: 46000 },
  Banana: { low: 800, high: 1600 },
  Mango: { low: 3000, high: 6500 },
  Grapes: { low: 5000, high: 8500 },
  "Green Chilli": { low: 4000, high: 9000 },
};

export const DEMO_NOTE: Record<Lang, string> = {
  en: "Demo prices for demonstration. Configure DATA_GOV_API_KEY to show live AGMARKNET prices.",
  kn: "ಇದು ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಬೆಲೆಗಳು. ನೇರ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳಿಗೆ DATA_GOV_API_KEY ಅನ್ನು ಸಂರಚಿಸಿ.",
  hi: "यह डेमो कीमतें हैं। लाइव मंडी भाव के लिए DATA_GOV_API_KEY सेट करें।",
};

export const LIVE_NOTE: Record<Lang, string> = {
  en: "Live mandi prices from AGMARKNET (data.gov.in).",
  kn: "AGMARKNET (data.gov.in) ನಿಂದ ನೇರ ಮಂಡಿ ಬೆಲೆಗಳು.",
  hi: "AGMARKNET (data.gov.in) से लाइव मंडी भाव।",
};

/** FNV-1a style string hash -> 32-bit unsigned seed. */
function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic PRNG in [0,1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Date string (YYYY-MM-DD) in IST, offset by dayOffset days from today. */
export function istDate(dayOffset = 0): string {
  const ms = Date.now() + 5.5 * 3600 * 1000 + dayOffset * 86400000;
  return new Date(ms).toISOString().slice(0, 10);
}

/** A price date older than 3 days (IST) is considered stale for "live" labels. */
export function isStalePriceDate(priceDate: string, maxAgeDays = 3): boolean {
  const t = Date.parse(`${priceDate}T00:00:00Z`);
  if (Number.isNaN(t)) return true;
  const today = Date.parse(`${istDate(0)}T00:00:00Z`);
  return today - t > maxAgeDays * 86400000;
}

function round5(n: number): number {
  return Math.max(1, Math.round(n / 5) * 5);
}

/**
 * Deterministic modal price (₹/quintal) for one crop at one market on one date.
 * Combines a per-(crop,market) level, a gentle ~30-day sine trend and a small
 * day-to-day drift, so series look realistic and repeat for the same day.
 */
export function modalPriceFor(date: string, crop: string, market: string): number {
  const range = BASE_PRICES[crop];
  if (!range) return 0;
  const meta = mulberry32(hashSeed(`${crop}|${market}`));
  const marketFactor = 0.92 + meta() * 0.16;
  const phase = meta() * Math.PI * 2;
  const dayIndex = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);
  const trend = Math.sin((dayIndex / 30) * Math.PI * 2 + phase) * 0.07;
  const dayRng = mulberry32(hashSeed(`${date}|${crop}|${market}`));
  const drift = (dayRng() - 0.5) * 0.05;
  const base = (range.low + range.high) / 2;
  return round5(base * marketFactor * (1 + trend) * (1 + drift));
}

/**
 * Markets used for demo rows: those in the requested district first; if fewer
 * than 5, pad with the geographically nearest markets; final fallback is all
 * markets. Capped at 12 rows.
 */
export function pickMarkets(district: string | null): MarketInfo[] {
  if (!district) return MARKETS.slice(0, 12);
  const d = district.trim().toLowerCase();
  const inDistrict = MARKETS.filter(m => m.district.toLowerCase().includes(d));
  if (inDistrict.length === 0) return MARKETS.slice(0, 12);
  if (inDistrict.length >= 5) return inDistrict.slice(0, 12);
  const anchor = inDistrict[0];
  const nearest = MARKETS
    .filter(m => m.id !== anchor.id)
    .sort(
      (a, b) =>
        distanceKm(anchor.lat, anchor.lon, a.lat, a.lon) -
        distanceKm(anchor.lat, anchor.lon, b.lat, b.lon)
    )
    .slice(0, 5 - inDistrict.length);
  return [...inDistrict, ...nearest];
}

export interface DemoRow {
  crop: string;
  market: string;
  district: string;
  min: number;
  max: number;
  modal: number;
  unit: string;
}

export interface DemoData {
  rows: DemoRow[];
  history: { date: string; modal: number }[];
  priceDate: string;
}

/**
 * Demo price rows for a crop (+district) priced "yesterday" IST, plus a
 * 30-day district-averaged modal price history ending at priceDate.
 */
export function demoMarketData(crop: string, district: string | null): DemoData {
  const priceDate = istDate(-1);
  const markets = pickMarkets(district);

  const rows: DemoRow[] = markets.map(m => {
    const modal = modalPriceFor(priceDate, crop, m.name);
    const r = mulberry32(hashSeed(`${priceDate}|${crop}|${m.name}|spread`));
    const spreadDown = 0.04 + r() * 0.08;
    const spreadUp = spreadDown * (0.8 + r() * 0.6);
    return {
      crop,
      market: m.name,
      district: m.district,
      min: round5(modal * (1 - spreadDown)),
      max: round5(modal * (1 + spreadUp)),
      modal,
      unit: "₹/quintal",
    };
  });

  const history: { date: string; modal: number }[] = [];
  for (let i = -30; i <= -1; i++) {
    const date = istDate(i);
    const sum = markets.reduce((acc, m) => acc + modalPriceFor(date, crop, m.name), 0);
    history.push({ date, modal: Math.round(sum / markets.length) });
  }

  return { rows, history, priceDate };
}
