/**
 * GET /api/schemes
 *
 * Returns government schemes from the GovScheme table. On the first call the
 * table is seeded from the curated baseline (src/lib/schemes-data.ts).
 * The daily /api/schemes/sync refreshes details and adds new schemes, so the
 * list grows automatically while old schemes are preserved.
 */
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { SCHEMES } from "@/lib/schemes-data";

export const dynamic = "force-dynamic";

interface TrilingualJson {
  en: string;
  kn: string;
  hi: string;
}

export interface SchemeApiItem {
  id: string;
  level: "central" | "karnataka";
  name: TrilingualJson;
  short: TrilingualJson;
  website: string;
  eligibility: TrilingualJson[];
  benefits: TrilingualJson[];
  documents: TrilingualJson[];
  applySteps: TrilingualJson[];
  source: string;
  lastVerified: string;
}

function parseTri(json: string, fallback: TrilingualJson): TrilingualJson {
  try {
    const parsed: unknown = JSON.parse(json);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const o = parsed as Record<string, unknown>;
      return {
        en: typeof o.en === "string" ? o.en : fallback.en,
        kn: typeof o.kn === "string" ? o.kn : fallback.kn,
        hi: typeof o.hi === "string" ? o.hi : fallback.hi,
      };
    }
  } catch {
    /* keep fallback */
  }
  return fallback;
}

function parseTriArray(json: string, fallback: TrilingualJson[]): TrilingualJson[] {
  try {
    const parsed: unknown = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
        .filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x))
        .map((o) => ({
          en: typeof o.en === "string" ? o.en : "",
          kn: typeof o.kn === "string" ? o.kn : "",
          hi: typeof o.hi === "string" ? o.hi : "",
        }))
        .filter((x) => x.en || x.kn || x.hi);
    }
  } catch {
    /* keep fallback */
  }
  return fallback;
}

export async function seedIfEmpty(): Promise<void> {
  const count = await db.govScheme.count();
  if (count > 0) return;
  await db.govScheme.createMany({
    data: SCHEMES.map((s) => ({
      slug: s.id,
      level: s.level,
      nameEn: s.name.en,
      nameKn: s.name.kn,
      nameHi: s.name.hi,
      shortEn: s.short.en,
      shortKn: s.short.kn,
      shortHi: s.short.hi,
      website: s.website,
      eligibility: JSON.stringify(s.eligibility),
      benefits: JSON.stringify(s.benefits),
      documents: JSON.stringify(s.documents),
      applySteps: JSON.stringify(s.applySteps),
      source: "curated",
      lastVerified: new Date(),
    })),
  });
}

export async function GET() {
  try {
    await seedIfEmpty();
    const rows = await db.govScheme.findMany({
      orderBy: [{ level: "asc" }, { createdAt: "desc" }],
      take: 100,
    });
    const schemes: SchemeApiItem[] = rows.map((r) => ({
      id: r.slug,
      level: r.level === "karnataka" ? "karnataka" : "central",
      name: { en: r.nameEn, kn: r.nameKn, hi: r.nameHi },
      short: { en: r.shortEn, kn: r.shortKn, hi: r.shortHi },
      website: r.website,
      eligibility: parseTriArray(r.eligibility, []),
      benefits: parseTriArray(r.benefits, []),
      documents: parseTriArray(r.documents, []),
      applySteps: parseTriArray(r.applySteps, []),
      source: r.source,
      lastVerified: r.lastVerified.toISOString(),
    }));
    return NextResponse.json({ schemes, count: schemes.length });
  } catch (err) {
    console.error("GET /api/schemes failed:", err);
    // Static fallback so the section never breaks
    const schemes: SchemeApiItem[] = SCHEMES.map((s) => ({
      id: s.id,
      level: s.level,
      name: s.name,
      short: s.short,
      website: s.website,
      eligibility: s.eligibility,
      benefits: s.benefits,
      documents: s.documents,
      applySteps: s.applySteps,
      source: "curated",
      lastVerified: new Date().toISOString(),
    }));
    return NextResponse.json({ schemes, count: schemes.length, fallback: true });
  }
}
