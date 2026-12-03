/**
 * Shared AGMARKNET (data.gov.in) client used by /api/market/prices and
 * /api/market/sync.
 *
 * Dataset: "Current Daily Price of Various Commodities from Various Markets"
 * (AGMARKNET daily mandi prices), resource id 35985678-0d79-4b0a-b223-96512b5be30f.
 * API key is the free DATA_GOV_API_KEY from https://data.gov.in.
 *
 * Records use fields such as: state, district, market, commodity, variety,
 * grade, arrival_date, min_price, max_price, modal_price (older exports use
 * "Price Date", "Min_Price" etc. - both spellings are handled).
 */

export const AGMARKNET_RESOURCE_ID = "35985678-0d79-4b0a-b223-96512b5be30f";

export interface MandiPriceRow {
  commodity: string;
  market: string;
  district: string;
  state: string;
  min: number;
  max: number;
  modal: number;
  unit: string;
  priceDate: string; // YYYY-MM-DD
}

export interface AgmarknetResult {
  rows: MandiPriceRow[];
  fetchedAt: string;
}

type DataGovRecord = Record<string, unknown>;

function field(rec: DataGovRecord, keys: string[]): string {
  for (const k of keys) {
    const v = rec[k];
    if (v !== undefined && v !== null && String(v).trim() !== "") return String(v).trim();
  }
  return "";
}

function toNum(v: unknown): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : NaN;
}

/** Parse AGMARKNET date strings (DD/MM/YYYY, YYYY-MM-DD, DD-MM-YYYY) to ISO. */
export function parsePriceDate(s: string): string | null {
  if (!s) return null;
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }
  const t = Date.parse(s);
  if (!Number.isNaN(t)) return new Date(t).toISOString().slice(0, 10);
  return null;
}

/**
 * Fetch the latest Karnataka mandi prices from data.gov.in.
 * Throws on network/HTTP errors; returns rows possibly empty when the
 * dataset has no current records.
 */
export async function fetchAgmarknetKarnataka(apiKey: string): Promise<AgmarknetResult> {
  const api = new URL(`https://api.data.gov.in/resource/${AGMARKNET_RESOURCE_ID}`);
  api.searchParams.set("api-key", apiKey);
  api.searchParams.set("filters[state]", "Karnataka");
  api.searchParams.set("limit", "5000");
  api.searchParams.set("format", "json");

  const res = await fetch(api, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`data_gov_status_${res.status}`);
  const j = (await res.json()) as { records?: DataGovRecord[] };
  const records = Array.isArray(j.records) ? j.records : [];

  const rows: MandiPriceRow[] = [];
  for (const rec of records) {
    const commodity = field(rec, ["Commodity", "commodity", "Crop", "crop"]);
    const market = field(rec, ["Market", "market", "Market_Name", "market_name"]);
    const district = field(rec, ["District", "district"]);
    const state = field(rec, ["State", "state"]) || "Karnataka";
    const min = toNum(rec["Min_Price"] ?? rec["min_price"]);
    const max = toNum(rec["Max_Price"] ?? rec["max_price"]);
    const modal = toNum(rec["Modal_Price"] ?? rec["modal_price"]);
    const priceDate = parsePriceDate(
      field(rec, ["Arrival_Date", "arrival_date", "Price Date", "Price_Date", "price_date", "PriceDate"])
    );

    if (!commodity || !market || !Number.isFinite(modal) || !priceDate) continue;
    if (state && !state.toLowerCase().includes("karnataka")) continue;

    rows.push({
      commodity,
      market,
      district: district || "Karnataka",
      state: "Karnataka",
      min: Number.isFinite(min) ? Math.round(min) : Math.round(modal * 0.92),
      max: Number.isFinite(max) ? Math.round(max) : Math.round(modal * 1.08),
      modal: Math.round(modal),
      unit: "₹/quintal",
      priceDate,
    });
  }

  return { rows, fetchedAt: new Date().toISOString() };
}
