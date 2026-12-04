import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

export const maxDuration = 60;

const LANG_NAMES: Record<string, string> = {
  kn: "Kannada (ಕನ್ನಡ)",
  hi: "Hindi (हिंदी)",
  en: "English",
};

function toLang(v: unknown): "kn" | "hi" | "en" {
  return v === "kn" || v === "hi" || v === "en" ? v : "en";
}

function langName(v: unknown): string {
  return LANG_NAMES[toLang(v)];
}

async function readBody(req: NextRequest): Promise<Record<string, unknown>> {
  try {
    const parsed: unknown = await req.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // ignore invalid JSON body
  }
  return {};
}

function toStr(v: unknown): string {
  return typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim();
}

function toNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}

function toStrArr(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => (typeof x === "string" ? x.trim() : ""))
    .filter((s) => s.length > 0);
}

/** Extract the first balanced {...} or [...] block from arbitrary text. */
function extractJsonBlock(text: string): string | null {
  const opener = text.search(/[{[]/);
  if (opener === -1) return null;
  const openCh = text[opener];
  const closeCh = openCh === "{" ? "}" : "]";
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = opener; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === openCh) depth++;
    else if (c === closeCh) {
      depth--;
      if (depth === 0) return text.slice(opener, i + 1);
    }
  }
  return null;
}

/** Parse JSON robustly: strips markdown fences and extracts the first JSON block. */
function parseJsonLoose(raw: string): unknown {
  const text = raw.trim();
  const candidates: string[] = [];
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence && fence[1]) candidates.push(fence[1].trim());
  candidates.push(text);
  const block = extractJsonBlock(text);
  if (block) candidates.push(block);
  for (const c of candidates) {
    try {
      return JSON.parse(c) as unknown;
    } catch {
      // try next candidate
    }
  }
  throw new Error("invalid_json");
}

const SYSTEM_PROMPT = [
  "You are an expert Indian agronomist advising smallholder farmers in Karnataka, India.",
  "Consider the Karnataka agro-climate, the given season (kharif/rabi/summer), soil conditions, irrigation availability and the farmer's total budget.",
  "Use locally realistic numbers: costs in INR, yields in quintal for the whole land area, and sale prices close to typical Karnataka mandi (APMC) prices.",
  "Numbers must be internally consistent: revenueLow/revenueHigh should be roughly yieldLow/yieldHigh x realistic market price for the whole area, and profitLow/profitHigh = revenue - estExpenses.",
  "estExpenses is the TOTAL cultivation cost for the given land area; seedCost is per acre.",
  "Never guarantee profits - always give ranges based on assumptions.",
  "NEVER invent exact chemical dosages; describe fertilizer needs in simple general words.",
  "Respond ONLY with valid JSON. No markdown fences, no text before or after the JSON.",
].join(" ");

const JSON_SHAPE = `{
  "crops": [
    {
      "name": "crop name in English",
      "nameKn": "crop name in Kannada script (always)",
      "nameHi": "crop name in Hindi script (always)",
      "why": "2-3 sentences in <Lang> on why this crop suits this farmer",
      "durationDays": 110,
      "seedCost": 2500,
      "fertilizerNeeds": "simple description in <Lang>, no exact chemical dosages",
      "waterNeeds": "simple description in <Lang>",
      "estExpenses": 35000,
      "yieldLow": 8,
      "yieldHigh": 12,
      "yieldUnit": "quintal",
      "revenueLow": 40000,
      "revenueHigh": 60000,
      "profitLow": 5000,
      "profitHigh": 25000,
      "risks": ["risk in <Lang>", "risk in <Lang>"],
      "tips": ["tip in <Lang>", "tip in <Lang>", "tip in <Lang>"],
      "suitability": 85
    }
  ],
  "assumptions": ["assumption in <Lang>", "assumption in <Lang>", "assumption in <Lang>"],
  "disclaimer": "disclaimer in <Lang>: costs and profits are estimates, not guarantees"
}`;

const FIX_MESSAGE =
  "Your previous response was not valid JSON with the required structure. " +
  "Fix your JSON and return ONLY the corrected valid JSON object with exactly the required fields. " +
  "No markdown fences, no explanations before or after.";

type LlmReply = { choices?: Array<{ message?: { content?: string } }> };

interface CropOut {
  name: string;
  nameKn: string;
  nameHi: string;
  why: string;
  durationDays: number;
  seedCost: number;
  fertilizerNeeds: string;
  waterNeeds: string;
  estExpenses: number;
  yieldLow: number;
  yieldHigh: number;
  yieldUnit: string;
  revenueLow: number;
  revenueHigh: number;
  profitLow: number;
  profitHigh: number;
  risks: string[];
  tips: string[];
  suitability: number;
}

function parseCrops(data: unknown): { crops: CropOut[]; assumptions: string[]; disclaimer: string } | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;
  const rawCrops = obj.crops;
  if (!Array.isArray(rawCrops) || rawCrops.length < 1 || rawCrops.length > 5) return null;
  const crops: CropOut[] = [];
  for (const rc of rawCrops) {
    if (!rc || typeof rc !== "object" || Array.isArray(rc)) return null;
    const c = rc as Record<string, unknown>;
    const name = toStr(c.name);
    const nameKn = toStr(c.nameKn);
    const nameHi = toStr(c.nameHi);
    const why = toStr(c.why);
    if (!name || !nameKn || !nameHi || !why) return null;
    const durationDays = toNum(c.durationDays);
    const seedCost = toNum(c.seedCost);
    const estExpenses = toNum(c.estExpenses);
    let yieldLow = toNum(c.yieldLow);
    let yieldHigh = toNum(c.yieldHigh);
    let revenueLow = toNum(c.revenueLow);
    let revenueHigh = toNum(c.revenueHigh);
    let profitLow = toNum(c.profitLow);
    let profitHigh = toNum(c.profitHigh);
    let suitability = toNum(c.suitability);
    if (
      Number.isNaN(durationDays) ||
      Number.isNaN(seedCost) ||
      Number.isNaN(estExpenses) ||
      Number.isNaN(yieldLow) ||
      Number.isNaN(yieldHigh) ||
      Number.isNaN(revenueLow) ||
      Number.isNaN(revenueHigh) ||
      Number.isNaN(profitLow) ||
      Number.isNaN(profitHigh) ||
      Number.isNaN(suitability)
    ) {
      return null;
    }
    if (yieldLow > yieldHigh) [yieldLow, yieldHigh] = [yieldHigh, yieldLow];
    if (revenueLow > revenueHigh) [revenueLow, revenueHigh] = [revenueHigh, revenueLow];
    if (profitLow > profitHigh) [profitLow, profitHigh] = [profitHigh, profitLow];
    suitability = Math.max(0, Math.min(100, Math.round(suitability)));
    const risks = toStrArr(c.risks);
    const tips = toStrArr(c.tips);
    if (risks.length < 1 || tips.length < 1) return null;
    crops.push({
      name,
      nameKn,
      nameHi,
      why,
      durationDays: Math.max(1, Math.round(durationDays)),
      seedCost: Math.max(0, seedCost),
      fertilizerNeeds: toStr(c.fertilizerNeeds),
      waterNeeds: toStr(c.waterNeeds),
      estExpenses: Math.max(0, estExpenses),
      yieldLow: Math.max(0, yieldLow),
      yieldHigh: Math.max(0, yieldHigh),
      yieldUnit: toStr(c.yieldUnit) || "quintal",
      revenueLow: Math.max(0, revenueLow),
      revenueHigh: Math.max(0, revenueHigh),
      profitLow,
      profitHigh,
      risks,
      tips,
      suitability,
    });
  }
  const assumptions = toStrArr(obj.assumptions);
  const disclaimer = toStr(obj.disclaimer);
  if (assumptions.length < 1 || !disclaimer) return null;
  crops.sort((a, b) => b.suitability - a.suitability);
  return { crops, assumptions, disclaimer };
}

export async function POST(req: NextRequest) {
  const body = await readBody(req);
  const state = toStr(body.state);
  const district = toStr(body.district);
  const landArea = toNum(body.landArea);
  const budget = toNum(body.budget);
  const areaUnit = toStr(body.areaUnit);
  const irrigation = toStr(body.irrigation);
  const season = toStr(body.season);
  if (!state || !district) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  if (Number.isNaN(landArea) || landArea <= 0 || Number.isNaN(budget) || budget <= 0) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  if (areaUnit !== "acre" && areaUnit !== "hectare") {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  if (!["rainfed", "canal", "borewell", "drip", "sprinkler"].includes(irrigation)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }
  if (!["kharif", "rabi", "summer"].includes(season)) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const lang = toLang(body.language);
  const langTxt = langName(lang);
  const soilType = toStr(body.soilType);
  const village = toStr(body.village);
  const soilPhRaw = toNum(body.soilPh);
  const soilPh = Number.isNaN(soilPhRaw) ? null : soilPhRaw;

  const system = SYSTEM_PROMPT.split("<Lang>").join(langTxt);
  const userPrompt = [
    "Recommend the best crops for this farmer. Return EXACTLY 5 crops ranked by suitability (highest first, suitability 0-100).",
    "risks: 2-3 items each; tips: 2-4 items each; assumptions: 3-4 items.",
    `All descriptive strings must be written in ${langTxt} ONLY (except "name" in English, "nameKn" in Kannada script, "nameHi" in Hindi script).`,
    "",
    "Farmer's details:",
    `- State: ${state}`,
    `- District: ${district}`,
    `- Village: ${village || "not given"}`,
    `- Soil type: ${soilType || "not given"}`,
    `- Soil pH: ${soilPh != null ? String(soilPh) : "not given"}`,
    `- Land area: ${landArea} ${areaUnit}`,
    `- Irrigation: ${irrigation}`,
    `- Season: ${season}`,
    `- Total budget (INR): ${budget}`,
    "",
    `Return ONLY a JSON object in exactly this shape:\n${JSON_SHAPE}`,
  ].join("\n");

  const baseMessages = [
    { role: "assistant" as const, content: system },
    { role: "user" as const, content: userPrompt },
  ];

  try {
    const zai = await ZAI.create();
    let parsed: ReturnType<typeof parseCrops> = null;
    let raw = "";

    for (let attempt = 0; attempt < 2; attempt++) {
      const messages =
        attempt === 0
          ? baseMessages
          : [
              ...baseMessages,
              { role: "assistant" as const, content: raw },
              { role: "user" as const, content: FIX_MESSAGE },
            ];
      const completion = await zai.chat.completions.create({
        messages,
        thinking: { type: "disabled" },
      });
      const data = completion as LlmReply | undefined;
      raw = (data?.choices?.[0]?.message?.content ?? "").trim();
      if (!raw) continue;
      try {
        parsed = parseCrops(parseJsonLoose(raw));
      } catch {
        parsed = null;
      }
      if (parsed) break;
    }

    if (!parsed) {
      return NextResponse.json({ error: "ai_unavailable" }, { status: 502 });
    }
    return NextResponse.json(parsed);
  } catch (err) {
    console.error("POST /api/ai/crop-recommend failed:", err);
    return NextResponse.json({ error: "ai_unavailable" }, { status: 502 });
  }
}
