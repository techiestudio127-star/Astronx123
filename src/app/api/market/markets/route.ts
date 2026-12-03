/**
 * GET /api/market/markets?lat=&lon=&district=&crop=
 * Lists APMC markets/mandis from src/lib/karnataka.ts.
 * - With valid lat/lon: adds distanceKm, sorts by distance, returns nearest 15.
 * - With district: case-insensitive "contains" filter.
 * - With crop: keeps all markets but flags hasCrop (crop sold there or not).
 */
import { NextResponse } from "next/server";
import { MARKETS, distanceKm } from "@/lib/karnataka";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const latRaw = url.searchParams.get("lat");
  const lonRaw = url.searchParams.get("lon");
  const district = (url.searchParams.get("district") ?? "").trim();
  const crop = (url.searchParams.get("crop") ?? "").trim();

  const lat = latRaw !== null ? Number(latRaw) : NaN;
  const lon = lonRaw !== null ? Number(lonRaw) : NaN;
  const hasPoint =
    Number.isFinite(lat) && Number.isFinite(lon) &&
    lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;

  let list: (typeof MARKETS[number] & { distanceKm?: number; hasCrop?: boolean })[] =
    MARKETS.slice();

  if (hasPoint) {
    list = list
      .map(m => ({ ...m, distanceKm: distanceKm(lat, lon, m.lat, m.lon) }))
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0))
      .slice(0, 15);
  } else if (district) {
    const d = district.toLowerCase();
    list = list.filter(m => m.district.toLowerCase().includes(d));
  }

  if (crop) {
    const c = crop.toLowerCase();
    list = list.map(m => ({
      ...m,
      hasCrop: m.crops.some(x => x.toLowerCase().includes(c)),
    }));
  }

  return NextResponse.json({ markets: list });
}
