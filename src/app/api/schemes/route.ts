/**
 * GET /api/schemes -> all schemes (curated baseline + auto-added), newest first.
 * Triggers a background daily sync when stale; reads never block on it.
 */
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isSchemeSyncStale, syncSchemes, getLastSchemeSync } from "@/lib/scheme-sync";
import { SCHEME_SEED, type SchemeDetailSections } from "@/lib/scheme-seed";

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { data: unknown; ts: number }>();

/** Invalidate the schemes response cache (called after a forced sync). */
export function clearSchemesCache(): void {
  cache.clear();
}

export interface SchemeApiItem {
  slug: string;
  name: string;
  nameKn: string;
  nameHi: string;
  short: string;
  shortKn: string;
  shortHi: string;
  level: string;
  website: string;
  details: SchemeDetailSections;
  autoAdded: boolean;
  addedAt: string;
  sourceUrl: string;
}

function rowToItem(r: {
  slug: string;
  name: string;
  nameKn: string;
  nameHi: string;
  short: string;
  shortKn: string;
  shortHi: string;
  level: string;
  website: string;
  details: string;
  autoAdded: boolean;
  addedAt: Date;
  sourceUrl: string;
}): SchemeApiItem {
  let details: SchemeDetailSections = { eligibility: [], benefits: [], documents: [], applySteps: [] };
  try {
    const parsed = JSON.parse(r.details) as Partial<SchemeDetailSections>;
    details = {
      eligibility: Array.isArray(parsed.eligibility) ? parsed.eligibility : [],
      benefits: Array.isArray(parsed.benefits) ? parsed.benefits : [],
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      applySteps: Array.isArray(parsed.applySteps) ? parsed.applySteps : [],
    };
  } catch {
    // keep empty sections
  }
  return {
    slug: r.slug,
    name: r.name,
    nameKn: r.nameKn,
    nameHi: r.nameHi,
    short: r.short,
    shortKn: r.shortKn,
    shortHi: r.shortHi,
    level: r.level,
    website: r.website,
    details,
    autoAdded: r.autoAdded,
    addedAt: r.addedAt.toISOString(),
    sourceUrl: r.sourceUrl,
  };
}

export async function GET() {
  const hit = cache.get("all");
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
    return NextResponse.json(hit.data);
  }

  // background daily refresh (never blocks the read)
  const stale = await isSchemeSyncStale().catch(() => false);
  if (stale) {
    void syncSchemes(false).catch(() => undefined);
  }

  try {
    const rows = await db.scheme.findMany({
      orderBy: [{ addedAt: "desc" }, { name: "asc" }],
    });

    // Fallback to curated seed if the table is empty (first boot / db error)
    const items: SchemeApiItem[] =
      rows.length > 0
        ? rows.map(rowToItem)
        : SCHEME_SEED.map(s =>
            rowToItem({
              slug: s.slug,
              name: s.name,
              nameKn: s.nameKn,
              nameHi: s.nameHi,
              short: s.short,
              shortKn: s.shortKn,
              shortHi: s.shortHi,
              level: s.level,
              website: s.website,
              details: JSON.stringify(s.details),
              autoAdded: false,
              addedAt: new Date(),
              sourceUrl: "",
            })
          );

    const sync = await getLastSchemeSync();
    const payload = {
      schemes: items,
      autoCount: items.filter(i => i.autoAdded).length,
      sync: sync
        ? { lastSyncAt: sync.lastSyncAt.toISOString(), lastStatus: sync.lastStatus, lastResult: sync.lastResult }
        : null,
    };
    cache.set("all", { data: payload, ts: Date.now() });
    return NextResponse.json(payload);
  } catch (err) {
    console.error("GET /api/schemes failed:", err);
    return NextResponse.json({ error: "schemes_unavailable" }, { status: 502 });
  }
}
