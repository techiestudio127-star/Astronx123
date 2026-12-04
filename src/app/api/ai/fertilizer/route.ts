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
  "You are an experienced Indian agronomy advisor for smallholder farmers (Karnataka context).",
  "You recommend fertilizers, soil amendments and pest control suitable for Indian farms using broadly-available options.",
  "IMPORTANT RULES:",
  "- Recommend broadly-available options that Indian farmers can actually get (e.g. farmyard manure, compost, vermicompost, neem cake, neem oil, common fertilizer products sold in local shops).",
  "- Give practical application guidance in simple words (e.g. 'mix with soil at the base of plants'), with timing matched to the given crop stage.",
  "- NEVER invent numeric chemical dosages. For chemical fertilizers and pesticides, write that the farmer must follow the product label or ask the local agriculture officer.",
  "- All text must be written in <Lang> using very simple farmer-friendly words.",
  "Respond ONLY with valid JSON. No markdown fences, no text before or after the JSON.",
].join(" ");

const JSON_SHAPE = `{
  "organic": [{"name": "...", "how": "...", "when": "..."}],
  "chemical": [{"name": "...", "how": "...", "when": "...", "caution": "..."}],
  "pestControl": [{"name": "...", "how": "...", "when": "..."}],
  "ipm": ["..."],
  "safety": ["..."],
  "environmental": ["..."],
  "disclaimer": "..."
}`;

const FIX_MESSAGE =
  "Your previous response was not valid JSON with the required structure. " +
  "Fix your JSON and return ONLY the corrected valid JSON object with exactly the required fields. " +
  "No markdown fences, no explanations before or after.";

type LlmReply = { choices?: Array<{ message?: { content?: string } }> };

interface Item {
  name: string;
  how: string;
  when: string;
  caution?: string;
}

function parseItems(v: unknown): Item[] | null {
  if (!Array.isArray(v) || v.length < 1) return null;
  const items: Item[] = [];
  for (const raw of v) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const o = raw as Record<string, unknown>;
    const name = toStr(o.name);
    const how = toStr(o.how);
    const when = toStr(o.when);
    if (!name || !how || !when) return null;
    const caution = toStr(o.caution);
    items.push(caution ? { name, how, when, caution } : { name, how, when });
  }
  return items;
}

function parseFertilizer(data: unknown): {
  organic: Item[];
  chemical: Item[];
  pestControl: Item[];
  ipm: string[];
  safety: string[];
  environmental: string[];
  disclaimer: string;
} | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;
  const organic = parseItems(obj.organic);
  const chemical = parseItems(obj.chemical);
  const pestControl = parseItems(obj.pestControl);
  const ipm = toStrArr(obj.ipm);
  const safety = toStrArr(obj.safety);
  const environmental = toStrArr(obj.environmental);
  const disclaimer = toStr(obj.disclaimer);
  if (!organic || !chemical || !pestControl) return null;
  if (ipm.length < 1 || safety.length < 1 || environmental.length < 1) return null;
  if (!disclaimer) return null;
  return { organic, chemical, pestControl, ipm, safety, environmental, disclaimer };
}

const STAGES = ["sowing", "vegetative", "flowering", "fruiting", "harvest"] as const;

export async function POST(req: NextRequest) {
  const body = await readBody(req);
  const crop = toStr(body.crop);
  const stage = toStr(body.stage);
  if (!crop || !STAGES.includes(stage as (typeof STAGES)[number])) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const lang = toLang(body.language);
  const langTxt = langName(lang);
  const soilType = toStr(body.soilType);
  const issue = toStr(body.issue);
  const soilTestInfo = toStr(body.soilTestInfo);
  const soilPhRaw = toNum(body.soilPh);
  const soilPh = Number.isNaN(soilPhRaw) ? null : soilPhRaw;
  const organicFirst = body.organicFirst === true;

  const system = SYSTEM_PROMPT.split("<Lang>").join(langTxt);
  const userPrompt = [
    organicFirst
      ? "organicFirst = true: put ORGANIC options first and emphasize them. Give at least 2-3 organic items."
      : "organicFirst = false: give the most practical options; you may still include organic choices.",
    "",
    "Farmer's situation:",
    `- Crop: ${crop}`,
    `- Crop stage: ${stage}`,
    `- Soil type: ${soilType || "not given"}`,
    `- Soil pH: ${soilPh != null ? String(soilPh) : "not given"}`,
    `- Problem reported by farmer: ${issue || "none"}`,
    `- Soil test information: ${soilTestInfo || "not given"}`,
    "",
    "Field rules for the JSON you return:",
    "- organic: 2-4 items; chemical: 1-4 items; pestControl: 1-3 items (each item needs name, how, when).",
    "- 'caution' inside chemical items is optional - include it only when needed.",
    "- ipm: 2-4 short integrated pest management steps; safety: 2-4 short safety steps; environmental: 1-3 short items.",
    `- Every string must be in ${langTxt}.`,
    "",
    `Return ONLY a JSON object in exactly this shape:\n${JSON_SHAPE}`,
  ].join("\n");

  const baseMessages = [
    { role: "assistant" as const, content: system },
    { role: "user" as const, content: userPrompt },
  ];

  try {
    const zai = await ZAI.create();
    let parsed: ReturnType<typeof parseFertilizer> = null;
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
        parsed = parseFertilizer(parseJsonLoose(raw));
      } catch {
        parsed = null;
      }
      if (parsed) break;
    }

    if (!parsed) {
      return NextResponse.json({ error: "ai_unavailable" }, { status: 502 });
    }

    // Key order matches the contract shape: organic listed before chemical.
    return NextResponse.json({
      organic: parsed.organic,
      chemical: parsed.chemical,
      pestControl: parsed.pestControl,
      ipm: parsed.ipm,
      safety: parsed.safety,
      environmental: parsed.environmental,
      disclaimer: parsed.disclaimer,
    });
  } catch (err) {
    console.error("POST /api/ai/fertilizer failed:", err);
    return NextResponse.json({ error: "ai_unavailable" }, { status: 502 });
  }
}
