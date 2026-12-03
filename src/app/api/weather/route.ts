/**
 * GET /api/weather?lat=..&lon=..&lang=kn|hi|en
 * Real weather from Open-Meteo (no API key), localized conditions, alerts and
 * farming tips computed server-side. 10-minute module-level cache.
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
    forecast: "Check the 7-day forecast every morning before planning field work.",
    storage: "Store harvested produce in a dry, airy place to avoid mould.",
    general: "Check soil moisture with your finger before irrigating.",
  },
  kn: {
    spray: "ಇಂದು ಸಿಂಪರಣೆ ತಪ್ಪಿಸಿ; ಗಾಳಿ ಕಡಿಮೆ ಇರುವ ಬೆಳಗ್ಗೆ ಅಥವಾ ಸಂಜೆ ವೇಳೆ ಸಿಂಪರಣೆ ಮಾಡಿ.",
    drain: "ಮಳೆಯಾಗುವ ಸಾಧ್ಯತೆ ಇದೆ - ಬೇರುಗಳ ಬಳಿ ನೀರು ನಿಲ್ಲದಂತೆ ಹೊಲದ ಚರಂಡಿಗಳನ್ನು ಸ್ವಚ್ಛಗೊಳಿಸಿ.",
    mulch: "ಬಿಸಿಲಿನ ದಿನಗಳು ಬರುತ್ತಿವೆ - ಹುಲ್ಲಿನ ಹಾಸು ಹಾಕಿ ಮತ್ತು ಸಂಜೆ ವೇಳೆ ನೀರು ಹಾಯಿಸಿ.",
    fungal: "ಆರ್ದ್ರ ವಾತಾವರಣದಲ್ಲಿ ಶಿಲೀಂಧ್ರ (ಫಂಗಸ್) ಖತರೆ ಹೆಚ್ಚು. ಎಲೆಗಳಲ್ಲಿ ಕಲೆ ಮತ್ತು ತುಕ್ಕು ಪರಿಶೀಲಿಸಿ.",
    irrigation: "ಮಣ್ಣು ಬೇಗ ಒಣಗಬಹುದು - ಮುಂದಿನ 2-3 ದಿನದಲ್ಲಿ ನೀರಾವರಿ ಯೋಜಿಸಿ.",
    harvest: "ಒಣ ದಿನಗಳು ಬರುತ್ತಿವೆ - ಬೆಳೆ ಕೊಯ್ದು, ಒಣಗಿಸಿ ಸುರಕ್ಷಿತವಾಗಿ ಶೇಖರಿಸಲು ಉತ್ತಮ ಸಮಯ.",
    wind: "ಗಾಳಿ 25 ಕಿಮೀ/ಗಂ ಮೀರಿದರೆ ಎತ್ತರದ ಬೆಳೆಗಳಿಗೆ ಗೂಟ ಅಥವಾ ಆಧಾರ ಕೊಡಿ.",
    forecast: "ಹೊಲದ ಕೆಲಸ ಯೋಜಿಸುವ ಮೊದಲು ಪ್ರತಿ ಬೆಳಗ್ಗೆ 7 ದಿನದ ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ ನೋಡಿ.",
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
    forecast: "खेत का काम योजना बनाने से पहले हर सुबह 7 दिन का मौसम पूर्वानुमान देखें।",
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

interface WeatherPayload {
  current: {
    temp: number;
    feelsLike: number;
    humidity: number;
    windSpeed: number;
    rainChance: number;
    condition: string;
    conditionIcon: string;
    isDay: boolean;
  };
  daily: DailyEntry[];
  alerts: WeatherAlert[];
  farmingTips: string[];
  source: string;
  fetchedAt: string;
}

interface OpenMeteoResponse {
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

const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { data: WeatherPayload; ts: number }>();

function condKeyFor(code: number): CondKey {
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

function iconFor(code: number, isDay: boolean): string {
  if (code === 0) return isDay ? "sun" : "moon";
  if (code === 1 || code === 2) return isDay ? "cloud-sun" : "cloud-moon";
  if (code === 3) return "cloud";
  if (code === 45 || code === 48) return "cloud-fog";
  if ((code >= 51 && code <= 57) || code === 61) return "cloud-drizzle";
  if (code === 63 || code === 65 || code === 82) return "cloud-rain-wind";
  if ((code >= 80 && code <= 81) || code === 66 || code === 67) return "cloud-rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snowflake";
  if (code >= 95 && code <= 99) return "cloud-lightning";
  return "cloud";
}

function fill(template: string, params: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? params[key] : m
  );
}

function buildAlerts(
  lang: Lang,
  humidity: number,
  windSpeed: number,
  daily: DailyEntry[]
): WeatherAlert[] {
  const A = ALERT_TEXT[lang];
  const out: WeatherAlert[] = [];

  const next2 = Math.max(daily[0]?.rainChance ?? 0, daily[1]?.rainChance ?? 0);
  if (next2 >= 70) {
    out.push({ ...A.spray, message: fill(A.spray.message, { p: String(next2) }) });
  }

  const heavy = daily.find(d => d.rainSum >= 50);
  if (heavy) {
    out.push({
      ...A.heavyRain,
      message: fill(A.heavyRain.message, {
        date: heavy.date,
        mm: String(Math.round(heavy.rainSum)),
      }),
    });
  }

  const hot = daily.find(d => d.maxTemp >= 38);
  if (hot) out.push({ ...A.heat, message: fill(A.heat.message, { t: String(hot.maxTemp) }) });

  const dry3 =
    daily.length >= 3 &&
    daily[0].rainChance < 30 &&
    daily[1].rainChance < 30 &&
    daily[2].rainChance < 30;
  if (dry3 && humidity < 45) {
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

function buildTips(
  lang: Lang,
  humidity: number,
  windSpeed: number,
  daily: DailyEntry[]
): string[] {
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

function buildPayload(j: OpenMeteoResponse, lang: Lang): WeatherPayload {
  const cur = j.current ?? {};
  const dl = j.daily ?? {};
  const times = dl.time ?? [];
  const codes = dl.weather_code ?? [];
  const tMax = dl.temperature_2m_max ?? [];
  const tMin = dl.temperature_2m_min ?? [];
  const pProb = dl.precipitation_probability_max ?? [];
  const pSum = dl.precipitation_sum ?? [];

  const currentCode = Math.round(cur.weather_code ?? 0);
  const currentIsDay = (cur.is_day ?? 1) === 1;
  const temp = Math.round(cur.temperature_2m ?? 0);
  const humidity = Math.round(cur.relative_humidity_2m ?? 0);
  const windSpeed = Math.round(cur.wind_speed_10m ?? 0);

  const daily: DailyEntry[] = [];
  for (let i = 0; i < 7 && i < times.length; i++) {
    const code = Math.round(codes[i] ?? 0);
    const condKey = condKeyFor(code);
    daily.push({
      date: times[i],
      minTemp: Math.round(tMin[i] ?? 0),
      maxTemp: Math.round(tMax[i] ?? 0),
      rainChance: Math.round(pProb[i] ?? 0),
      rainSum: Math.round(pSum[i] ?? 0),
      condition: CONDITION_TEXT[lang][condKey],
      conditionIcon: iconFor(code, true),
    });
  }

  const currentCondKey = condKeyFor(currentCode);
  return {
    current: {
      temp,
      feelsLike: Math.round(cur.apparent_temperature ?? temp),
      humidity,
      windSpeed,
      rainChance: daily[0]?.rainChance ?? 0,
      condition: CONDITION_TEXT[lang][currentCondKey],
      conditionIcon: iconFor(currentCode, currentIsDay),
      isDay: currentIsDay,
    },
    daily,
    alerts: buildAlerts(lang, humidity, windSpeed, daily),
    farmingTips: buildTips(lang, humidity, windSpeed, daily),
    source: "Open-Meteo",
    fetchedAt: new Date().toISOString(),
  };
}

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

  const cacheKey = `${lat},${lon},${lang}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    return NextResponse.json(hit.data);
  }

  /* -------------------------- source 1: Open-Meteo -------------------------- */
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

  try {
    const res = await fetch(api, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`open-meteo_status_${res.status}`);
    const j = (await res.json()) as OpenMeteoResponse;
    const payload = buildPayload(j, lang);
    cache.set(cacheKey, { data: payload, ts: Date.now() });
    return NextResponse.json(payload);
  } catch {
    /* fall through to source 2 */
  }

  /* ------------------------ source 2: Yr.no / met.no ------------------------ */
  // Open-Meteo can hit daily rate limits on shared IPs; met.no (Yr.no) is a
  // free, keyless fallback with worldwide coverage.
  try {
    const payload = await fetchFromMetNo(lat, lon, lang);
    cache.set(cacheKey, { data: payload, ts: Date.now() });
    return NextResponse.json(payload);
  } catch {
    /* fall through to stale cache */
  }

  /* ----------------------- final: last known payload ------------------------ */
  const stale = cache.get(cacheKey);
  if (stale) {
    return NextResponse.json({
      ...stale.data,
      fetchedAt: stale.data.fetchedAt,
      source: `${stale.data.source} (cached)`,
    });
  }
  return NextResponse.json({ error: "weather_unavailable" }, { status: 502 });
}

/* ============================== met.no fallback ============================= */

interface MetNoDetails {
  air_temperature?: number;
  relative_humidity?: number;
  wind_speed?: number;
  precipitation_amount?: number;
  probability_of_precipitation?: number;
}

interface MetNoEntry {
  time: string;
  data: {
    instant?: { details?: MetNoDetails };
    next_1_hours?: { summary?: { symbol_code?: string }; details?: MetNoDetails };
    next_6_hours?: { summary?: { symbol_code?: string }; details?: MetNoDetails };
  };
}

interface MetNoResponse {
  properties?: { timeseries?: MetNoEntry[] };
}

function metNoCondKey(symbol: string): CondKey {
  const s = symbol.toLowerCase();
  if (s.startsWith("clearsky") || s.startsWith("fair")) return "clear";
  if (s.startsWith("partlycloudy")) return "partly";
  if (s.startsWith("cloudy")) return "cloudy";
  if (s.startsWith("fog")) return "fog";
  if (s.includes("thunder")) return "thunder";
  if (s.startsWith("heavyrain") || s.startsWith("heavyrainshowers")) return "heavyRain";
  if (s.startsWith("snow") || s.startsWith("snowshowers") || s.startsWith("sleet")) return "snow";
  if (
    s.startsWith("rainshowers") || s.startsWith("lightrainshowers") ||
    s.startsWith("rain") || s.startsWith("lightrain") || s.startsWith("drizzle")
  ) {
    return s.startsWith("rainshowers") || s.startsWith("rain") || s.startsWith("lightrainshowers")
      ? "rain"
      : "drizzle";
  }
  return "cloudy";
}

function metNoIcon(symbol: string, isDay: boolean): string {
  const key = metNoCondKey(symbol);
  if (key === "clear") return isDay ? "sun" : "moon";
  if (key === "partly") return isDay ? "cloud-sun" : "cloud-moon";
  if (key === "cloudy") return "cloud";
  if (key === "fog") return "cloud-fog";
  if (key === "drizzle") return "cloud-drizzle";
  if (key === "rain") return "cloud-rain";
  if (key === "heavyRain") return "cloud-rain-wind";
  if (key === "snow") return "snowflake";
  if (key === "thunder") return "cloud-lightning";
  return "cloud";
}

function metNoIsDay(symbol: string, timeIso: string): boolean {
  if (symbol.endsWith("_day")) return true;
  if (symbol.endsWith("_night")) return false;
  const hour = Number(new Date(timeIso).toISOString().slice(11, 13));
  return hour >= 6 && hour < 18;
}

async function fetchFromMetNo(lat: number, lon: number, lang: Lang): Promise<WeatherPayload> {
  const api = new URL("https://api.met.no/weatherapi/locationforecast/2.0/compact");
  api.searchParams.set("lat", lat.toFixed(2));
  api.searchParams.set("lon", lon.toFixed(2));
  const res = await fetch(api, {
    signal: AbortSignal.timeout(6000),
    headers: { "User-Agent": "KrishiMitraAI/1.0 (farmer assistant app)" },
  });
  if (!res.ok) throw new Error(`metno_status_${res.status}`);
  const j = (await res.json()) as MetNoResponse;
  const series = (j.properties?.timeseries ?? []).filter(
    (e) => e.time && Number.isFinite(e.data.instant?.details?.air_temperature)
  );
  if (series.length === 0) throw new Error("metno_empty");

  // Current conditions: first entry at/after now
  const nowIso = new Date().toISOString();
  const cur =
    series.find((e) => e.time >= nowIso) ?? series[Math.floor(series.length / 2)] ?? series[0];
  const curDetails = cur.data.instant?.details ?? {};
  const curNext = cur.data.next_1_hours ?? cur.data.next_6_hours;
  const curSymbol = curNext?.summary?.symbol_code ?? "cloudy";
  const curIsDay = metNoIsDay(curSymbol, cur.time);

  // Daily aggregation over the next 7 local days (IST offset; app targets India)
  const IST_OFFSET_MIN = 330;
  const buckets = new Map<
    string,
    { min: number; max: number; prob: number; rain: number; condCount: Map<CondKey, number> }
  >();
  for (const e of series) {
    const t = new Date(e.time);
    const local = new Date(t.getTime() + IST_OFFSET_MIN * 60_000);
    const day = local.toISOString().slice(0, 10);
    if (local.getTime() < Date.now() - 6 * 3600_000) continue;
    const b =
      buckets.get(day) ??
      { min: Infinity, max: -Infinity, prob: 0, rain: 0, condCount: new Map<CondKey, number>() };
    const temp = e.data.instant?.details?.air_temperature ?? 0;
    b.min = Math.min(b.min, temp);
    b.max = Math.max(b.max, temp);
    const nx6 = e.data.next_6_hours;
    const nx1 = e.data.next_1_hours;
    const prob =
      nx6?.details?.probability_of_precipitation ??
      nx1?.details?.probability_of_precipitation ?? 0;
    b.prob = Math.max(b.prob, prob ?? 0);
    b.rain += (nx6?.details?.precipitation_amount ?? nx1?.details?.precipitation_amount ?? 0);
    const sym = nx6?.summary?.symbol_code ?? nx1?.summary?.symbol_code ?? "cloudy";
    const ck = metNoCondKey(sym);
    b.condCount.set(ck, (b.condCount.get(ck) ?? 0) + 1);
    buckets.set(day, b);
  }

  const daily: DailyEntry[] = Array.from(buckets.entries())
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .slice(0, 7)
    .map(([date, b]) => {
      const dominant =
        Array.from(b.condCount.entries()).sort((x, y) => y[1] - x[1])[0]?.[0] ?? "cloudy";
      const iconCode =
        dominant === "clear" ? 0 : dominant === "partly" ? 2 : dominant === "cloudy" ? 3 :
        dominant === "fog" ? 45 : dominant === "drizzle" ? 51 : dominant === "rain" ? 63 :
        dominant === "heavyRain" ? 65 : dominant === "snow" ? 71 : 95;
      return {
        date,
        minTemp: Math.round(b.min),
        maxTemp: Math.round(b.max),
        rainChance: Math.round(b.prob),
        rainSum: Math.round(b.rain),
        condition: CONDITION_TEXT[lang][dominant],
        conditionIcon: iconFor(iconCode, true),
      };
    });

  const humidity = Math.round(curDetails.relative_humidity ?? 0);
  const windKmh = Math.round((curDetails.wind_speed ?? 0) * 3.6);
  const currentCondKey = metNoCondKey(curSymbol);

  return {
    current: {
      temp: Math.round(curDetails.air_temperature ?? 0),
      feelsLike: Math.round(curDetails.air_temperature ?? 0),
      humidity,
      windSpeed: windKmh,
      rainChance: Math.round(curNext?.details?.probability_of_precipitation ?? 0),
      condition: CONDITION_TEXT[lang][currentCondKey],
      conditionIcon: metNoIcon(curSymbol, curIsDay),
      isDay: curIsDay,
    },
    daily,
    alerts: buildAlerts(lang, humidity, windKmh, daily),
    farmingTips: buildTips(lang, humidity, windKmh, daily),
    source: "Yr.no / met.no",
    fetchedAt: new Date().toISOString(),
  };
}
