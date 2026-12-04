/**
 * Crop matching helpers for the Nearby Markets finder.
 *
 * Maps a farmer's free-text crop names (Farm Profile CropRecord.cropName)
 * and the reference market crop lists onto one canonical vocabulary, then
 * finds which markets actually trade the farmer's crops. Pure logic - no
 * fabricated data: a market only "matches" when its recorded crop list
 * genuinely covers the farmer's crop (exact name, well-known alias, or a
 * broad category such as "Vegetables" that honestly includes it).
 */

/** Canonical crop vocabulary used across the app (AGMARKNET-style names). */
export const CANONICAL_CROPS = [
  "Tomato", "Onion", "Potato", "Paddy", "Wheat", "Maize", "Ragi", "Jowar",
  "Bajra", "Groundnut", "Cotton", "Pigeon Pea (Tur)", "Soybean", "Sunflower",
  "Gram", "Sugarcane", "Coconut", "Arecanut", "Banana", "Mango", "Grapes", "Chilli",
  "Green Chilli", "Coffee", "Pepper", "Ginger", "Turmeric", "Cardamom",
  "Sesame", "Lemon", "Orange", "Carrot", "Beans", "Brinjal", "Cabbage",
  "Cauliflower", "Ladies Finger", "Knool Khol", "Cucumber", "Pumpkin",
  "Radish", "Beetroot", "Capsicum", "Peas", "Garlic", "Drumstick",
  "Papaya", "Sapota", "Watermelon", "Musk Melon", "Sweet Potato", "Tapioca",
] as const;

/* --------------------------- alias -> canonical --------------------------- */

const ALIAS_TABLE: [RegExp, string][] = [
  [/tomato|ಟಮಾಟರ್|ಟೊಮ್ಯಾಟೊ|टमाटर/, "Tomato"],
  [/\bonion\b|\bbellary\b|\bshallot\b|ಈರುಳ್ಳಿ|ಈರುಲ್ಲಿ|प्याज़|प्याज/, "Onion"],
  [/potato(?!.*sweet)|\baloo\b|\balu\b(?!.*sweet)|ಆಲೂಗೆಡ್ಡೆ|ಆಲೂಗಡ್ಡೆ|आलू/, "Potato"],
  [/sweet\s*potato|\bshakarkandi\b|ಸಿಹಿ\s*ಆಲೂಗೆಡ್ಡೆ/, "Sweet Potato"],
  [/paddy|\bdhan\b|\brice\b|\bakki\b|ಭತ್ತ|ಅಕ್ಕಿ|धान|चावल/, "Paddy"],
  [/wheat|\bgehu\b|\bgodhi\b|ಗೋಧಿ|गेहूं|गेहूँ/, "Wheat"],
  [/maize|\bcorn\b|\bmakka\b|\bmusuku\b|ಮೆಕ್ಕೆ|मक्का/, "Maize"],
  [/\bragi\b|finger\s*millet|\bnachni\b|ರಾಗಿ|रागी/, "Ragi"],
  [/\bjowar\b|sorghum|\bjola\b|ಜೋಳ|ज्वार/, "Jowar"],
  [/\bbajra\b|pearl\s*millet|\bsajje\b|ಸಜ್ಜೆ|बाजरा/, "Bajra"],
  [/groundnut|peanut|\bshengadane\b|ಶೇಂಗಾ|ಶೇಂಗಡಾಣೆ|मूंगफली|मूँगफली/, "Groundnut"],
  [/cotton|kapas|\bhabbu\b|ಹತ್ತಿ|कपास/, "Cotton"],
  [/pigeon\s*pea|\btur\b|\btoor\b|arhar|red\s*gram|\btogari\b|ತೊಗರಿ|तूर|अरहर/, "Pigeon Pea (Tur)"],
  [/soya\s*bean|soybean|ಸೋಯಾ|सोयाबीन/, "Soybean"],
  [/sunflower|\bsuryakanti\b|ಸೂರ್ಯಕಾಂತಿ|सूरजमुखी/, "Sunflower"],
  [/\bgram\b|chickpea|\bchana\b|\bkadale\b|\bbengal\s*gram\b|ಕಡಲೆ|चना/, "Gram"],
  [/coconut|\bcopra\b|\bthenginakayi\b|ತೆಂಗಿನ\s*ಕಾಯಿ|ಕೊಬ್ಬರಿ|नारियल/, "Coconut"],
  [/areca\s*nut|arecanut|betel\s*nut|\bsupari\b|\bareca\b|\badike\b|ಅಡಿಕೆ|सुपारी/, "Arecanut"],
  [/banana|plantain|\bbale\b|ಬಾಳೆ|केला/, "Banana"],
  [/mango|alphonso|\bmavu\b|ಮಾವು|आम/, "Mango"],
  [/grape|draksha|raisin|ದ್ರಾಕ್ಷಿ|अंगूर/, "Grapes"],
  [/green\s*chilli|chilli\s*\(green\)|green\s*mirchi|ಹಸಿ\s*ಮೆಣಸಿನಕಾಯಿ|हरी\s*मिर्च/, "Green Chilli"],
  [/dry\s*chilli|chilli\s*\(dry\)|red\s*chilli|\bchilli\b|\bchilies?\b|\bmirchi\b|\bmirch\b|ಮೆಣಸಿನಕಾಯಿ|ಮೆಣಸು|मिर्च/, "Chilli"],
  [/coffee|\bkaapi\b|ಕಾಫಿ|कॉफ़ी|कॉफी/, "Coffee"],
  [/\bpepper\b|black\s*pepper|\bmenasu\b|ಕರಿ\s*ಮೆಣಸು|काली\s*मिर्च/, "Pepper"],
  [/ginger|\bshunti\b|\badrakh\b|ಶುಂಠಿ|अदरक/, "Ginger"],
  [/turmeric|\barishina\b|\bhaldi\b|ಅರಿಶಿನ|हल्दी/, "Turmeric"],
  [/cardamom|\belakki\b|ಏಲಕ್ಕಿ|इलायची/, "Cardamom"],
  [/sesame|\billu\b|\btil\b|ಎಳ್ಳು|तिल/, "Sesame"],
  [/\blemon\b|\bnimbe\b|ನಿಂಬೆ|नींबू/, "Lemon"],
  [/orange|\bkituli\b|ಕಿತ್ತಳೆ|संतरा/, "Orange"],
  [/carrot|ಕ್ಯಾರಟ್|गाजर/, "Carrot"],
  [/\bbeans\b|french\s*beans|\bhuralikayi\b|ಹುರಳೀಕಾಯಿ|ಫ್ರೆಂಚ್\s*ಬೀನ್ಸ್|बीन्स/, "Beans"],
  [/brinjal|eggplant|aubergine|\bbadane\b|ಬದನೆಕಾಯಿ|ಬದನೆ|बैंगन/, "Brinjal"],
  [/cabbage|\bkosu\b|\bpatta\s*gobbi\b|ಎಲೆಕೋಸು|ಕೋಸು|पत्ता\s*गोभी/, "Cabbage"],
  [/cauliflower|\bhoo\s*kosu\b|ಹೂಕೋಸು|फूल\s*गोभी/, "Cauliflower"],
  [/ladies\s*finger|okra|\bbhindi\b|\bbende\b|ಬೆಂಡೆಕಾಯಿ|ಬೆಂಡೆ|भिंडी/, "Ladies Finger"],
  [/knool\s*khol|kohlrabi|\bnoolkol\b|ನೂಲುಕೋಲು/, "Knool Khol"],
  [/cucumber|\bsouthekayi\b|ಸೌತೆಕಾಯಿ|ಸೌತೆ|खीरा/, "Cucumber"],
  [/pumpkin|\bkumbalakayi\b|ಕುಂಬಳಕಾಯಿ|ಕುಂಬಳ|कद्दू/, "Pumpkin"],
  [/radish|\bmoolangi\b|\bmooli\b|ಮೂಲಂಗಿ|मूली/, "Radish"],
  [/beet\s*root|beetroot|\bchukandar\b|ಬೀಟ್\s*ರೂಟ್|ಬೀಟ್ರೂಟ್|चुकंदर/, "Beetroot"],
  [/capsicum|bell\s*pepper|ದೊಡ್ಡ\s*ಮೆಣಸು|ಕ್ಯಾಪ್ಸಿಕಂ|शिमला\s*मिर्च/, "Capsicum"],
  [/\bpeas\b|green\s*peas|\bbatani\b|ಬಟಾಣಿ|ಬಟಾನಿ|मटर/, "Peas"],
  [/garlic|\bbellulli\b|\blahsun\b|ಬೆಳ್ಳುಳ್ಳಿ|लहसुन/, "Garlic"],
  [/drumstick|\bnuggekayi\b|ನುಗ್ಗೆಕಾಯಿ|ನುಗ್ಗೆ|सहजन/, "Drumstick"],
  [/papaya|\bparangi\b|ಪಪ್ಪಾಯಿ|पपीता/, "Papaya"],
  [/sapota|\bchikku\b|ಸಪೋಟಾ|ಚಿಕ್ಕೂ|चीकू/, "Sapota"],
  [/water\s*melon|watermelon|\bkallangadi\b|ಕಲ್ಲಂಗಡಿ|ಕಲ್ಲಂಗಡಿ\s*ಹಣ್ಣು|तरबूज/, "Watermelon"],
  [/musk\s*melon|muskmelon|\bkarbooja\b|ಕರಬೂಜ|ಕರ್ಬೂಜ|खरबूजा/, "Musk Melon"],
  [/tapioca|cassava|\bmaragenasu\b|ಮರಗೆಣಸು|कसावा/, "Tapioca"],
  [/sugarcane|\bkabbu\b|\bganna\b|ಕಬ್ಬು|गन्ना/, "Sugarcane"],
];

const CANONICAL_SET = new Set<string>(CANONICAL_CROPS);

/** Map any raw crop wording (English/Kannada/Hindi/AGMARKNET style) to its canonical name. */
export function canonicalizeCrop(raw: string): string {
  const s = raw.trim().toLowerCase();
  if (!s) return "";
  for (const [re, name] of ALIAS_TABLE) {
    if (re.test(s)) return name;
  }
  // Already-canonical input passes straight through.
  const hit = CANONICAL_SET.has(raw.trim()) ? raw.trim() : null;
  if (hit) return hit;
  // Unknown free text: keep a cleaned title-case version (honest, no guessing).
  return raw.trim().slice(0, 60);
}

/* ------------------------------ category layer ----------------------------- */

/** Broad category crops listed at markets, and what they honestly cover. */
const CATEGORY_COVERAGE: Record<string, Set<string>> = {
  Vegetables: new Set([
    "Tomato", "Onion", "Potato", "Carrot", "Beans", "Brinjal", "Green Chilli",
    "Cabbage", "Cauliflower", "Ladies Finger", "Knool Khol", "Cucumber",
    "Pumpkin", "Radish", "Beetroot", "Capsicum", "Peas", "Garlic", "Drumstick",
  ]),
  Spices: new Set(["Pepper", "Cardamom", "Ginger", "Turmeric"]),
};

export interface CropMatchResult {
  /** Farmer crop names (canonical) genuinely traded at the market. */
  matchedCrops: string[];
  /** 1 per exact match, 0.5 per broad-category match. */
  score: number;
}

/** Which of the farmer's crops does this market genuinely trade? */
export function matchMarketCrops(
  farmerCrops: string[],
  marketCrops: string[]
): CropMatchResult {
  const matched = new Set<string>();
  let score = 0;

  const marketCanonical = marketCrops
    .map((c) => ({ raw: c, canon: canonicalizeCrop(c) }))
    .filter((c) => c.canon.length > 0);

  for (const fc of farmerCrops) {
    const fcCanon = canonicalizeCrop(fc);
    if (!fcCanon) continue;

    let best: { weight: number; display: string } | null = null;
    for (const mc of marketCanonical) {
      if (mc.canon === fcCanon) {
        best = { weight: 1, display: fcCanon };
        break; // exact match - strongest possible, stop early
      }
      const covered = CATEGORY_COVERAGE[mc.canon]?.has(fcCanon);
      if (covered && (!best || best.weight < 0.5)) {
        best = { weight: 0.5, display: fcCanon };
      }
    }
    if (best) {
      matched.add(best.display);
      score += best.weight;
    }
  }

  return { matchedCrops: [...matched], score: Math.round(score * 10) / 10 };
}

/* ------------------------- place-name normalisation ------------------------ */

/**
 * Aliases used ONLY to link live mandi-price records (AGMARKNET spelling,
 * e.g. "Bangalore APMC") to reference market entries ("Bengaluru APMC").
 * Used for the honest "live demand" badge, never to invent prices.
 */
const PLACE_ALIASES: [RegExp, string][] = [
  [/bangalore|bengaluru|benglur/, "bengaluru"],
  [/mysore|mysuru/, "mysuru"],
  [/mangalore|mangaluru|mangalore/, "mangaluru"],
  [/hubli|hubballi/, "hubballi"],
  [/belgaum|belagavi/, "belagavi"],
  [/bijapur|vijayapura/, "vijayapura"],
  [/gulbarga|kalaburagi/, "kalaburagi"],
  [/shimoga|shivamogga/, "shivamogga"],
  [/tumkur|tumakuru/, "tumakuru"],
  [/chikmagalur|chikkamagaluru/, "chikkamagaluru"],
  [/bellary|ballari/, "ballari"],
  [/bidar/, "bidar"],
  [/raichur/, "raichur"],
  [/kolar/, "kolar"],
  [/hassan/, "hassan"],
  [/mandya/, "mandya"],
  [/udupi/, "udupi"],
  [/dharwad/, "dharwad"],
  [/gadag/, "gadag"],
  [/haveri|byadgi/, "haveri"],
  [/davanagere|harihara/, "davanagere"],
  [/koppal/, "koppal"],
  [/yadgir/, "yadgir"],
  [/ramanagara/, "ramanagara"],
  [/chikkaballapur|chikballapur/, "chikkaballapur"],
  [/chamarajanagar/, "chamarajanagar"],
  [/karwar|uttara\s*kannada/, "uttara kannada"],
  [/madikeri|kodagu|coorg/, "kodagu"],
];

/** Normalise a place string to a comparable token ("" when nothing known). */
export function normalizePlace(raw: string): string[] {
  const s = (raw ?? "").toLowerCase().replace(/[^a-z\s]/g, " ");
  const out: string[] = [];
  for (const [re, token] of PLACE_ALIASES) {
    if (re.test(s)) out.push(token);
  }
  if (out.length === 0 && s.trim()) out.push(s.trim().replace(/\s+/g, " "));
  return out;
}
