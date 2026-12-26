import { z } from "zod";
import {
  CompleteBlueprint,
  ModificationHistoryEntry,
  ProjectModificationOperation,
  UniversalModelSpec,
  VisualStyleConfig,
} from "../types/blueprint";
import { synthesizeBlueprint } from "./synthesizer";
import { normalizeGeminiKey, VERIFIED_GEMINI_MODELS } from "./provider";
import { buildArchitectureMermaid } from "./domainBlueprintBuilder";

export const OperationSchema = z.object({
  op: z.enum([
    "UPDATE_TITLE",
    "UPDATE_SUMMARY",
    "UPDATE_REQUIREMENTS",
    "UPDATE_TECH_STACK",
    "UPDATE_VISUAL_STYLE",
    "UPDATE_BRANCH_MODEL",
    "REGENERATE_FROM_REQUIREMENTS",
  ]),
  target: z.string().optional(),
  payload: z.record(z.any()),
});

export interface AssistantProjectContext {
  projectId: string;
  title: string;
  description: string;
  domain: string;
  complexity: string;
  branch: string;
  blueprint: CompleteBlueprint;
  chatHistory: { role: string; content: string }[];
}

export interface ProjectModificationOutcome {
  updatedTitle: string;
  updatedDescription: string;
  updatedBlueprint: CompleteBlueprint;
  appliedOperations: ProjectModificationOperation[];
  appliedChanges: string[];
  failedOperations: string[];
  validationPassed: boolean;
  regenerationStatus: "none" | "partial" | "full";
  explanation: string;
}

const COLOR_MAP: Record<string, { bg: string; surface?: string; accent?: string }> = {
  "dark blue": { bg: "#0a192f", surface: "#112240", accent: "#38bdf8" },
  navy: { bg: "#081229", surface: "#0f2147", accent: "#60a5fa" },
  midnight: { bg: "#050b18", surface: "#0c162d", accent: "#38bdf8" },
  "dark slate": { bg: "#0f172a", surface: "#1e293b", accent: "#22d3ee" },
  black: { bg: "#030712", surface: "#111827", accent: "#38bdf8" },
  emerald: { bg: "#041c15", surface: "#082f24", accent: "#34d399" },
  purple: { bg: "#170c2b", surface: "#241342", accent: "#a78bfa" },
  white: { bg: "#f8fafc", surface: "#ffffff", accent: "#0284c7" },
  light: { bg: "#f1f5f9", surface: "#ffffff", accent: "#0284c7" },
};

/**
 * Deterministic natural-language parser converting user edit requests
 * into validated ProjectModificationOperation items.
 */
export function parseDeterministicOperations(
  instruction: string,
  context: AssistantProjectContext
): ProjectModificationOperation[] {
  const ops: ProjectModificationOperation[] = [];
  const raw = instruction.trim();
  const lower = raw.toLowerCase();

  // 1. Title Change (e.g., "Change the title to NovaPay Gateway and preserve all other content")
  const titleMatch =
    raw.match(/(?:change|update|rename|set)\s+(?:the\s+)?(?:project\s+)?title\s+(?:to|as)\s+["']?([^"'\n.;]+?)["']?(?:\s+and\s+preserve|\s*$|\.)/i) ||
    raw.match(/rename\s+(?:project|app|system)\s+to\s+["']?([^"'\n.;]+?)["']?$/i);
  if (titleMatch && titleMatch[1]?.trim()) {
    ops.push({
      op: "UPDATE_TITLE",
      target: "project.title",
      payload: { title: titleMatch[1].trim() },
    });
  }

  // 2. Background / Color / Theme / Layout Style
  const stylePayload: VisualStyleConfig = {};
  let hasStyleChange = false;

  const hexMatch = raw.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
  if (hexMatch && (lower.includes("background") || lower.includes("color") || lower.includes("accent"))) {
    if (lower.includes("accent") || lower.includes("brand") || lower.includes("button")) {
      stylePayload.accentColor = hexMatch[0];
    } else {
      stylePayload.backgroundColor = hexMatch[0];
    }
    hasStyleChange = true;
  }

  for (const [name, palette] of Object.entries(COLOR_MAP)) {
    if (lower.includes(name) && (lower.includes("background") || lower.includes("theme") || lower.includes("color") || lower.includes("dark") || lower.includes("light"))) {
      stylePayload.backgroundColor = palette.bg;
      stylePayload.surfaceColor = palette.surface;
      if (palette.accent && !stylePayload.accentColor) {
        stylePayload.accentColor = palette.accent;
      }
      if (name === "dark blue") stylePayload.themePreset = "dark_blue";
      if (name === "light" || name === "white") stylePayload.themePreset = "light";
      hasStyleChange = true;
      break;
    }
  }

  if (lower.includes("professional") || lower.includes("enterprise") || lower.includes("clean")) {
    stylePayload.themePreset = "professional";
    stylePayload.layoutDensity = "comfortable";
    if (!stylePayload.accentColor) stylePayload.accentColor = "#38bdf8";
    hasStyleChange = true;
  } else if (lower.includes("minimal") || lower.includes("minimalist")) {
    stylePayload.themePreset = "minimalist";
    stylePayload.layoutDensity = "spacious";
    hasStyleChange = true;
  } else if (lower.includes("modern") || lower.includes("sleek")) {
    stylePayload.themePreset = "modern";
    hasStyleChange = true;
  }

  if (lower.includes("compact") || lower.includes("dense")) {
    stylePayload.layoutDensity = "compact";
    hasStyleChange = true;
  } else if (lower.includes("spacious") || lower.includes("airy")) {
    stylePayload.layoutDensity = "spacious";
    hasStyleChange = true;
  }

  if (hasStyleChange) {
    ops.push({
      op: "UPDATE_VISUAL_STYLE",
      target: "visualModelSpec.visualConfig",
      payload: stylePayload,
    });
  }

  // 3. Regenerate / Update from new requirements
  const reqUpdateMatch = raw.match(
    /(?:update\s+(?:the\s+)?(?:previous\s+)?output\s+(?:using|with)\s+(?:these\s+)?new\s+requirements?\s*:?\s*|add\s+(?:a\s+)?(?:new\s+)?requirement\s*:?\s*)(.+)/i
  );
  if (reqUpdateMatch && reqUpdateMatch[1]?.trim()) {
    const newReqText = reqUpdateMatch[1].trim();
    if (lower.includes("update") && lower.includes("output")) {
      ops.push({
        op: "REGENERATE_FROM_REQUIREMENTS",
        target: "blueprint",
        payload: { additionalRequirement: newReqText },
      });
    } else {
      ops.push({
        op: "UPDATE_REQUIREMENTS",
        target: "requirements.functional",
        payload: { title: newReqText, description: newReqText, priority: "High" },
      });
    }
  }

  // 4. Tech Stack / Database / Auth / Architecture Modifications
  const dbChangeMatch = raw.match(/(?:change|switch|set|update)\s+(?:the\s+)?database\s+(?:engine\s+|type\s+)?(?:to|as)\s+([a-zA-Z0-9\s/.-]{2,40})/i);
  if (dbChangeMatch && dbChangeMatch[1]?.trim()) {
    ops.push({
      op: "UPDATE_TECH_STACK",
      target: "databaseDesign.databaseType",
      payload: {
        kind: "database_change",
        databaseName: dbChangeMatch[1].trim(),
      },
    });
  }

  const authChangeMatch = raw.match(/(?:change|switch|set|update)\s+(?:the\s+)?(?:api\s+)?auth(?:entication)?(?:\s+method)?\s+(?:to|as)\s+([a-zA-Z0-9\s/.-]{2,40})/i);
  if (authChangeMatch && authChangeMatch[1]?.trim()) {
    ops.push({
      op: "UPDATE_TECH_STACK",
      target: "apiSpecs.authType",
      payload: {
        kind: "auth_change",
        authType: authChangeMatch[1].trim(),
      },
    });
  }

  if (
    (lower.includes("add") || lower.includes("use") || lower.includes("integrate")) &&
    (lower.includes("redis") || lower.includes("kafka") || lower.includes("graphql") || lower.includes("websocket") || lower.includes("docker") || lower.includes("oauth"))
  ) {
    const techMatch = raw.match(/(?:add|use|integrate)\s+([a-zA-Z0-9.\s+-]{2,40})/i);
    const techName = techMatch ? techMatch[1].trim() : "Requested Component";
    ops.push({
      op: "UPDATE_TECH_STACK",
      target: "techStack.backend",
      payload: {
        kind: "add_component",
        name: techName,
        category: lower.includes("redis") ? "Cache & Pub/Sub" : "Backend / Infrastructure",
        purpose: `Integrated per user instruction: "${raw}"`,
      },
    });
  }

  const archUpdateMatch = raw.match(/(?:update|modify|change)\s+(?:the\s+)?architecture\s+(?:to|with|for)\s+(.+)/i);
  if (archUpdateMatch && archUpdateMatch[1]?.trim()) {
    ops.push({
      op: "UPDATE_TECH_STACK",
      target: "architecture.overview",
      payload: {
        kind: "architecture_update",
        note: archUpdateMatch[1].trim(),
      },
    });
  }

  // 5. Branch-Specific Model Operations
  const modelType = context.blueprint.modelSpecification?.type;
  if (modelType === "software" && (lower.includes("screen") || lower.includes("page") || lower.includes("tab"))) {
    const screenMatch = raw.match(/(?:add|create)\s+(?:a\s+)?(?:new\s+)?(?:screen|page|tab)\s+(?:called|named|for)?\s*["']?([a-zA-Z0-9\s-]{2,40})["']?/i);
    if (screenMatch && screenMatch[1]) {
      ops.push({
        op: "UPDATE_BRANCH_MODEL",
        target: "screens",
        payload: { action: "add_screen", name: screenMatch[1].trim() },
      });
    }
  } else if (modelType === "iot" && (lower.includes("sensor") || lower.includes("module") || lower.includes("ip67") || lower.includes("ip68"))) {
    ops.push({
      op: "UPDATE_BRANCH_MODEL",
      target: "iot",
      payload: { action: "update_iot", instruction: raw },
    });
  } else if (modelType === "business" && (lower.includes("tier") || lower.includes("plan") || lower.includes("tagline") || lower.includes("brand"))) {
    ops.push({
      op: "UPDATE_BRANCH_MODEL",
      target: "business",
      payload: { action: "update_business", instruction: raw },
    });
  } else if (modelType === "industrial" && (lower.includes("zone") || lower.includes("warehouse") || lower.includes("line"))) {
    ops.push({
      op: "UPDATE_BRANCH_MODEL",
      target: "industrial",
      payload: { action: "add_zone", instruction: raw },
    });
  }

  // 6. Summary update
  const summaryMatch = raw.match(/(?:change|update)\s+(?:the\s+)?(?:executive\s+)?summary\s+(?:to|with)\s+(.+)/i);
  if (summaryMatch && summaryMatch[1]?.trim()) {
    ops.push({
      op: "UPDATE_SUMMARY",
      target: "summary.executiveSummary",
      payload: { executiveSummary: summaryMatch[1].trim() },
    });
  }

  return ops;
}

/**
 * Optional LLM-assisted operation parser (uses Gemini when GEMINI_API_KEY is available),
 * merged with deterministic validation so results are always schema-safe.
 */
async function parseOperationsWithLLM(
  instruction: string,
  context: AssistantProjectContext
): Promise<{ operations: ProjectModificationOperation[]; llmExplanation?: string }> {
  const deterministic = parseDeterministicOperations(instruction, context);
  const geminiKey = normalizeGeminiKey(process.env.GEMINI_API_KEY);
  if (!geminiKey) {
    return { operations: deterministic };
  }

  for (const modelName of VERIFIED_GEMINI_MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are a structured project modification planner for Voice2Blueprint AI.
Active Project: "${context.title}" (ID: ${context.projectId}, Domain: ${context.domain}, Branch: ${context.branch})
Current Visual Config: ${JSON.stringify((context.blueprint.modelSpecification as any)?.visualConfig || {})}
Recent Conversation: ${context.chatHistory.slice(-4).map((m) => `${m.role}: ${m.content}`).join("\n")}

User Instruction: "${instruction}"

If the user is asking to modify the project, title, requirements, tech stack, visual style/colors/layout, or branch model, output JSON with:
{
  "operations": [
    {
      "op": "UPDATE_TITLE" | "UPDATE_SUMMARY" | "UPDATE_REQUIREMENTS" | "UPDATE_TECH_STACK" | "UPDATE_VISUAL_STYLE" | "UPDATE_BRANCH_MODEL" | "REGENERATE_FROM_REQUIREMENTS",
      "target": "optional field path",
      "payload": { ... }
    }
  ],
  "llmExplanation": "brief confirmation"
}
If the user is ONLY asking a question without requesting any project change, return { "operations": [], "llmExplanation": "" }.
Output ONLY raw JSON.`,
                },
              ],
            },
          ],
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );

    if (response.ok) {
      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        const parsed = JSON.parse(rawText);
        const validOps: ProjectModificationOperation[] = [];
        if (Array.isArray(parsed.operations)) {
          for (const candidate of parsed.operations) {
            const check = OperationSchema.safeParse(candidate);
            if (check.success) validOps.push(check.data);
          }
        }
        if (validOps.length > 0) {
          return { operations: validOps, llmExplanation: parsed.llmExplanation };
        }
      }
    }
    } catch {
      // Try next verified model or fall back to deterministic operations
    }
  }

  return { operations: deterministic };
}

function validateMutatedBlueprint(bp: CompleteBlueprint): boolean {
  return Boolean(
    bp &&
      bp.summary?.title &&
      bp.summary?.executiveSummary &&
      bp.requirements &&
      bp.techStack &&
      bp.architecture &&
      bp.databaseDesign &&
      bp.apiSpecs
  );
}

/**
 * Applies validated ProjectModificationOperations to a cloned blueprint,
 * preserving all unrelated fields, visualConfig, and project history.
 */
export async function applyProjectModification(
  context: AssistantProjectContext,
  instruction: string
): Promise<ProjectModificationOutcome> {
  const { operations, llmExplanation } = await parseOperationsWithLLM(instruction, context);

  let updatedTitle = context.title;
  let updatedDescription = context.description;
  let bp: CompleteBlueprint = JSON.parse(JSON.stringify(context.blueprint));
  const appliedOperations: ProjectModificationOperation[] = [];
  const appliedChanges: string[] = [];
  const failedOperations: string[] = [];
  let regenerationStatus: "none" | "partial" | "full" = "none";

  for (const opItem of operations) {
    const validated = OperationSchema.safeParse(opItem);
    if (!validated.success) {
      failedOperations.push(`Invalid operation schema: ${opItem.op}`);
      continue;
    }

    const { op, payload } = validated.data;

    try {
      if (op === "UPDATE_TITLE") {
        const nextTitle = String(payload.title || "").trim();
        if (!nextTitle) throw new Error("Empty title");
        updatedTitle = nextTitle;
        bp.summary = { ...bp.summary, title: nextTitle };
        appliedOperations.push(validated.data);
        appliedChanges.push(`Updated project title to "${nextTitle}" (all other content preserved)`);
      } else if (op === "UPDATE_SUMMARY") {
        const nextSummary = String(payload.executiveSummary || "").trim();
        if (!nextSummary) throw new Error("Empty summary");
        bp.summary = { ...bp.summary, executiveSummary: nextSummary };
        appliedOperations.push(validated.data);
        appliedChanges.push("Updated executive summary");
      } else if (op === "UPDATE_VISUAL_STYLE") {
        if (bp.modelSpecification && bp.modelSpecification.type !== "civil") {
          const prevVc: VisualStyleConfig = (bp.modelSpecification as any).visualConfig || {};
          const nextVc: VisualStyleConfig = {
            ...prevVc,
            ...(payload.backgroundColor ? { backgroundColor: payload.backgroundColor } : {}),
            ...(payload.surfaceColor ? { surfaceColor: payload.surfaceColor } : {}),
            ...(payload.accentColor ? { accentColor: payload.accentColor } : {}),
            ...(payload.textColor ? { textColor: payload.textColor } : {}),
            ...(payload.themePreset ? { themePreset: payload.themePreset } : {}),
            ...(payload.layoutDensity ? { layoutDensity: payload.layoutDensity } : {}),
          };
          (bp.modelSpecification as any).visualConfig = nextVc;
          if (bp.modelSpecification.type === "software" && payload.accentColor) {
            bp.modelSpecification.primaryBrandColor = payload.accentColor;
          }
          appliedOperations.push(validated.data);
          const descParts = [
            payload.backgroundColor ? `background=${payload.backgroundColor}` : "",
            payload.themePreset ? `theme=${payload.themePreset}` : "",
            payload.layoutDensity ? `density=${payload.layoutDensity}` : "",
            payload.accentColor ? `accent=${payload.accentColor}` : "",
          ].filter(Boolean);
          appliedChanges.push(`Updated visual style (${descParts.join(", ")})`);
        } else {
          failedOperations.push("Visual style config is only applicable to non-civil branches in this workspace");
        }
      } else if (op === "UPDATE_REQUIREMENTS") {
        const reqTitle = String(payload.title || payload.description || "").trim();
        if (!reqTitle) throw new Error("Missing requirement text");
        const nextIdx = (bp.requirements.functional?.length || 0) + 1;
        bp.requirements.functional = [
          ...(bp.requirements.functional || []),
          {
            id: `FR-MOD-${nextIdx}`,
            title: reqTitle.slice(0, 72),
            description: String(payload.description || reqTitle),
            priority: (payload.priority as "High" | "Medium" | "Low") || "High",
            category: String(payload.category || "Core Functionality"),
          },
        ];
        appliedOperations.push(validated.data);
        appliedChanges.push(`Added functional requirement FR-MOD-${nextIdx}: "${reqTitle.slice(0, 60)}"`);
      } else if (op === "UPDATE_TECH_STACK") {
        if (payload.kind === "database_change") {
          const dbName = String(payload.databaseName || "").trim();
          if (!dbName) throw new Error("Missing database name");
          bp.databaseDesign.databaseType = dbName as any;
          if (bp.techStack.database?.length) {
            bp.techStack.database[0] = { ...bp.techStack.database[0], name: dbName };
          }
          const dbComp = bp.architecture.components.find((c) => c.type === "Database");
          if (dbComp) {
            dbComp.name = `${dbName} Primary Store`;
            dbComp.technologies = [dbName];
          }
          bp.architecture.diagramMermaid = buildArchitectureMermaid(bp.architecture.components);
          regenerationStatus = "partial";
          appliedOperations.push(validated.data);
          appliedChanges.push(`Updated database to "${dbName}" and regenerated Architecture diagram`);
        } else if (payload.kind === "auth_change") {
          const authType = String(payload.authType || "").trim();
          if (!authType) throw new Error("Missing authentication method");
          bp.apiSpecs.authType = authType as any;
          bp.architecture.overview = `${bp.architecture.overview} API authentication updated to ${authType}.`;
          regenerationStatus = "partial";
          appliedOperations.push(validated.data);
          appliedChanges.push(`Updated API authentication method to "${authType}"`);
        } else if (payload.kind === "architecture_update") {
          const note = String(payload.note || "").trim();
          if (!note) throw new Error("Missing architecture update details");
          bp.architecture.overview = `${bp.architecture.overview} Updated architecture: ${note}.`;
          bp.techStack.architectureStyle = `${bp.techStack.architectureStyle} (${note.slice(0, 48)})`;
          bp.architecture.diagramMermaid = buildArchitectureMermaid(bp.architecture.components);
          regenerationStatus = "partial";
          appliedOperations.push(validated.data);
          appliedChanges.push(`Updated architecture specification and regenerated diagram (${note})`);
        } else {
          const name = String(payload.name || "").trim();
          if (!name) throw new Error("Missing technology name");
          bp.techStack.backend = [
            ...(bp.techStack.backend || []),
            {
              name,
              category: String(payload.category || "Infrastructure / Caching"),
              purpose: String(payload.purpose || `Added via AI Assistant: ${name}`),
              rationale: "Requested during iterative architecture refinement.",
              alternatives: [],
            },
          ];
          const newCompId = `comp-mod-${bp.architecture.components.length + 1}`;
          const isCache = name.toLowerCase().includes("redis");
          bp.architecture.components.push({
            id: newCompId,
            name,
            type: isCache ? "Cache" : "Service",
            description: String(payload.purpose || `Added via AI Assistant: ${name}`),
            technologies: [name],
            connectsTo: [],
          });
          const serviceComp = bp.architecture.components.find((c) => c.type === "Service");
          if (serviceComp && !serviceComp.connectsTo.includes(name)) {
            serviceComp.connectsTo.push(name);
          }
          bp.architecture.diagramMermaid = buildArchitectureMermaid(bp.architecture.components);
          regenerationStatus = "partial";
          appliedOperations.push(validated.data);
          appliedChanges.push(`Added "${name}" to Tech Stack & Architecture diagram`);
        }
      } else if (op === "UPDATE_BRANCH_MODEL") {
        const model = bp.modelSpecification as UniversalModelSpec | undefined;
        if (!model || model.type === "civil") {
          failedOperations.push("Branch model operation skipped (no active non-civil model)");
          continue;
        }
        if (model.type === "software" && payload.action === "add_screen") {
          const screenName = String(payload.name || "Analytics").trim();
          model.screens.push({
            id: `screen_${Date.now()}`,
            name: screenName,
            title: `${screenName} View`,
            purpose: `Added via AI Assistant: ${screenName}`,
            route: `/${screenName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
            themeColor: model.primaryBrandColor || "#06b6d4",
            components: [
              { type: "header", label: screenName },
              { type: "card", label: `${screenName} live metrics & controls` },
              { type: "button", label: `Open ${screenName}` },
            ],
          });
          appliedOperations.push(validated.data);
          appliedChanges.push(`Added "${screenName}" screen to Interactive Prototype`);
        } else if (model.type === "iot") {
          const instr = String(payload.instruction || "");
          if (instr.toLowerCase().includes("ip67") || instr.toLowerCase().includes("ip68")) {
            model.enclosure.ipRating = instr.toLowerCase().includes("ip68") ? "IP68" : "IP67";
            appliedChanges.push(`Updated IoT enclosure rating to ${model.enclosure.ipRating}`);
          } else {
            model.components.push({
              id: `comp_${Date.now()}`,
              name: "Auxiliary Sensor Module",
              type: "Sensor",
              xMm: 18,
              yMm: 14,
              zMm: 12,
              color: "#38bdf8",
              description: instr || "Added via AI Assistant",
              pinConnections: ["GPIO14", "3V3", "GND"],
            });
            appliedChanges.push("Added Auxiliary Sensor Module to IoT 3D hardware layout");
          }
          appliedOperations.push(validated.data);
        } else if (model.type === "business") {
          const instr = String(payload.instruction || "");
          const tagMatch = instr.match(/tagline\s+(?:to|as)\s+["']?([^"'\n]+)["']?/i);
          if (tagMatch?.[1]) {
            model.storefrontConcept.tagline = tagMatch[1].trim();
            appliedChanges.push(`Updated storefront tagline to "${model.storefrontConcept.tagline}"`);
          } else {
            model.storefrontConcept.productTiers.push({
              name: "Enterprise Custom Tier",
              price: "$199/mo",
              features: ["Dedicated SLA", "Custom Branding", "Priority Support"],
            });
            appliedChanges.push("Added Enterprise Custom Tier to Storefront pricing");
          }
          appliedOperations.push(validated.data);
        } else if (model.type === "industrial") {
          model.zones.push({
            id: `zone_${Date.now()}`,
            name: "QA & Automated Packaging Bay",
            type: "Inspection",
            xM: 12,
            zM: 12,
            widthM: 8,
            depthM: 8,
            color: "#38bdf8",
            equipment: ["Automated Vision Scanner", "Conveyor Diverter"],
          });
          appliedOperations.push(validated.data);
          appliedChanges.push("Added QA & Automated Packaging Bay to 3D Industrial Layout");
        }
      } else if (op === "REGENERATE_FROM_REQUIREMENTS") {
        const addReq = String(payload.additionalRequirement || "").trim();
        if (!addReq) throw new Error("Missing new requirements for regeneration");
        updatedDescription = `${context.description}\n\nUpdated Requirement: ${addReq}`;
        const prevVisualConfig = (bp.modelSpecification as any)?.visualConfig;
        const prevTitle = updatedTitle;
        const regenerated = synthesizeBlueprint(
          context.projectId,
          prevTitle,
          updatedDescription,
          context.domain,
          context.complexity
        );
        // Preserve previous visualConfig & prior modificationHistory
        if (prevVisualConfig && regenerated.modelSpecification && regenerated.modelSpecification.type !== "civil") {
          (regenerated.modelSpecification as any).visualConfig = prevVisualConfig;
        }
        regenerated.modificationHistory = bp.modificationHistory || [];
        bp = regenerated;
        regenerationStatus = "full";
        appliedOperations.push(validated.data);
        appliedChanges.push(`Regenerated blueprint outputs incorporating new requirement: "${addReq}" (preserved title & visual styling)`);
      }
    } catch (err: any) {
      failedOperations.push(`${op}: ${err.message || "Execution error"}`);
    }
  }

  const validationPassed = validateMutatedBlueprint(bp);
  if (appliedOperations.length > 0 && validationPassed) {
    const nextVersion = (bp.version || 1) + 1;
    bp.version = nextVersion;
    const historyEntry: ModificationHistoryEntry = {
      version: nextVersion,
      timestamp: new Date().toISOString(),
      instruction,
      branch: context.branch,
      operations: appliedOperations,
      appliedChanges,
      failedOperations,
      validationPassed,
      regenerationStatus,
    };
    bp.modificationHistory = [...(bp.modificationHistory || []), historyEntry];
  }

  const explanation =
    appliedChanges.length > 0
      ? llmExplanation || `Applied ${appliedChanges.length} modification(s) to ${updatedTitle}.`
      : failedOperations.length > 0
      ? `Could not apply requested changes: ${failedOperations.join("; ")}`
      : "";

  return {
    updatedTitle,
    updatedDescription,
    updatedBlueprint: bp,
    appliedOperations,
    appliedChanges,
    failedOperations,
    validationPassed,
    regenerationStatus,
    explanation,
  };
}
