import { CompleteBlueprint } from "../types/blueprint";

export type UniversalSectionId =
  | "architecture"
  | "database"
  | "apis"
  | "workflows"
  | "feasibility"
  | "roadmap"
  | "code";

export interface UniversalSectionMeta {
  order: number;
  id: UniversalSectionId;
  label: string;
}

/**
 * Single source of truth for the 7 universal blueprint sections
 * required across every technology domain in exact order.
 */
export const UNIVERSAL_BLUEPRINT_SECTIONS: readonly UniversalSectionMeta[] = [
  { order: 1, id: "architecture", label: "Architecture" },
  { order: 2, id: "database", label: "Database & SQL" },
  { order: 3, id: "apis", label: "API Specs" },
  { order: 4, id: "workflows", label: "Workflows" },
  { order: 5, id: "feasibility", label: "Feasibility & Cost" },
  { order: 6, id: "roadmap", label: "Roadmap" },
  { order: 7, id: "code", label: "Starter Code" },
] as const;

const CIVIL_LEAK_TERMS = [
  "rcc footing",
  "room_schedule",
  "door_window_schedule",
  "civil_bill_of_quantities",
  "aac block",
  "plinth beam",
  "cantilevered staircase",
  "rooftop sky lounge",
  "statuario marble",
];

export interface BlueprintAuditResult {
  valid: boolean;
  missingSections: string[];
  domainLeaks: string[];
  consistencyIssues: string[];
}

/**
 * Validates that a generated blueprint contains all 7 universal sections,
 * has zero Civil Engineering leakage in non-civil technology domains,
 * and maintains consistency between Architecture, Database, APIs, Workflows, and Starter Code.
 */
export function validateUniversalBlueprint(
  blueprint: CompleteBlueprint,
  domain: string
): BlueprintAuditResult {
  const missingSections: string[] = [];
  const domainLeaks: string[] = [];
  const consistencyIssues: string[] = [];

  if (!blueprint.architecture?.diagramMermaid || !blueprint.architecture.components?.length) {
    missingSections.push("Architecture");
  }
  if (!blueprint.databaseDesign?.sqlSchema || !blueprint.databaseDesign.entities?.length) {
    missingSections.push("Database & SQL");
  }
  if (!blueprint.apiSpecs?.endpoints?.length) {
    missingSections.push("API Specs");
  }
  if (!blueprint.workflows?.diagramMermaid || !blueprint.workflows.workflows?.length) {
    missingSections.push("Workflows");
  }
  if (!blueprint.feasibility?.overallScore || !blueprint.costEstimation?.infrastructureCostMonthly?.length) {
    missingSections.push("Feasibility & Cost");
  }
  if (!blueprint.roadmap?.phases?.length) {
    missingSections.push("Roadmap");
  }
  if (!blueprint.codeScaffold?.fileTree || !blueprint.codeScaffold.starterFiles?.length) {
    missingSections.push("Starter Code");
  }

  // Strict domain isolation check: non-civil technology domains must never contain civil terms
  const isCivil = /civil|construction|architect/i.test(domain);
  if (!isCivil) {
    const serialized = JSON.stringify({
      summary: blueprint.summary,
      architecture: blueprint.architecture,
      databaseDesign: blueprint.databaseDesign,
      apiSpecs: blueprint.apiSpecs,
      workflows: blueprint.workflows,
      feasibility: blueprint.feasibility,
      roadmap: blueprint.roadmap,
      codeScaffold: blueprint.codeScaffold,
    }).toLowerCase();

    for (const term of CIVIL_LEAK_TERMS) {
      if (serialized.includes(term)) {
        domainLeaks.push(`Civil term leaked into ${domain}: "${term}"`);
      }
    }

    if (blueprint.modelSpecification?.type === "civil") {
      domainLeaks.push(`Civil 3D modelSpecification leaked into ${domain}`);
    }
  }

  // Cross-section consistency check: SQL tables / API paths should appear across sections
  const entityNames = (blueprint.databaseDesign?.entities || []).map((e) => e.name.toLowerCase());
  const nonUserEntity = entityNames.find((n) => n !== "users" && n !== "audit_logs");
  if (nonUserEntity) {
    const sqlHasEntity = blueprint.databaseDesign.sqlSchema.toLowerCase().includes(nonUserEntity);
    if (!sqlHasEntity) {
      consistencyIssues.push(`SQL DDL missing entity "${nonUserEntity}"`);
    }
  }

  const starterCodeJoined = (blueprint.codeScaffold?.starterFiles || [])
    .map((f) => `${f.path}\n${f.content}`)
    .join("\n")
    .toLowerCase();
  if (starterCodeJoined && blueprint.apiSpecs?.endpoints?.length) {
    const hasRouteOrValidation =
      starterCodeJoined.includes("zod") && starterCodeJoined.includes("nextresponse");
    if (!hasRouteOrValidation) {
      consistencyIssues.push("Starter Code missing Zod/NextResponse API contract alignment");
    }
  }

  return {
    valid: missingSections.length === 0 && domainLeaks.length === 0 && consistencyIssues.length === 0,
    missingSections,
    domainLeaks,
    consistencyIssues,
  };
}
