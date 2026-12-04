/**
 * GET /api/weather/geocode?q=<place text>
 * Proxy to Open-Meteo geocoding search (no API key needed).
 */
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface GeocodeApiResult {
  name?: string;
  latitude?: number;
  longitude?: number;
  admin1?: string;
  country?: string;
}

interface GeocodeApiResponse {
  results?: GeocodeApiResult[];
}

export interface GeocodePlace {
  name: string;
  lat: number;
  lon: number;
  admin1: string;
  country: string;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  if (q.length < 1 || q.length > 100) {
    return NextResponse.json({ error: "invalid_query" }, { status: 400 });
  }

  const api = new URL("https://geocoding-api.open-meteo.com/v1/search");
  api.searchParams.set("name", q);
  api.searchParams.set("count", "6");
  api.searchParams.set("language", "en");
  api.searchParams.set("format", "json");

  try {
    const res = await fetch(api, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`geocoding_status_${res.status}`);
    const j = (await res.json()) as GeocodeApiResponse;
    const results: GeocodePlace[] = (j.results ?? [])
      .filter(r => Number.isFinite(r.latitude) && Number.isFinite(r.longitude))
      .slice(0, 6)
      .map(r => ({
        name: String(r.name ?? ""),
        lat: Number(r.latitude),
        lon: Number(r.longitude),
        admin1: String(r.admin1 ?? ""),
        country: String(r.country ?? ""),
      }));
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "geocode_unavailable" }, { status: 502 });
  }
}
