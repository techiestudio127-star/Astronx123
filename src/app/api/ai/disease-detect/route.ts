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

const TYPES = ["disease", "pest", "deficiency", "damage"] as const;
const SEVERITIES = ["low", "medium", "high"] as const;

interface DiagnosisOut {
  name: string;
  type: (typeof TYPES)[number];
  confidence: number;
  symptoms: string[];
  causes: string[];
  actions: string[];
  prevention: string[];
  severity: (typeof SEVERITIES)[number];
  consultExpert: boolean;
}

const LOCAL_DISCLAIMER: Record<string, string> = {
  kn: "ಇದು AI ಆಧಾರಿತ ಪ್ರಾಥಮಿಕ ವಿಶ್ಲೇಷಣೆಯಾಗಿದೆ. ಖಚಿತ ರೋಗನಿರ್ಣಯ ಮತ್ತು ಸುರಕ್ಷಿತ ಔಷಧ ಬಳಕೆಗಾಗಿ ನಿಮ್ಮ ಹತ್ತಿರದ ಕೃಷಿ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
  hi: "यह AI आधारित प्रारंभिक जाँच है. सटीक निदान और सुरक्षित दवा उपयोग के लिए अपने नज़दीकी कृषि अधिकारी से संपर्क करें.",
  en: "This is an AI-based preliminary analysis. For a confirmed diagnosis and safe pesticide use, contact your local agriculture officer.",
};

const LOCAL_UNANALYZABLE: Record<string, string> = {
  kn: "ಚಿತ್ರವನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ವಿಶ್ಲೇಷಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಚೆನ್ನಾಗಿ ಬೆಳಕಿರುವಲ್ಲಿ ಎಲೆ ಅಥವಾ ಕಾಯಿಯ ಹತ್ತಿರದ ಸ್ಪಷ್ಟ ಫೋಟೋ ತೆಗೆದು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
  hi: "चित्र को स्पष्ट रूप से जाँचना संभव नहीं हुआ. अच्छी रोशनी में पत्ते या फली का नज़दीकी साफ फोटो लेकर फिर कोशिश करें.",
  en: "The image could not be analyzed clearly. Please retake a sharp close-up photo of the leaf or pod in good light and try again.",
};

const FIX_MESSAGE =
  "Your previous response was not valid JSON with the required structure. " +
  "Fix your JSON and return ONLY the corrected valid JSON object with exactly the required fields. " +
  "No markdown fences, no explanations before or after.";

type LlmReply = { choices?: Array<{ message?: { content?: string } }> };

type VisionBody = {
  messages: Array<{
    role: "system" | "user" | "assistant";
    content:
      | string
      | Array<
          | { type: "text"; text: string }
          | { type: "image_url"; image_url: { url: string } }
        >;
  }>;
  thinking?: { type: "enabled" | "disabled" };
};

function parseDiagnoses(data: unknown): {
  qualityWarning: string | null;
  diagnoses: DiagnosisOut[];
} | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;
  const rawDiagnoses = obj.diagnoses;
  if (!Array.isArray(rawDiagnoses)) return null;
  if (rawDiagnoses.length > 3) return null;
  const diagnoses: DiagnosisOut[] = [];
  for (const rd of rawDiagnoses) {
    if (!rd || typeof rd !== "object" || Array.isArray(rd)) return null;
    const d = rd as Record<string, unknown>;
    const name = toStr(d.name);
    const type = toStr(d.type);
    const severity = toStr(d.severity);
    if (!name) return null;
    if (!TYPES.includes(type as (typeof TYPES)[number])) return null;
    if (!SEVERITIES.includes(severity as (typeof SEVERITIES)[number])) return null;
    const confidenceRaw = Number(d.confidence);
    if (!Number.isFinite(confidenceRaw)) return null;
    const confidence = Math.max(0, Math.min(1, confidenceRaw));
    const symptoms = toStrArr(d.symptoms);
    const causes = toStrArr(d.causes);
    const actions = toStrArr(d.actions);
    const prevention = toStrArr(d.prevention);
    if (symptoms.length < 1 || actions.length < 1 || prevention.length < 1) return null;
    let consultExpert = d.consultExpert === true;
    if (severity === "high" || confidence < 0.6) consultExpert = true;
    diagnoses.push({
      name,
      type: type as (typeof TYPES)[number],
      confidence,
      symptoms,
      causes,
      actions,
      prevention,
      severity: severity as (typeof SEVERITIES)[number],
      consultExpert,
    });
  }
  diagnoses.sort((a, b) => b.confidence - a.confidence);
  const warningRaw = obj.qualityWarning;
  let qualityWarning: string | null = null;
  if (typeof warningRaw === "string" && warningRaw.trim()) {
    qualityWarning = warningRaw.trim();
  }
  return { qualityWarning, diagnoses };
}

export async function POST(req: NextRequest) {
  const body = await readBody(req);
  const imageDataUrl = toStr(body.imageDataUrl);
  const cropName = toStr(body.cropName);
  if (!imageDataUrl.startsWith("data:image/") || imageDataUrl.length >= 6_000_000) {
    return NextResponse.json({ error: "invalid_image" }, { status: 400 });
  }
  if (!cropName) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const lang = toLang(body.language);
  const langTxt = langName(lang);

  const promptText = [
    `You are an expert plant pathologist for Indian crops (Karnataka context). The crop is: ${cropName}.`,
    `Analyze the attached plant photo for diseases, pests, nutrient deficiencies or physical damage.`,
    "",
    "Strict rules:",
    "- Maximum 3 diagnoses, ranked by confidence (highest first).",
    "- confidence: number between 0 and 1.",
    '- type must be exactly one of: "disease", "pest", "deficiency", "damage".',
    '- severity must be exactly one of: "low", "medium", "high".',
    "- symptoms, causes: 1-4 short items each. actions: 3-5 short step-by-step items. prevention: 1-4 short items.",
    `- ALL descriptive strings must be written in ${langTxt} using very simple farmer-friendly words.`,
    "- NEVER give exact pesticide or chemical dosages; instead say to follow the product label or ask the local agriculture officer.",
    '- Set consultExpert=true when severity is "high" OR confidence is below 0.6.',
    "- Be honest about uncertainty.",
    "- If the photo is blurry, too dark, not a plant, or shows multiple unrelated plants, set qualityWarning to a short helpful message in the answer language and return diagnoses: [].",
    "",
    "Return ONLY a JSON object in exactly this shape (no markdown fences, no extra text):",
    `{"qualityWarning": null, "diagnoses": [{"name": "...", "type": "disease", "confidence": 0.8, "symptoms": ["..."], "causes": ["..."], "actions": ["...", "...", "..."], "prevention": ["..."], "severity": "medium", "consultExpert": false}]}`,
  ].join("\n");

  const baseMessages: VisionBody["messages"] = [
    {
      role: "user",
      content: [
        { type: "text", text: promptText },
        { type: "image_url", image_url: { url: imageDataUrl } },
      ],
    },
  ];

  try {
    const zai = await ZAI.create();
    let parsed: ReturnType<typeof parseDiagnoses> = null;
    let raw = "";

    for (let attempt = 0; attempt < 2; attempt++) {
      const messages: VisionBody["messages"] =
        attempt === 0
          ? baseMessages
          : [
              ...baseMessages,
              { role: "assistant", content: raw },
              { role: "user", content: FIX_MESSAGE },
            ];
      const visionBody = { messages, thinking: { type: "disabled" as const } };
      const completion = await zai.chat.completions.createVision(
        visionBody as unknown as Parameters<typeof zai.chat.completions.createVision>[0]
      );
      const data = completion as LlmReply | undefined;
      raw = (data?.choices?.[0]?.message?.content ?? "").trim();
      if (!raw) continue;
      try {
        parsed = parseDiagnoses(parseJsonLoose(raw));
      } catch {
        parsed = null;
      }
      if (parsed) break;
    }

    if (!parsed) {
      return NextResponse.json({ error: "ai_unavailable" }, { status: 502 });
    }

    // If nothing could be diagnosed, always give a localized quality warning.
    if (parsed.diagnoses.length === 0 && !parsed.qualityWarning) {
      parsed.qualityWarning = LOCAL_UNANALYZABLE[lang];
    }

    return NextResponse.json({
      qualityWarning: parsed.qualityWarning,
      diagnoses: parsed.diagnoses,
      disclaimer: LOCAL_DISCLAIMER[lang],
    });
  } catch (err) {
    console.error("POST /api/ai/disease-detect failed:", err);
    return NextResponse.json({ error: "ai_unavailable" }, { status: 502 });
  }
}
