/**
 * GET /api/weather/geocode?q=<place text>
 *
 * 1. Open-Meteo geocoding search (worldwide, Latin-script friendly).
 * 2. Built-in Karnataka fallback (all 31 districts + major taluks with
 *    English/Kannada/Hindi names) - this makes searches like "ಮೈಸೂರು",
 *    "मैसूर" or "Mysuru" work even when Open-Meteo returns nothing.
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

/** Karnataka districts + key taluks: [english, kannada, hindi, lat, lon]. */
const KN_PLACES: [string, string, string, number, number][] = [
  ["Bengaluru", "ಬೆಂಗಳೂರು", "बेंगलुरु", 12.9716, 77.5946],
  ["Bengaluru Urban", "ಬೆಂಗಳೂರು ನಗರ", "बेंगलुरु शहर", 12.9716, 77.5946],
  ["Bengaluru Rural", "ಬೆಂಗಳೂರು ಗ್ರಾಮೀಣ", "बेंगलुरु ग्रामीण", 13.2299, 77.5829],
  ["Devanahalli", "ದೇವನಹಳ್ಳಿ", "देवनहल्ली", 13.2432, 77.7135],
  ["Mysuru", "ಮೈಸೂರು", "मैसूर", 12.2958, 76.6394],
  ["Mandya", "ಮಂಡ್ಯ", "मंड्य", 12.9043, 76.9181],
  ["Hassan", "ಹಾಸನ", "हासन", 13.0098, 76.096],
  ["Tumakuru", "ತುಮಕೂರು", "तुमकूर", 13.3409, 77.101],
  ["Kolar", "ಕೋಲಾರ", "कोलार", 13.1362, 78.1291],
  ["Chikkaballapur", "ಚಿಕ್ಕಬಳ್ಳಾಪುರ", "चिक्कबल्लापुर", 13.4353, 77.7315],
  ["Ramanagara", "ರಾಮನಗರ", "रामनगर", 12.722, 77.28],
  ["Shivamogga", "ಶಿವಮೊಗ್ಗ", "शिवमोग्गा", 13.9299, 75.5681],
  ["Davanagere", "ದಾವಣಗೆರೆ", "दावणगेरे", 14.4644, 75.9218],
  ["Chitradurga", "ಚಿತ್ರದುರ್ಗ", "चित्रदुर्ग", 14.2251, 76.398],
  ["Ballari", "ಬಳ್ಳಾರಿ", "बल्लारी", 15.155, 76.9206],
  ["Koppal", "ಕೊಪ್ಪಳ", "कोप्पल", 15.345, 76.1532],
  ["Raichur", "ರಾಯಚೂರು", "रायचूर", 16.212, 77.3566],
  ["Yadgir", "ಯಾದಗಿರಿ", "यादगीर", 16.77, 77.14],
  ["Kalaburagi", "ಕಲಬುರಗಿ", "कलबुरगी", 17.3293, 76.8343],
  ["Bidar", "ಬೀದರ್", "बीदर", 17.91, 77.52],
  ["Vijayapura", "ವಿಜಯಪುರ", "विजयपुर", 16.8302, 75.71],
  ["Bagalkot", "ಬಾಗಲಕೋಟೆ", "बागलकोट", 16.1818, 75.7004],
  ["Belagavi", "ಬೆಳಗಾವಿ", "बेलगाव", 15.8497, 74.4977],
  ["Dharwad", "ಧಾರವಾಡ", "धारवाड", 15.4589, 74.9855],
  ["Gadag", "ಗದಗ", "गदग", 15.4315, 75.642],
  ["Haveri", "ಹಾವೇರಿ", "हावेरी", 14.8101, 75.4007],
  ["Hubballi", "ಹುಬ್ಬಳ್ಳಿ", "हुबली", 15.3647, 75.124],
  ["Uttara Kannada", "ಉತ್ತರ ಕನ್ನಡ", "उत्तर कन्नड़", 14.8138, 74.1211],
  ["Karwar", "ಕಾರವಾರ", "कारवार", 14.8138, 74.1211],
  ["Udupi", "ಉಡುಪಿ", "उडुपी", 13.3409, 74.7421],
  ["Dakshina Kannada", "ದಕ್ಷಿಣ ಕನ್ನಡ", "दक्षिण कन्नड़", 12.8716, 74.8416],
  ["Mangaluru", "ಮಂಗಳೂರು", "मंगलुरु", 12.9141, 74.856],
  ["Kodagu", "ಕೊಡಗು", "कोडगु", 12.4244, 75.7382],
  ["Madikeri", "ಮಡಿಕೇರಿ", "मडीकेरी", 12.4244, 75.7382],
  ["Chikkamagaluru", "ಚಿಕ್ಕಮಗಳೂರು", "चिक्कमगलूर", 13.3189, 75.772],
  ["Chamarajanagar", "ಚಾಮರಾಜನಗರ", "चामराजनगर", 11.9262, 76.8957],
  ["Vijayanagara", "ವಿಜಯನಗರ", "विजयनगर", 15.2403, 76.393],
  ["Hospete", "ಹೊಸಪೇಟೆ", "होस्पेट", 15.2688, 76.3883],
  ["Byadgi", "ಬ್ಯಾಡಗಿ", "ब्यादगी", 14.8266, 75.4895],
  ["Sirsi", "ಸಿರ್ಸಿ", "सिर्सी", 14.6169, 74.8358],
  ["Bhadravati", "ಭದ್ರಾವತಿ", "भद्रावती", 13.8296, 75.7062],
];

function localSearch(q: string): GeocodePlace[] {
  const ql = q.toLowerCase();
  const out: GeocodePlace[] = [];
  for (const [en, kn, hi, lat, lon] of KN_PLACES) {
    if (
      en.toLowerCase().includes(ql) ||
      kn.includes(q) ||
      hi.includes(q) ||
      ql.includes(en.toLowerCase())
    ) {
      out.push({ name: en, lat, lon, admin1: "Karnataka", country: "India" });
    }
  }
  // Deduplicate by lat/lon
  const seen = new Set<string>();
  return out.filter((p) => {
    const key = `${p.lat},${p.lon}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  if (q.length < 1 || q.length > 100) {
    return NextResponse.json({ error: "invalid_query" }, { status: 400 });
  }

  let results: GeocodePlace[] = [];

  try {
    const api = new URL("https://geocoding-api.open-meteo.com/v1/search");
    api.searchParams.set("name", q);
    api.searchParams.set("count", "6");
    api.searchParams.set("language", "en");
    api.searchParams.set("format", "json");

    const res = await fetch(api, { signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      const j = (await res.json()) as GeocodeApiResponse;
      results = (j.results ?? [])
        .filter(r => Number.isFinite(r.latitude) && Number.isFinite(r.longitude))
        .slice(0, 6)
        .map(r => ({
          name: String(r.name ?? ""),
          lat: Number(r.latitude),
          lon: Number(r.longitude),
          admin1: String(r.admin1 ?? ""),
          country: String(r.country ?? ""),
        }));
    }
  } catch {
    /* fall through to local results */
  }

  // Indic-script queries and missed lookups: use the built-in Karnataka map
  const hasIndic = /[\u0C80-\u0CFF\u0900-\u097F]/.test(q);
  if (results.length === 0 || (hasIndic && !results.some((r) => r.country === "India"))) {
    const local = localSearch(q);
    if (local.length > 0) {
      // Put Karnataka matches first when Open-Meteo returned foreign ones
      results = hasIndic ? local : [...local, ...results].slice(0, 6);
    }
  }

  return NextResponse.json({ results: results.slice(0, 6) });
}
