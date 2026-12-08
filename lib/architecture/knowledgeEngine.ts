/**
 * Modular Architectural Knowledge Engine (Phase 2).
 * Separates structured building-code & material reference retrieval (RAG)
 * from parametric geometry generation.
 *
 * Additional external providers (e.g., licensed BIM/CAD catalogs or regional
 * municipal bylaws APIs) can be plugged in via `KnowledgeSourceAdapter`.
 */

export interface KnowledgeSourceMetadata {
  sourceId: string;
  sourceName: string;
  authority: string;
  license: "Public Standard Reference" | "Open Engineering Reference" | "Licensed Catalog";
  region: string;
  lastVerifiedDate: string;
}

export interface ArchitecturalKnowledgeEntry {
  id: string;
  topic: "room_dimensions" | "staircase" | "setbacks" | "ventilation" | "structural" | "materials";
  title: string;
  summary: string;
  constraints: Record<string, number | string>;
  keywords: string[];
  source: KnowledgeSourceMetadata;
}

export interface KnowledgeSourceAdapter {
  readonly adapterId: string;
  search(query: string, region?: string): Promise<ArchitecturalKnowledgeEntry[]> | ArchitecturalKnowledgeEntry[];
}

const NBC_INDIA_SOURCE: KnowledgeSourceMetadata = {
  sourceId: "nbc-india-2016-part3",
  sourceName: "National Building Code of India (NBC 2016) — Part 3 & Part 4",
  authority: "Bureau of Indian Standards (BIS)",
  license: "Public Standard Reference",
  region: "India",
  lastVerifiedDate: "2025-01-15",
};

const IS_STRUCTURAL_SOURCE: KnowledgeSourceMetadata = {
  sourceId: "is-456-13920-ref",
  sourceName: "IS 456:2000 & IS 13920 Ductile Detailing Reference",
  authority: "Bureau of Indian Standards (BIS)",
  license: "Public Standard Reference",
  region: "India",
  lastVerifiedDate: "2025-01-15",
};

const BUILTIN_KNOWLEDGE_BASE: ArchitecturalKnowledgeEntry[] = [
  {
    id: "nbc-habitable-room-min",
    topic: "room_dimensions",
    title: "Minimum Habitable Room & Kitchen Dimensions",
    summary:
      "Habitable rooms (living/bedroom) should have a minimum floor area of 9.5 sq.m (~102 sq.ft) with minimum width 2.4m (~8 ft). Kitchens require at least 5.0 sq.m (~54 sq.ft) with 1.8m (~6 ft) minimum width. Bathrooms/WC require min 1.8 sq.m (~20 sq.ft).",
    constraints: {
      minHabitableWidthFt: 8,
      minHabitableAreaSqFt: 100,
      minKitchenWidthFt: 6,
      minBathroomWidthFt: 4,
      minCeilingHeightFt: 9.0,
    },
    keywords: ["room", "bedroom", "living", "kitchen", "bathroom", "size", "minimum", "area", "height"],
    source: NBC_INDIA_SOURCE,
  },
  {
    id: "nbc-staircase-geometry",
    topic: "staircase",
    title: "Residential Staircase Width, Riser & Tread Norms",
    summary:
      "Internal residential staircases should have a minimum clear width of 0.9m–1.0m (~3.0–3.5 ft per flight), maximum riser 190mm (7.5 in), minimum tread 250mm (10 in), and clear headroom >= 2.2m (7.2 ft).",
    constraints: {
      minFlightWidthFt: 3.0,
      maxRiserInches: 7.5,
      minTreadInches: 10,
      minHeadroomFt: 7.2,
    },
    keywords: ["stair", "staircase", "riser", "tread", "headroom", "flight", "floor"],
    source: NBC_INDIA_SOURCE,
  },
  {
    id: "nbc-setback-open-space",
    topic: "setbacks",
    title: "Plot Setbacks, Road Frontage & Daylight Ventilation",
    summary:
      "Residential plots require front setback for portico/entry and side/rear setbacks for natural cross-ventilation and daylighting. Every habitable room must have at least one exterior window or ventilator opening.",
    constraints: {
      recommendedFrontSetbackFt: 3.0,
      minWindowAreaRatio: 0.1,
    },
    keywords: ["plot", "setback", "road", "window", "ventilation", "daylight", "frontage", "boundary"],
    source: NBC_INDIA_SOURCE,
  },
  {
    id: "is456-rcc-framing",
    topic: "structural",
    title: "RCC Frame Column Grid & Slab Thickness Guidelines",
    summary:
      "G+1 to G+3 residential RCC frames typically use M20–M25 concrete with Fe 500D/550D TMT bars, 125mm (5 in) two-way slab thickness, and 230mm (9 in) exterior masonry walls with 115mm (4.5 in) interior partitions.",
    constraints: {
      minConcreteGrade: "M25",
      slabThicknessInches: 5,
      exteriorWallInches: 9,
      interiorWallInches: 4.5,
    },
    keywords: ["rcc", "column", "slab", "concrete", "steel", "structural", "wall", "thickness"],
    source: IS_STRUCTURAL_SOURCE,
  },
];

export class BuiltinStandardsAdapter implements KnowledgeSourceAdapter {
  readonly adapterId = "builtin-nbc-is-standards";

  search(query: string, region = "India"): ArchitecturalKnowledgeEntry[] {
    const q = query.toLowerCase();
    const scored = BUILTIN_KNOWLEDGE_BASE.filter(
      (entry) => !region || entry.source.region.toLowerCase() === region.toLowerCase()
    ).map((entry) => {
      const hits = entry.keywords.reduce((acc, kw) => (q.includes(kw) ? acc + 1 : acc), 0);
      return { entry, hits };
    });

    const matched = scored.filter((s) => s.hits > 0).sort((a, b) => b.hits - a.hits);
    return (matched.length > 0 ? matched : scored).map((s) => s.entry);
  }
}

const registeredAdapters: KnowledgeSourceAdapter[] = [new BuiltinStandardsAdapter()];

export function registerKnowledgeAdapter(adapter: KnowledgeSourceAdapter): void {
  if (!registeredAdapters.some((a) => a.adapterId === adapter.adapterId)) {
    registeredAdapters.push(adapter);
  }
}

export async function retrieveArchitecturalGuidance(
  query: string,
  region = "India"
): Promise<ArchitecturalKnowledgeEntry[]> {
  const results = await Promise.all(registeredAdapters.map((a) => a.search(query, region)));
  return results.flat();
}
