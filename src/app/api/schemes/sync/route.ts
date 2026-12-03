/**
 * POST/GET /api/schemes/sync
 *
 * Daily refresh of government schemes using the LLM (z-ai-web-dev-sdk):
 *  - verifies/updates details of existing schemes (trilingual),
 *  - discovers NEW central / Karnataka farmer schemes announced recently and
 *    adds them automatically,
 *  - preserves every scheme already stored (never deletes),
 *  - stamps lastVerified with today's date and marks entries ai-refresh.
 *
 * Designed for a daily scheduler (cron). Every entry keeps its official
 * website so farmers can verify before applying.
 */
import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { seedIfEmpty } from "../route";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

interface Tri {
  en: string;
  kn: string;
  hi: string;
}

interface AiScheme {
  slug?: string;
  level?: string;
  name?: Tri;
  short?: Tri;
  website?: string;
  eligibility?: Tri[];
  benefits?: Tri[];
  documents?: Tri[];
  applySteps?: Tri[];
}

const SYSTEM_PROMPT = `You are a government-scheme researcher for an Indian farmer app (Karnataka focus).
Return STRICT JSON only, no markdown fences. Shape:
{"schemes":[{"slug":"kebab-case-id","level":"central"|"karnataka",
"name":{"en","kn","hi"},"short":{"en","kn","hi"},"website":"https://official.gov.in",
"eligibility":[{"en","kn","hi"},...],"benefits":[{"en","kn","hi"},...],
"documents":[{"en","kn","hi"},...],"applySteps":[{"en","kn","hi"},...]}]}
Rules:
- Include CURRENT farmer schemes only (central Government of India + Government of Karnataka).
- Include flagship ones: PM-KISAN, PMFBY, KCC, PM-KUSUM, SMAM, PKVY, e-NAM, Soil Health Card, Karnataka Raitha Siri, Krishi Yantra Dhare, Yashaswini, plus any NEWER schemes you know (e.g. Namo Drone Didi).
- kn = natural Kannada, hi = natural Hindi, en = simple English. Farmers must understand easily.
- website must be the OFFICIAL government portal.
- benefits must contain real amounts/subsidy rates where applicable; if unsure, keep generic wording.
- Keep every string VERY SHORT (max 8-12 words; max 2 items per list).
- Output ALL 8 schemes; keep the JSON compact (no extra whitespace).`;

function safeTri(v: unknown, fallback = ""): Tri {
  if (v && typeof v === "object" && !Array.isArray(v)) {
    const o = v as Record<string, unknown>;
    return {
      en: typeof o.en === "string" ? o.en : fallback,
      kn: typeof o.kn === "string" ? o.kn : fallback,
      hi: typeof o.hi === "string" ? o.hi : fallback,
    };
  }
  return { en: fallback, kn: fallback, hi: fallback };
}

function safeTriArray(v: unknown): Tri[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => safeTri(x))
    .filter((x) => x.en || x.kn || x.hi)
    .slice(0, 8);
}

/**
 * Extract scheme objects tolerantly: first try plain JSON.parse; if the model
 * output was truncated, scan the `"schemes":[...]` array and parse each
 * top-level object separately so earlier complete schemes still survive.
 */
function extractSchemes(raw: string): AiScheme[] {
  const jsonText = raw.replace(/```json|```/g, "").trim();
  const start = jsonText.indexOf("{");
  const end = jsonText.lastIndexOf("}");
  if (start < 0) return [];

  // 1. Whole-document parse when intact
  if (end > start) {
    try {
      const parsed = JSON.parse(jsonText.slice(start, end + 1)) as { schemes?: AiScheme[] };
      if (Array.isArray(parsed.schemes)) return parsed.schemes;
    } catch {
      /* fall through to salvage mode */
    }
  }

  // 2. Salvage mode: split the schemes array into individual objects
  const arrayStart = jsonText.indexOf("[", jsonText.indexOf("\"schemes\""));
  if (arrayStart < 0) return [];
  const objects: AiScheme[] = [];
  let depth = 0;
  let inStr = false;
  let esc = false;
  let objStart = -1;
  for (let i = arrayStart; i < jsonText.length; i++) {
    const c = jsonText[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{") {
      if (depth === 0) objStart = i;
      depth += 1;
    } else if (c === "}") {
      depth -= 1;
      if (depth === 0 && objStart >= 0) {
        try {
          const obj = JSON.parse(jsonText.slice(objStart, i + 1)) as AiScheme;
          objects.push(obj);
        } catch {
          /* skip malformed object */
        }
        objStart = -1;
      }
    } else if (depth === 0 && c === "]") {
      break;
    }
  }
  return objects;
}

function validScheme(s: AiScheme): boolean {
  const name = safeTri(s.name);
  const short = safeTri(s.short);
  return Boolean(name.en && short.en && (s.website ?? "").startsWith("http"));
}

async function runSync() {
  await seedIfEmpty();

  const zai = await ZAI.create();
  const completion = await zai.chat.completions.create({
    messages: [
      { role: "assistant", content: SYSTEM_PROMPT },
      {
        role: "user",
        content:
          "List the current central (India) and Karnataka farmer schemes with details as per the JSON shape. Include new/updated schemes you are aware of.",
      },
    ],
    thinking: { type: "disabled" },
  });

  const raw = ((completion as { choices?: Array<{ message?: { content?: string } }> })
    ?.choices?.[0]?.message?.content ?? "").trim();
  if (!raw) return NextResponse.json({ ok: false, reason: "empty_ai_reply" }, { status: 502 });

  const incoming = extractSchemes(raw).filter(validScheme);
  if (incoming.length === 0) {
    return NextResponse.json({ ok: false, reason: "no_valid_schemes" }, { status: 502 });
  }

  let added = 0;
  let updated = 0;
  const now = new Date();

  /** Normalized key for fuzzy scheme matching (avoids duplicate entries). */
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\u0C80-\u0CFF\u0900-\u097F]/g, "");
  const existing = await db.govScheme.findMany({ select: { slug: true, nameEn: true, nameKn: true, nameHi: true } });
  const matchExisting = (s: AiScheme): string | null => {
    const name = safeTri(s.name);
    const keys = [name.en, name.kn, name.hi].map(norm).filter((k) => k.length > 3);
    for (const e of existing) {
      const eKeys = [e.nameEn, e.nameKn, e.nameHi].map(norm);
      if (keys.some((k) => eKeys.some((ek) => ek.includes(k) || k.includes(ek)))) {
        return e.slug;
      }
    }
    return null;
  };

  for (const s of incoming) {
    const name = safeTri(s.name);
    const short = safeTri(s.short);
    const data = {
      level: s.level === "karnataka" ? "karnataka" : "central",
      nameEn: name.en,
      nameKn: name.kn || name.en,
      nameHi: name.hi || name.en,
      shortEn: short.en,
      shortKn: short.kn || short.en,
      shortHi: short.hi || short.en,
      website: String(s.website ?? ""),
      eligibility: JSON.stringify(safeTriArray(s.eligibility)),
      benefits: JSON.stringify(safeTriArray(s.benefits)),
      documents: JSON.stringify(safeTriArray(s.documents)),
      applySteps: JSON.stringify(safeTriArray(s.applySteps)),
      source: "ai-refresh",
      lastVerified: now,
    };
    try {
      // Prefer matching an existing scheme by name (any language) so the AI
      // never creates near-duplicate entries; only genuinely new schemes add rows.
      const matchedSlug =
        matchExisting(s) ??
        (await (async () => {
          const slug = String(s.slug ?? name.en)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 80);
          return slug && (await db.govScheme.findUnique({ where: { slug } })) ? slug : null;
        })());

      if (matchedSlug) {
        await db.govScheme.update({ where: { slug: matchedSlug }, data });
        updated += 1;
      } else {
        const slug = String(s.slug ?? name.en)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 80);
        if (!slug) continue;
        await db.govScheme.create({ data: { slug, ...data } });
        added += 1;
      }
    } catch {
      /* skip bad row */
    }
  }

  return NextResponse.json({ ok: true, added, updated, total: await db.govScheme.count(), verifiedAt: now.toISOString() });
}

export async function POST(_req: NextRequest) {
  try {
    return await runSync();
  } catch (err) {
    console.error("schemes sync failed:", err);
    return NextResponse.json({ ok: false, reason: "server_error" }, { status: 500 });
  }
}

export async function GET() {
  try {
    return await runSync();
  } catch (err) {
    console.error("schemes sync failed:", err);
    return NextResponse.json({ ok: false, reason: "server_error" }, { status: 500 });
  }
}
