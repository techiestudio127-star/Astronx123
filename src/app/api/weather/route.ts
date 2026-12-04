/**
 * GET /api/weather?lat=..&lon=..&lang=kn|hi|en
 *
 * Multi-provider weather with automatic failover:
 *   1. Open-Meteo (7-day, precipitation probabilities)
 *      - treats HTTP-200 `{"error":true,"reason":"..."}` rate-limit bodies as
 *        failures (this was the bug: a shared daily limit silently produced
 *        "0°C, Clear sky" payloads)
 *   2. MET Norway (met.no) locationforecast 2.0 compact - hourly timeseries
 *      aggregated into daily entries (no API key, UA required)
 *   3. wttr.in JSON - current + 3-day forecast (no API key)
 *
 * Localized conditions, alerts and farming tips are computed server-side.
 * 10-minute module-level cache keyed by lat/lon/lang/provider.
 */
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type Lang = "en" | "kn" | "hi";

type CondKey =
  | "clear"
  | "partly"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "heavyRain"
  | "snow"
  | "thunder";

const CONDITION_TEXT: Record<Lang, Record<CondKey, string>> = {
  en: {
    clear: "Clear sky",
    partly: "Partly cloudy",
    cloudy: "Cloudy",
    fog: "Fog",
    drizzle: "Drizzle",
    rain: "Rain",
    heavyRain: "Heavy rain",
    snow: "Snow",
    thunder: "Thunderstorm",
  },
  kn: {
    clear: "ಸ್ಪಷ್ಟ ಆಕಾಶ",
    partly: "ಭಾಗಶಃ ಮೋಡ ಕವಿದ",
    cloudy: "ಮೋಡ ಕವಿದ",
    fog: "ಮಂಜು",
    drizzle: "ಸಣ್ಣ ಮಳೆ",
    rain: "ಮಳೆ",
    heavyRain: "ಭಾರೀ ಮಳೆ",
    snow: "ಹಿಮ",
    thunder: "ಗುಡುಗು ಮಳೆ",
  },
  hi: {
    clear: "साफ़ आसमान",
    partly: "आंशिक बादल",
    cloudy: "बादल",
    fog: "कोहरा",
    drizzle: "बूंदाबांदी",
    rain: "बारिश",
    heavyRain: "तेज़ बारिश",
    snow: "बर्फ़",
    thunder: "तूफ़ानी बारिश",
  },
};

type AlertKey = "spray" | "heavyRain" | "heat" | "irrigation" | "wind" | "harvest";

interface AlertText {
  level: "info" | "warning" | "danger";
  title: string;
  message: string;
}

const ALERT_TEXT: Record<Lang, Record<AlertKey, AlertText>> = {
  en: {
    spray: {
      level: "warning",
      title: "Rain expected - avoid spraying",
      message:
        "Rain likely in the next 2 days ({p}% chance). Do not spray pesticide or fertilizer now - rain will wash it off. If needed, spray early morning today, or wait for 1-2 dry days after the rain.",
    },
    heavyRain: {
      level: "danger",
      title: "Heavy rain alert",
      message:
        "Heavy rain (about {mm} mm) expected on {date}. Clear field drains, support tall crops with stakes, and move harvested crop to a safe dry place.",
    },
    heat: {
      level: "danger",
      title: "Heat wave alert",
      message:
        "Very hot day ({t}°C) expected. Irrigate in the evening, mulch fields with straw to keep soil moist, and avoid working outside at midday.",
    },
    irrigation: {
      level: "info",
      title: "Good time to irrigate",
      message:
        "No rain expected for the next 3 days and the air is dry (humidity {h}%). Check soil moisture and irrigate your crops.",
    },
    wind: {
      level: "warning",
      title: "Strong wind warning",
      message:
        "Wind is strong ({w} km/h). Avoid spraying today - droplets will drift away. Support young plants if possible.",
    },
    harvest: {
      level: "info",
      title: "Good harvest window",
      message:
        "After recent rain, the next 2 days are dry (rain chance below 25%). A good window to harvest and dry your produce.",
    },
  },
  kn: {
    spray: {
      level: "warning",
      title: "ಮಳೆಯಾಗುವ ಸಾಧ್ಯತೆ - ಸಿಂಪರಣೆ ಮಾಡಬೇಡಿ",
      message:
        "ಮುಂದಿನ 2 ದಿನಗಳಲ್ಲಿ ಮಳೆಯಾಗುವ ಸಾಧ್ಯತೆ {p}% ಇದೆ. ಈಗ ಕೀಟನಾಶಕ ಅಥವಾ ಗೊಬ್ಬರ ಸಿಂಪರಣೆ ಮಾಡಬೇಡಿ - ಮಳೆ ಅದನ್ನು ತೊಳ್ಳಿಸಿಬಿಡುತ್ತದೆ. ಅಗತ್ಯವಿದ್ದರೆ ಇಂದು ಬೆಳಗ್ಗೆ ಸಿಂಪರಣೆ ಮಾಡಿ ಅಥವಾ ಮಳೆ ನಿಂತ ನಂತರ 1-2 ಒಣ ದಿನಗಳು ಕಾಯಿರಿ.",
    },
    heavyRain: {
      level: "danger",
      title: "ಭಾರೀ ಮಳೆ ಎಚ್ಚರಿಕೆ",
      message:
        "{date} ರಂದು ಭಾರೀ ಮಳೆ (ಸುಮಾರು {mm} ಮಿಮೀ) ನಿರೀಕ್ಷಿಸಲಾಗಿದೆ. ಹೊಲದ ಚರಂಡಿಗಳನ್ನು ಸ್ವಚ್ಛಗೊಳಿಸಿ, ಎತ್ತರದ ಬೆಳೆಗಳಿಗೆ ಆಧಾರ ಕೊಡಿ ಮತ್ತು ಕೊಯ್ದ ಬೆಳೆಯನ್ನು ಸುರಕ್ಷಿತ ಒಣ ಸ್ಥಳಕ್ಕೆ ಸರಿಸಿ.",
    },
    heat: {
      level: "danger",
      title: "ಬಿಸಿಲ ಎಚ್ಚರಿಕೆ",
      message:
        "{t}°C ವರೆಗೆ ಬೆಳೆಯುವ ಸಾಧ್ಯತೆ ಇದೆ. ಸಂಜೆ ವೇಳೆ ನೀರು ಹಾಯಿಸಿ, ಮಣ್ಣಿನ ತೇವಾಂಶ ಉಳಿಸಲು ಹೊಲದಲ್ಲಿ ಹುಲ್ಲಿನ ಹಾಸು (ಮಲ್ಚ್) ಹಾಕಿ ಮತ್ತು ಮಧ್ಯಾಹ್ನ ಹೊರಗಿನ ಕೆಲಸ ತಪ್ಪಿಸಿ.",
    },
    irrigation: {
      level: "info",
      title: "ನೀರು ಹಾಯಿಸಲು ಉತ್ತಮ ಸಮಯ",
      message:
        "ಮುಂದಿನ 3 ದಿನ ಮಳೆಯ ಸಾಧ್ಯತೆ ಕಡಿಮೆ ಮತ್ತು ಗಾಳಿ ಒಣಗಿದೆ (ಆರ್ದ್ರತೆ {h}%). ಮಣ್ಣಿನ ತೇವಾಂಶ ಪರಿಶೀಲಿಸಿ ಬೆಳೆಗಳಿಗೆ ನೀರು ಹಾಯಿಸಿ.",
    },
    wind: {
      level: "warning",
      title: "ಬಲವಾದ ಗಾಳಿ ಎಚ್ಚರಿಕೆ",
      message:
        "ಗಾಳಿ ಬಲವಾಗಿದೆ ({w} ಕಿಮೀ/ಗಂ). ಇಂದು ಸಿಂಪರಣೆ ಮಾಡಬೇಡಿ - ಔಷಧ ಹಿಂಬದಿಗೆ ಹರಿದು ಹೋಗುತ್ತದೆ. ಸಾಧ್ಯವಾದರೆ ಎಳೆ ಸಸ್ಯಗಳಿಗೆ ಆಧಾರ ಕೊಡಿ.",
    },
    harvest: {
      level: "info",
      title: "ಕೊಯ್ಲಿಗೆ ಉತ್ತಮ ಅವಕಾಶ",
      message:
        "ಇತ್ತೀಚಿನ ಮಳೆಯ ನಂತರ ಮುಂದಿನ 2 ದಿನ ಒಣ ದಿನಗಳು (ಮಳೆ ಸಾಧ್ಯತೆ 25% ಕ್ಕಿಂತ ಕಡಿಮೆ). ಬೆಳೆ ಕೊಯ್ದು ಒಣಗಿಸಲು ಇದು ಉತ್ತಮ ಸಮಯ.",
    },
  },
  hi: {
    spray: {
      level: "warning",
      title: "बारिश की संभावना - छिड़काव न करें",
      message:
        "अगले 2 दिनों में {p}% बारिश की संभावना है। अभी कीटनाशक या खाद का छिड़काव न करें - बारिश इसे बहा देगी। ज़रूरत हो तो आज सुबह-सुबह छिड़काव करें या बारिश के बाद 1-2 सूखे दिनों तक इंतज़ार करें।",
    },
    heavyRain: {
      level: "danger",
      title: "भारी बारिश की चेतावनी",
      message:
        "{date} को भारी बारिश (लगभग {mm} मिमी) की संभावना है। खेत के नाले साफ़ करें, लंबी फसलों को सहारा दें और कटी हुई फसल को सुरक्षित सूखी जगह पर रखें।",
    },
    heat: {
      level: "danger",
      title: "लू (गर्मी) की चेतावनी",
      message:
        "तापमान {t}°C तक पहुँच सकता है। शाम को सिंचाई करें, मिट्टी की नमी बनाए रखने के लिए खेत में पुआल की परत (मल्च) डालें और दोपहर में बाहर काम करने से बचें।",
    },
    irrigation: {
      level: "info",
      title: "सिंचाई का उचित समय",
      message:
        "अगले 3 दिन बारिश की संभावना कम है और हवा सूखी है (नमी {h}%)। मिट्टी की नमी जाँचें और फसलों की सिंचाई करें।",
    },
    wind: {
      level: "warning",
      title: "तेज़ हवा की चेतावनी",
      message:
        "हवा तेज़ है ({w} किमी/घंटा)। आज छिड़काव न करें - दवा बह जाएगी। हो सके तो छोटे पौधों को सहारा दें।",
    },
    harvest: {
      level: "info",
      title: "कटाई का अच्छा समय",
      message:
        "हाल की बारिश के बाद अगले 2 दिन सूखे हैं (बारिश की संभावना 25% से कम)। फसल काटने और सुखाने के लिए यह अच्छा समय है।",
    },
  },
};

type TipKey =
  | "spray"
  | "drain"
  | "mulch"
  | "fungal"
  | "irrigation"
  | "harvest"
  | "wind"
  | "forecast"
  | "storage"
  | "general";

const TIP_TEXT: Record<Lang, Record<TipKey, string>> = {
  en: {
    spray: "Avoid spraying today; spray early morning or late evening when wind is calm.",
    drain: "Rain is likely - clear field drains so water does not stand around crop roots.",
    mulch: "Hot days ahead - mulch with straw and irrigate in the evening to save water.",
    fungal: "Humid weather raises fungus risk. Check plants for leaf spots and rust.",
    irrigation: "Soil may dry out soon - plan irrigation within the next 2-3 days.",
    harvest: "Dry days ahead - a good time to harvest, dry and store produce safely.",
    wind: "If wind rises above 25 km/h, give stakes or support to banana and tall crops.",
    forecast: "Check the weather forecast every morning before planning field work.",
    storage: "Store harvested produce in a dry, airy place to avoid mould.",
    general: "Check soil moisture with your finger before irrigating.",
  },
  kn: {
    spray: "ಇಂದು ಸಿಂಪರಣೆ ತಪ್ಪಿಸಿ; ಗಾಳಿ ಕಡಿಮೆ ಇರುವ ಬೆಳಗ್ಗೆ ಅಥವಾ ಸಂಜೆ ವೇಳೆ ಸಿಂಪರಣೆ ಮಾಡಿ.",
    drain: "ಮಳೆಯಾಗುವ ಸಾಧ್ಯತೆ ಇದೆ - ಬೇರುಗಳ ಬಳಿ ನೀರು ನಿಲ್ಲದಂತೆ ಹೊಲದ ಚರಂಡಿಗಳನ್ನು ಸ್ವಚ್ಛಗೊಳಿಸಿ.",
    mulch: "ಬಿಸಿಲಿನ ದಿನಗಳು ಬರುತ್ತಿವೆ - ಹುಲ್ಲಿನ ಹಾಸು ಹಾಕಿ ಮತ್ತು ಸಂಜೆ ವೇಳೆ ನೀರು ಹಾಯಿಸಿ.",
    fungal: "ಆರ್ದ್ರ ವಾತಾವರಣದಲ್ಲಿ ಶಿಲೀಂಧ್ರ (ಫಂಗಸ್) ಖತರೆ ಹೆಚ್ಚು. ಎಲೆಗಳಲ್ಲಿ ಕಲೆ ಮತ್ತು ತುಕ್ಕು ಪರಿಶೀಲಿಸಿ.",
    irrigation: "ಮಣ್ಣು ಬೇಕ ಒಣಗಬಹುದು - ಮುಂದಿನ 2-3 ದಿನದಲ್ಲಿ ನೀರಾವರಿ ಯೋಜಿಸಿ.",
    harvest: "ಒಣ ದಿನಗಳು ಬರುತ್ತಿವೆ - ಬೆಳೆ ಕೊಯ್ದು, ಒಣಗಿಸಿ ಸುರಕ್ಷಿತವಾಗಿ ಶೇಖರಿಸಲು ಉತ್ತಮ ಸಮಯ.",
    wind: "ಗಾಳಿ 25 ಕಿಮೀ/ಗಂ ಮೀರಿದರೆ ಎತ್ತರದ ಬೆಳೆಗಳಿಗೆ ಗೂಟ ಅಥವಾ ಆಧಾರ ಕೊಡಿ.",
    forecast: "ಹೊಲದ ಕೆಲಸ ಯೋಜಿಸುವ ಮೊದಲು ಪ್ರತಿ ಬೆಳಗ್ಗೆ ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ ನೋಡಿ.",
    storage: "ಕೊಯ್ದ ಬೆಳೆಯನ್ನು ಒಣ ಮತ್ತು ಗಾಳಿ ಇರುವ ಸ್ಥಳದಲ್ಲಿ ಶೇಖರಿಸಿ.",
    general: "ನೀರು ಹಾಯಿಸುವ ಮೊದಲು ಬೆರಳಿನಿಂದ ಮಣ್ಣಿನ ತೇವಾಂಶ ಪರಿಶೀಲಿಸಿ.",
  },
  hi: {
    spray: "आज छिड़काव से बचें; हवा कम होने पर सुबह या शाम को छिड़काव करें।",
    drain: "बारिश की संभावना है - जड़ों के पास पानी न भटके, इसलिए खेत के नाले साफ़ करें।",
    mulch: "गर्मी बढ़ने वाली है - पुआल की परत डालें और शाम को सिंचाई करें।",
    fungal: "नमी वाले मौसम में फंगस का खतरा बढ़ता है। पत्तों पर धब्बे और रतुआ जाँचें।",
    irrigation: "मिट्टी जल्दी सूख सकती है - अगले 2-3 दिन में सिंचाई की योजना बनाएँ।",
    harvest: "सूखे दिन आ रहे हैं - फसल काटने, सुखाने और भंडारण के लिए अच्छा समय।",
    wind: "हवा 25 किमी/घंटा से ऊपर जाए तो केले और लंबी फसलों को सहारा दें।",
    forecast: "खेत का काम योजना बनाने से पहले हर सुबह मौसम पूर्वानुमान देखें।",
    storage: "कटी फसल को सूखी, हवादार जगह पर रखें ताकि फफूंद न लगे।",
    general: "सिंचाई से पहले उँगली से मिट्टी की नमी जाँच लें।",
  },
};

interface WeatherAlert {
  level: "info" | "warning" | "danger";
  title: string;
  message: string;
}

interface DailyEntry {
  date: string;
  minTemp: number;
  maxTemp: number;
  rainChance: number;
  rainSum: number;
  condition: string;
  conditionIcon: string;
}

interface CurrentEntry {
  temp: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  rainChance: number;
  condition: string;
  conditionIcon: string;
  isDay: boolean;
}

interface ProviderResult {
  current: CurrentEntry;
  daily: DailyEntry[];
  source: string;
}

interface WeatherPayload {
  current: CurrentEntry;
  daily: DailyEntry[];
  alerts: WeatherAlert[];
  farmingTips: string[];
  source: string;
  fetchedAt: string;
}

/* ------------------------------- open-meteo ------------------------------- */

interface OpenMeteoResponse {
  error?: boolean;
  reason?: string;
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    is_day?: number;
    precipitation?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: (number | null)[];
    precipitation_sum?: number[];
  };
}

function condKeyForOpenMeteo(code: number): CondKey {
  if (code <= 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 51 && code <= 57) || code === 61) return "drizzle";
  if (code === 65 || code === 82) return "heavyRain";
  if ((code >= 63 && code <= 67) || (code >= 80 && code <= 81)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "thunder";
  return "cloudy";
}

async function fetchOpenMeteo(lat: number, lon: number, lang: Lang): Promise<ProviderResult> {
  const api = new URL("https://api.open-meteo.com/v1/forecast");
  api.searchParams.set("latitude", String(lat));
  api.searchParams.set("longitude", String(lon));
  api.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m"
  );
  api.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum"
  );
  api.searchParams.set("timezone", "auto");
  api.searchParams.set("forecast_days", "7");

  const res = await fetch(api, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`open-meteo_status_${res.status}`);
  const j = (await res.json()) as OpenMeteoResponse;

  // CRITICAL FIX: Open-Meteo returns HTTP 200 with {"error":true,...} when the
  // shared daily limit is exceeded. Previously this produced a fake 0°C payload.
  if (j.error) throw new Error(`open-meteo_rate_limited: ${j.reason ?? "unknown"}`);

  const cur = j.current ?? {};
  const dl = j.daily ?? {};
  const times = dl.time ?? [];
  const codes = dl.weather_code ?? [];
  const tMax = dl.temperature_2m_max ?? [];
  const tMin = dl.temperature_2m_min ?? [];
  const pProb = dl.precipitation_probability_max ?? [];
  const pSum = dl.precipitation_sum ?? [];

  if (times.length === 0 || typeof cur.temperature_2m !== "number") {
    throw new Error("open-meteo_empty_payload");
  }

  const currentCode = Math.round(cur.weather_code ?? 0);
  const currentIsDay = (cur.is_day ?? 1) === 1;
  const temp = Math.round(cur.temperature_2m);
  const humidity = Math.round(cur.relative_humidity_2m ?? 0);
  const windSpeed = Math.round(cur.wind_speed_10m ?? 0);

  const daily: DailyEntry[] = [];
  for (let i = 0; i < 7 && i < times.length; i++) {
    const code = Math.round(codes[i] ?? 0);
    const condKey = condKeyForOpenMeteo(code);
    daily.push({
      date: times[i],
      minTemp: Math.round(tMin[i] ?? 0),
      maxTemp: Math.round(tMax[i] ?? 0),
      rainChance: Math.round(pProb[i] ?? 0),
      rainSum: Math.round(pSum[i] ?? 0),
      condition: CONDITION_TEXT[lang][condKey],
      conditionIcon: iconFromCond(condKey, true),
    });
  }

  const currentCondKey = condKeyForOpenMeteo(currentCode);
  return {
    current: {
      temp,
      feelsLike: Math.round(cur.apparent_temperature ?? temp),
      humidity,
      windSpeed,
      rainChance: daily[0]?.rainChance ?? 0,
      condition: CONDITION_TEXT[lang][currentCondKey],
      conditionIcon: iconFromCond(currentCondKey, currentIsDay),
      isDay: currentIsDay,
    },
    daily,
    source: "Open-Meteo",
  };
}

/* --------------------------------- met.no --------------------------------- */

interface MetNoResponse {
  properties?: {
    timeseries?: Array<{
      time?: string;
      data?: {
        instant?: {
          details?: {
            air_temperature?: number;
            relative_humidity?: number;
            wind_speed?: number; // m/s
            cloud_area_fraction?: number;
          };
        };
        next_1_hours?: {
          summary?: { symbol_code?: string };
          details?: { precipitation_amount?: number };
        };
        next_6_hours?: {
          summary?: { symbol_code?: string };
          details?: { precipitation_amount?: number };
        };
        next_12_hours?: {
          summary?: { symbol_code?: string };
        };
      };
    }>;
  };
}

function condKeyForMetNoSymbol(symbol: string | undefined): CondKey {
  const s = (symbol ?? "").toLowerCase();
  if (!s) return "cloudy";
  if (s.includes("thunder")) return "thunder";
  if (s.includes("heavyrain")) return "heavyRain";
  if (s.includes("rainshowersandthunder")) return "thunder";
  if (s.includes("rainshowers") || s.includes("rainshowersday") || s.includes("rainshowersnight")) return "rain";
  if (s.includes("sleetshowers")) return "rain";
  if (s.includes("drizzle")) return "drizzle";
  if (s.includes("rain") || s.includes("sleet")) return "rain";
  if (s.includes("snow") || s.includes("snowshowers")) return "snow";
  if (s.includes("fog")) return "fog";
  if (s.includes("partlycloudy")) return "partly";
  if (s.includes("cloudy")) return "cloudy";
  if (s.includes("fair")) return "partly";
  if (s.includes("clearsky")) return "clear";
  return "cloudy";
}

/** Aggregate the met.no hourly timeseries into daily entries (IST dates). */
function aggregateMetNo(j: MetNoResponse, lang: Lang): ProviderResult {
  const series = j.properties?.timeseries ?? [];
  if (series.length === 0) throw new Error("metno_empty_payload");

  // IST is UTC+5:30 - group forecast hours into IST calendar days.
  const byDay = new Map<
    string,
    { mins: number[]; maxs: number[]; hum: number[]; windMax: number; rainMm: number; wetHours: number; totalHours: number; syms: CondKey[]; dayTempNoon: number }
  >();

  for (const point of series) {
    if (!point.time || !point.data) continue;
    const t = new Date(point.time);
    if (Number.isNaN(t.getTime())) continue;
    const ist = new Date(t.getTime() + 5.5 * 3600 * 1000);
    const dayKey = ist.toISOString().slice(0, 10);
    const hourIst = ist.getUTCHours();

    const det = point.data.instant?.details ?? {};
    const temp = det.air_temperature;
    if (typeof temp !== "number") continue;

    const bucket =
      byDay.get(dayKey) ??
      { mins: [], maxs: [], hum: [], windMax: 0, rainMm: 0, wetHours: 0, totalHours: 0, syms: [], dayTempNoon: NaN };
    bucket.mins.push(temp);
    bucket.maxs.push(temp);
    if (typeof det.relative_humidity === "number") bucket.hum.push(det.relative_humidity);
    if (typeof det.wind_speed === "number") bucket.windMax = Math.max(bucket.windMax, det.wind_speed);

    const n1 = point.data.next_1_hours;
    const n6 = point.data.next_6_hours;
    const mm1 = n1?.details?.precipitation_amount;
    const mm6 = n6?.details?.precipitation_amount;
    const mm = typeof mm1 === "number" ? mm1 : typeof mm6 === "number" ? mm6 / 6 : 0;
    bucket.rainMm += mm;
    bucket.totalHours += 1;
    if (mm >= 0.2) bucket.wetHours += 1;

    const sym = n1?.summary?.symbol_code ?? n6?.summary?.symbol_code ?? point.data.next_12_hours?.summary?.symbol_code;
    if (sym) bucket.syms.push(condKeyForMetNoSymbol(sym));
    if (hourIst >= 12 && hourIst <= 15) bucket.dayTempNoon = temp;

    byDay.set(dayKey, bucket);
  }

  const days = Array.from(byDay.entries())
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .slice(0, 7);

  const daily: DailyEntry[] = days.map(([date, b]) => {
    const condCounts = new Map<CondKey, number>();
    for (const c of b.syms) condCounts.set(c, (condCounts.get(c) ?? 0) + 1);
    const dominant = [...condCounts.entries()].sort((a, c) => c[1] - a[1])[0]?.[0] ?? "cloudy";
    return {
      date,
      minTemp: Math.round(Math.min(...b.mins)),
      maxTemp: Math.round(Math.max(...b.maxs)),
      rainChance: Math.min(95, Math.round((b.wetHours / Math.max(1, b.totalHours)) * 100)),
      rainSum: Math.round(b.rainMm),
      condition: CONDITION_TEXT[lang][dominant],
      conditionIcon: iconFromCond(dominant, true),
    };
  });

  // current conditions from the first (now) point
  const nowPoint = series[0];
  const det = nowPoint?.data?.instant?.details ?? {};
  const temp = Math.round(det.air_temperature ?? daily[0]?.maxTemp ?? 0);
  const humidity = Math.round(det.relative_humidity ?? 0);
  const windKmh = Math.round((det.wind_speed ?? 0) * 3.6);
  const symbol =
    nowPoint?.data?.next_1_hours?.summary?.symbol_code ??
    nowPoint?.data?.next_6_hours?.summary?.symbol_code ??
    nowPoint?.data?.next_12_hours?.summary?.symbol_code;
  const condKey = condKeyForMetNoSymbol(symbol);
  const isDay = (() => {
    const hourUtc = new Date(nowPoint?.time ?? Date.now()).getUTCHours();
    return hourUtc >= 3 && hourUtc <= 15; // rough daylight for IST
  })();

  return {
    current: {
      temp,
      feelsLike: temp, // met.no compact has no apparent temperature; use temp
      humidity,
      windSpeed: windKmh,
      rainChance: daily[0]?.rainChance ?? 0,
      condition: CONDITION_TEXT[lang][condKey],
      conditionIcon: iconFromCond(condKey, isDay),
      isDay,
    },
    daily,
    source: "MET Norway",
  };
}

async function fetchMetNo(lat: number, lon: number, lang: Lang): Promise<ProviderResult> {
  const api = new URL("https://api.met.no/weatherapi/locationforecast/2.0/compact");
  api.searchParams.set("lat", String(lat));
  api.searchParams.set("lon", String(lon));
  const res = await fetch(api, {
    signal: AbortSignal.timeout(6000),
    headers: {
      "User-Agent": "KrishiMitraApp/1.0 (farming assistant; contact: support@krishimitra.app)",
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`metno_status_${res.status}`);
  const j = (await res.json()) as MetNoResponse;
  return aggregateMetNo(j, lang);
}

/* --------------------------------- wttr.in -------------------------------- */

interface WttrResponse {
  current_condition?: Array<{
    temp_C?: string;
    FeelsLikeC?: string;
    humidity?: string;
    windspeedKmph?: string;
    weatherCode?: string;
    cloudcover?: string;
  }>;
  weather?: Array<{
    date?: string;
    mintempC?: string;
    maxtempC?: string;
    hourly?: Array<{
      chanceofrain?: string;
      weatherCode?: string;
      time?: string;
      precipMM?: string; // mm of precipitation for this 3-hour block
    }>;
  }>;
}

function condKeyForWwo(code: number): CondKey {
  if (code === 113) return "clear";
  if (code === 116) return "partly";
  if (code === 119 || code === 122) return "cloudy";
  if ([143, 248, 260].includes(code)) return "fog";
  if ([200, 386, 389].includes(code)) return "thunder";
  if ([179, 182, 185, 227, 230, 320, 325, 338, 368, 371, 374, 377].includes(code)) return "snow";
  if ([299, 302, 305, 307, 308, 356, 359, 365].includes(code)) return "heavyRain";
  if ([176, 263, 266, 293, 350, 353, 362, 363].includes(code)) return "drizzle";
  if ([266, 296, 353].includes(code)) return "drizzle";
  if ([296, 299, 301, 359, 360, 362, 363, 365].includes(code)) return "rain";
  return "rain";
}

async function fetchWttr(lat: number, lon: number, lang: Lang): Promise<ProviderResult> {
  const api = new URL(`https://wttr.in/${lat},${lon}`);
  api.searchParams.set("format", "j1");
  const res = await fetch(api, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`wttr_status_${res.status}`);
  const j = (await res.json()) as WttrResponse;

  const cur = j.current_condition?.[0];
  const days = (j.weather ?? []).slice(0, 7);
  if (!cur || days.length === 0) throw new Error("wttr_empty_payload");

  const daily: DailyEntry[] = days.map((d) => {
    const hourly = d.hourly ?? [];
    const rainChance = hourly.reduce((m, h) => Math.max(m, Number(h.chanceofrain ?? 0)), 0);
    const code = Number(hourly[Math.floor(hourly.length / 2)]?.weatherCode ?? cur.weatherCode ?? 116);
    const condKey = condKeyForWwo(code);
    // real daily precipitation: sum the per-3-hour-block amounts (mm)
    const rainSum = hourly.reduce((s, h) => s + (Number(h.precipMM) || 0), 0);
    return {
      date: String(d.date ?? ""),
      minTemp: Math.round(Number(d.mintempC ?? 0)),
      maxTemp: Math.round(Number(d.maxtempC ?? 0)),
      rainChance: Math.min(95, Math.round(rainChance)),
      rainSum,
      condition: CONDITION_TEXT[lang][condKey],
      conditionIcon: iconFromCond(condKey, true),
    };
  });

  const condKey = condKeyForWwo(Number(cur.weatherCode ?? 116));
  const hourUtcIst = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  const isDay = hourUtcIst >= 6 && hourUtcIst <= 18;

  return {
    current: {
      temp: Math.round(Number(cur.temp_C ?? 0)),
      feelsLike: Math.round(Number(cur.FeelsLikeC ?? cur.temp_C ?? 0)),
      humidity: Math.round(Number(cur.humidity ?? 0)),
      windSpeed: Math.round(Number(cur.windspeedKmph ?? 0)),
      rainChance: daily[0]?.rainChance ?? 0,
      condition: CONDITION_TEXT[lang][condKey],
      conditionIcon: iconFromCond(condKey, isDay),
      isDay,
    },
    daily,
    source: "wttr.in",
  };
}

/* ------------------------------ shared helpers ----------------------------- */

function iconFromCond(cond: CondKey, isDay: boolean): string {
  switch (cond) {
    case "clear":
      return isDay ? "sun" : "moon";
    case "partly":
      return isDay ? "cloud-sun" : "cloud-moon";
    case "cloudy":
      return "cloud";
    case "fog":
      return "cloud-fog";
    case "drizzle":
      return "cloud-drizzle";
    case "rain":
      return "cloud-rain";
    case "heavyRain":
      return "cloud-rain-wind";
    case "snow":
      return "snowflake";
    case "thunder":
      return "cloud-lightning";
    default:
      return "cloud";
  }
}

function fill(template: string, params: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? params[key] : m
  );
}

function buildAlerts(lang: Lang, humidity: number, windSpeed: number, daily: DailyEntry[]): WeatherAlert[] {
  const A = ALERT_TEXT[lang];
  const out: WeatherAlert[] = [];

  const next2 = Math.max(daily[0]?.rainChance ?? 0, daily[1]?.rainChance ?? 0);
  if (next2 >= 70) {
    out.push({ ...A.spray, message: fill(A.spray.message, { p: String(next2) }) });
  }

  const heavy = daily.find(d => d.rainSum >= 50 || d.rainChance >= 85);
  if (heavy) {
    // Only quote a mm figure when the provider actually supplied one -
    // never fabricate an amount when the trigger was the rain chance.
    const mm = Math.round(heavy.rainSum);
    out.push({
      ...A.heavyRain,
      message: mm >= 10
        ? fill(A.heavyRain.message, { date: heavy.date, mm: String(mm) })
        : fill(A.heavyRain.message, { date: heavy.date, mm: `${heavy.rainChance}%` }),
    });
  }

  const hot = daily.find(d => d.maxTemp >= 38);
  if (hot) out.push({ ...A.heat, message: fill(A.heat.message, { t: String(hot.maxTemp) }) });

  const dry3 =
    daily.length >= 3 &&
    daily[0].rainChance < 30 &&
    daily[1].rainChance < 30 &&
    daily[2].rainChance < 30;
  if (dry3 && humidity < 55) {
    out.push({ ...A.irrigation, message: fill(A.irrigation.message, { h: String(humidity) }) });
  }

  if (windSpeed > 25) {
    out.push({ ...A.wind, message: fill(A.wind.message, { w: String(windSpeed) }) });
  }

  for (let i = 1; i + 1 < daily.length; i++) {
    if (daily[i].rainChance < 25 && daily[i + 1].rainChance < 25) {
      const priorRain = daily.slice(0, i).some(d => d.rainChance >= 50 || d.rainSum >= 1);
      if (priorRain) {
        out.push({ ...A.harvest });
        break;
      }
    }
  }

  const rank: Record<WeatherAlert["level"], number> = { danger: 0, warning: 1, info: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

function buildTips(lang: Lang, humidity: number, windSpeed: number, daily: DailyEntry[]): string[] {
  const T = TIP_TEXT[lang];
  const picked: string[] = [];

  const next2 = Math.max(daily[0]?.rainChance ?? 0, daily[1]?.rainChance ?? 0);
  const maxRain = daily.reduce((m, d) => Math.max(m, d.rainChance), 0);
  const maxTemp = daily.reduce((m, d) => Math.max(m, d.maxTemp), 0);

  if (next2 >= 60 || windSpeed > 15) picked.push(T.spray);
  if (next2 >= 50) picked.push(T.drain);
  if (maxTemp >= 35) picked.push(T.mulch);
  if (humidity >= 80) picked.push(T.fungal);
  if (maxRain < 30 && humidity < 60) picked.push(T.irrigation);
  if (daily.length >= 2 && daily[0].rainChance < 25 && daily[1].rainChance < 25) {
    picked.push(T.harvest);
  }
  if (windSpeed > 20) picked.push(T.wind);

  const generics = [T.forecast, T.storage, T.general];
  for (const g of generics) {
    if (picked.length >= 3) break;
    if (!picked.includes(g)) picked.push(g);
  }
  return picked.slice(0, 5);
}

function buildPayload(provider: ProviderResult, lang: Lang): WeatherPayload {
  return {
    current: provider.current,
    daily: provider.daily,
    alerts: buildAlerts(lang, provider.current.humidity, provider.current.windSpeed, provider.daily),
    farmingTips: buildTips(lang, provider.current.humidity, provider.current.windSpeed, provider.daily),
    source: provider.source,
    fetchedAt: new Date().toISOString(),
  };
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { data: WeatherPayload; ts: number }>();

export async function GET(request: Request) {
  const url = new URL(request.url);
  const latRaw = url.searchParams.get("lat");
  const lonRaw = url.searchParams.get("lon");
  if (latRaw === null || latRaw.trim() === "" || lonRaw === null || lonRaw.trim() === "") {
    return NextResponse.json({ error: "invalid_lat_lon" }, { status: 400 });
  }
  const lat = Number(latRaw);
  const lon = Number(lonRaw);
  if (
    !Number.isFinite(lat) || lat < -90 || lat > 90 ||
    !Number.isFinite(lon) || lon < -180 || lon > 180
  ) {
    return NextResponse.json({ error: "invalid_lat_lon" }, { status: 400 });
  }
  const langRaw = (url.searchParams.get("lang") ?? "en").trim().toLowerCase();
  const lang: Lang = langRaw === "kn" || langRaw === "hi" ? (langRaw as Lang) : "en";

  const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)},${lang}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    return NextResponse.json(hit.data);
  }

  // Provider chain: Open-Meteo -> MET Norway -> wttr.in
  const attempts: Array<() => Promise<ProviderResult>> = [
    () => fetchOpenMeteo(lat, lon, lang),
    () => fetchMetNo(lat, lon, lang),
    () => fetchWttr(lat, lon, lang),
  ];

  let lastErr: unknown = null;
  for (const attempt of attempts) {
    try {
      const provider = await attempt();
      const payload = buildPayload(provider, lang);
      cache.set(cacheKey, { data: payload, ts: Date.now() });
      return NextResponse.json(payload);
    } catch (err) {
      lastErr = err;
    }
  }

  console.error("GET /api/weather all providers failed:", lastErr);
  return NextResponse.json({ error: "weather_unavailable" }, { status: 502 });
}
