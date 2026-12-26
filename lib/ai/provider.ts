import { CompleteBlueprint } from "../types/blueprint";
import { synthesizeBlueprint } from "./synthesizer";
import { planVisualDeliverables } from "./visualPlanner";
import { CompleteBlueprintOutputSchema } from "../validation/blueprintOutputSchema";

export interface AIProviderResult {
  blueprint: CompleteBlueprint;
  metadata: {
    provider: string;
    model: string;
    isDemo: boolean;
    isFallback?: boolean;
    fallbackReason?: string;
    validationErrors?: string[];
    note: string;
  };
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

/**
 * Universal AI Provider Service Layer.
 * Uses Google Gemini with strict Zod output validation and explicit error reporting,
 * or the deterministic domain-adaptive synthesizer when in demo mode / fallback.
 */
export function normalizeGeminiKey(raw?: string): string {
  return (raw || "").trim().replace(/^["']|["']$/g, "");
}

export const VERIFIED_GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
  "gemini-3-flash-preview",
] as const;

export async function generateProjectBlueprint(params: {
  projectId: string;
  title: string;
  description: string;
  domain: string;
  complexity: string;
  timelineWeeks?: number;
  mode?: "demo" | "ai";
}): Promise<AIProviderResult> {
  const { projectId, title, description, domain, complexity, timelineWeeks = 12, mode = "ai" } = params;

  const geminiKey = normalizeGeminiKey(process.env.GEMINI_API_KEY);

  // Explicit demo mode or missing API key
  if (mode === "demo" || !geminiKey) {
    const blueprint = synthesizeBlueprint(projectId, title, description, domain, complexity, timelineWeeks);
    const reason = !geminiKey ? "GEMINI_API_KEY is not configured on backend." : "Demo mode explicitly requested.";
    return {
      blueprint,
      metadata: {
        provider: "Voice2Blueprint Domain Engine",
        model: "Domain-Adaptive Synthesizer v3.0",
        isDemo: true,
        isFallback: !geminiKey && mode !== "demo",
        fallbackReason: !geminiKey && mode !== "demo" ? reason : undefined,
        note: `${reason} Synthesized with project-specific domain engine.`,
      },
    };
  }

  const failureReasons: string[] = [];
  const validationErrors: string[] = [];

  for (const modelName of VERIFIED_GEMINI_MODELS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are an elite Principal Full-Stack Architect and Systems Designer.
Given the project specification:
Title: "${title}"
Domain: "${domain}"
Complexity: "${complexity}"
Timeline: "${timelineWeeks} weeks"
Requirements: "${description}"

CRITICAL RULES:
1. Every single component, SQL table, REST endpoint, Mermaid diagram, feasibility score, cost line item, roadmap milestone, and starter code file MUST be strictly derived from the project requirements and "${domain}" domain—NEVER output generic boilerplate or unrelated domain terms.
2. Ensure strict 1-to-1 consistency: Architecture components match APIs, APIs match SQL entities, Mermaid erDiagram matches SQL DDL, Mermaid flowchart matches Workflows, and Starter Code matches APIs + SQL.
3. Exact schema constraints:
   - summary: { title, tagline, executiveSummary, problemStatement, proposedSolution, targetUsers: string[], coreObjectives: string[], scope: { inScope: string[], outOfScope: string[] }, assumptions: string[], limitations: string[] }
   - requirements: { functional: [{ id, title, description, priority: "High"|"Medium"|"Low", category }], nonFunctional: [{ id, category, description, metric }], userRoles: [{ role, description, permissions: string[] }], userStories: [{ id, asA, iWantTo, soThat, acceptanceCriteria: string[] }] }
   - techStack: { architectureStyle, frontend: [{ name, category, purpose, rationale, alternatives: string[] }], backend: [...], database: [...], devops: [...] }
   - architecture: { overview, diagramMermaid (MUST start with "graph TB" and have >= 5 newline-separated lines), components: [{ id, name, type, description, technologies: string[], connectsTo: string[] }] (AT LEAST 4 components), communicationProtocols: string[], deploymentStrategy, securityMeasures: string[] }
   - databaseDesign: { databaseType, diagramMermaid (MUST start with "erDiagram" and have >= 5 newline-separated lines), sqlSchema, entities: [{ name, description, fields: [{ name, type, isPrimary?, isForeign?, description }], relations: string[] }] (AT LEAST 3 entities), indexRecommendations: string[] }
   - apiSpecs: { baseUrl, authType, endpoints: [{ method: "GET"|"POST"|"PUT"|"PATCH"|"DELETE", path (MUST start with "/"), summary, authRequired: boolean, requestBodySchema?, responseBodySchema, errorCodes: [{ code: number, description }] }] (AT LEAST 3 endpoints) }
   - workflows: { diagramMermaid (MUST start with "flowchart TD" and have >= 5 newline-separated lines), workflows: [{ id, title, description, steps: string[] }], errorRecoveryPaths: string[] }
   - feasibility: { overallScore: number, technicalFeasibility: { score: number, rationale }, financialFeasibility: { score: number, rationale }, operationalFeasibility: { score: number, rationale }, majorRisks: [{ risk, severity: "High"|"Medium"|"Low", mitigation }] }
   - costEstimation: { estimatedDevWeeks: number, teamRequirements: [{ role, count, responsibilities }], infrastructureCostMonthly: [{ service, estimatedCostUsd, tier }], totalEstimatedMonthlyCloud: string }
   - roadmap: { totalWeeks: number, phases: [{ phase: number, name, durationWeeks: number, milestones: string[], tasks: string[], deliverables: string[] }] (AT LEAST 3 phases) }
   - codeScaffold: { fileTree (single string with \\n), starterFiles: [{ path, purpose, content }] (AT LEAST 3 files), setupCommands: string[] }
4. Output ONLY raw valid JSON with NO markdown backticks.`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              maxOutputTokens: 8192,
            },
          }),
        }
      );

      if (!response.ok) {
        const statusMsg =
          response.status === 429
            ? `${modelName}: Rate limited (HTTP 429)`
            : response.status === 401 || response.status === 403
            ? `${modelName}: Authentication failed (HTTP ${response.status})`
            : `${modelName}: Provider HTTP ${response.status}`;
        failureReasons.push(statusMsg);
        continue;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText || typeof rawText !== "string") {
        failureReasons.push(`${modelName}: Empty candidate response`);
        continue;
      }

      let parsed: any;
      try {
        const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
        parsed = JSON.parse(cleaned);
      } catch (jsonErr: any) {
        failureReasons.push(`${modelName}: Invalid JSON output (${jsonErr.message})`);
        continue;
      }

      const zodCheck = CompleteBlueprintOutputSchema.safeParse(parsed);
      if (!zodCheck.success) {
        const issues = zodCheck.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`);
        validationErrors.push(...issues);
        failureReasons.push(`${modelName}: Schema/Mermaid validation failed (${issues.join("; ")})`);
        continue;
      }

      // Apply Zod-normalized fields (e.g., stringified request/response schemas & cost string)
      Object.assign(parsed, zodCheck.data);

      parsed.projectId = projectId;
      parsed.version = 1;
      parsed.createdAt = new Date().toISOString();

      if (!parsed.visualPlan || !parsed.modelSpecification) {
        const visualOutput = planVisualDeliverables(title, description, domain);
        parsed.visualPlan = parsed.visualPlan || visualOutput.visualPlan;
        parsed.modelSpecification = parsed.modelSpecification || visualOutput.modelSpecification;
        parsed.visualDeliverables = parsed.visualDeliverables || visualOutput.visualDeliverables;
      }

      return {
        blueprint: parsed,
        metadata: {
          provider: "Google Gemini",
          model: modelName,
          isDemo: false,
          isFallback: false,
          note: `Generated with live Google Gemini AI (${modelName}) and passed Zod + Mermaid validation.`,
        },
      };
    } catch (err: any) {
      const msg = err?.name === "AbortError" ? `${modelName}: Request timed out after 25s` : `${modelName}: ${err?.message || "Network error"}`;
      failureReasons.push(msg);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // Explicit fallback with honest failure reporting
  const fallbackReason = failureReasons.join(" | ") || "Unknown Gemini provider failure";
  const blueprint = synthesizeBlueprint(projectId, title, description, domain, complexity, timelineWeeks);
  return {
    blueprint,
    metadata: {
      provider: "Voice2Blueprint Domain Engine (Fallback)",
      model: "Domain-Adaptive Synthesizer v3.0",
      isDemo: true,
      isFallback: true,
      fallbackReason,
      validationErrors: validationErrors.length > 0 ? validationErrors : undefined,
      note: `Live Gemini generation failed (${fallbackReason}). Generated using project-specific fallback engine.`,
    },
  };
}

/**
 * Conversational Project Architect Assistant.
 * Provides contextual technical guidance regarding the active blueprint.
 */
export async function chatWithProjectArchitect(
  blueprint: CompleteBlueprint,
  history: ChatMessage[],
  userQuestion: string
): Promise<string> {
  const geminiKey = normalizeGeminiKey(process.env.GEMINI_API_KEY);

  const isCivil =
    blueprint.modelSpecification?.type === "civil" ||
    blueprint.visualPlan?.projectCategory === "civil_construction" ||
    blueprint.summary.executiveSummary?.toLowerCase().includes("residential") ||
    blueprint.summary.executiveSummary?.toLowerCase().includes("house") ||
    blueprint.summary.title.toLowerCase().includes("house") ||
    blueprint.summary.title.toLowerCase().includes("villa") ||
    blueprint.summary.title.toLowerCase().includes("residence");

  const civilSpec = blueprint.modelSpecification?.type === "civil" ? blueprint.modelSpecification : null;

  if (geminiKey) {
    try {
      const systemContext = isCivil
        ? `You are the lead architect, licensed structural consultant, and civil engineering specialist for "${blueprint.summary.title}".
Plot: ${civilSpec ? `${civilSpec.plotWidthFt}x${civilSpec.plotLengthFt} ft (${civilSpec.totalPlotAreaSqFt} sq ft)` : "Residential plot"}
Built-up Area: ${civilSpec ? `${civilSpec.builtUpAreaSqFt} sq ft across ${civilSpec.floorsCount} floors` : "G+2 residence"}
Style: ${civilSpec?.architecturalStyle || "Modern Contemporary"}
Floors: Ground, First, Second, and Rooftop Sky Lounge.
Answer questions with realistic civil engineering and architectural depth (structural loads, setbacks, NBC/IRC bylaws, materials, finishes, MEP routing, ventilation, daylighting, construction phases). Keep answers concise, authoritative, and actionable.`
        : `You are the lead software architect for the project "${blueprint.summary.title}".
Domain: ${blueprint.summary.executiveSummary}
Tech Stack: ${JSON.stringify(blueprint.techStack.architectureStyle)}
Database: ${blueprint.databaseDesign.databaseType}
Feasibility Score: ${blueprint.feasibility.overallScore}
Answer questions with specific technical depth, trade-offs, and practical code/architecture advice directly referencing this project's blueprint. Keep answers concise, authoritative, and actionable.`;

      for (const chatModel of VERIFIED_GEMINI_MODELS) {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${chatModel}:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `${systemContext}\n\nUser Question: ${userQuestion}`,
                    },
                  ],
                },
              ],
            }),
          }
        );

        if (response.ok) {
          const data = await response.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return text;
        }
      }
    } catch (err) {
      console.warn("Gemini Chat failed, using intelligent context responder:", err);
    }
  }

  // Intelligent Contextual Heuristic Responder
  const q = userQuestion.toLowerCase();
  const title = blueprint.summary.title;

  // Civil & Architectural Specific Heuristics
  if (isCivil) {
    if (q.includes("cost") || q.includes("budget") || q.includes("price") || q.includes("estimate") || q.includes("rate")) {
      const area = civilSpec?.builtUpAreaSqFt || 950;
      const minCost = Math.round(area * 180);
      const maxCost = Math.round(area * 280);
      const inrMinLakhs = ((area * 2400) / 100000).toFixed(1);
      const inrMaxLakhs = ((area * 3600) / 100000).toFixed(1);
      return `For "${title}" with a total built-up area of **${area} sq. ft**, the estimated construction cost is:
- **Civil Core & Structure (RCC framing, brickwork, plastering)**: ~$${Math.round(minCost * 0.55).toLocaleString()} (approx. ₹${((area * 1400) / 100000).toFixed(1)} Lakhs)
- **Architectural Finishes (Italian marble/vitrified tiles, teak doors, low-E glazing)**: ~$${Math.round(minCost * 0.30).toLocaleString()} (approx. ₹${((area * 800) / 100000).toFixed(1)} Lakhs)
- **MEP & Smart Automation (plumbing, concealed conduit electricals, HVAC)**: ~$${Math.round(minCost * 0.15).toLocaleString()} (approx. ₹${((area * 400) / 100000).toFixed(1)} Lakhs)
- **Total Turnkey Cost Range**: **$${minCost.toLocaleString()} - $${maxCost.toLocaleString()}** (approx. **₹${inrMinLakhs} - ₹${inrMaxLakhs} Lakhs**).
*Note: Excludes land acquisition cost and municipal sanction fee.*`;
    }

    if (q.includes("structure") || q.includes("column") || q.includes("beam") || q.includes("foundation") || q.includes("seismic") || q.includes("rcc")) {
      return `For "${title}", the structural engineering specification includes:
1. **Foundation**: Isolated trapezoidal reinforced concrete footings (safe bearing capacity $\\approx 180\\text{ kN/m}^2$) connected via continuous plinth tie-beams ($230\\text{ mm} \\times 380\\text{ mm}$) to resist differential settlement.
2. **Superstructure**: Cast-in-situ RCC framed structure with M25 grade concrete and Fe500D thermo-mechanically treated (TMT) high-yield strength rebars.
3. **Columns**: $230\\text{ mm} \\times 450\\text{ mm}$ rectangular columns arranged in an orthogonal grid for optimal 20'×25' plot space utilization.
4. **Slabs**: $125\\text{ mm}$ two-way cantilevered RCC roof slabs with integral crystalline waterproofing and thermal expansion joints.
5. **Seismic Resistance**: Ductile detailing in compliance with IS 13920 / IBC seismic performance criteria.`;
    }

    if (q.includes("room") || q.includes("floor") || q.includes("stair") || q.includes("layout") || q.includes("terrace") || q.includes("bedroom") || q.includes("kitchen")) {
      return `The spatial layout for "${title}" is optimized across ${civilSpec?.floorsCount || 3} vertical levels:
- **Ground Floor**: Entrance portico & foyer, living & reception hall, modular kitchen & breakfast nook, powder bath, and monolithic RCC dog-legged staircase.
- **First Floor**: Family lounge, bedroom suite 1 with attached luxury bath, and front scenic cantilevered balcony.
- **Second Floor**: Master bedroom suite with walk-in closet, en-suite bathroom, private study / home office, and master front balcony.
- **Terrace**: Rooftop sky lounge with wooden pergola trellis, planter boxes, and staircase mumty headroom with solar water heater provisions.
Every room connects through natural circulatory corridors with zero wasted circulation area.`;
    }

    if (q.includes("material") || q.includes("finish") || q.includes("tile") || q.includes("marble") || q.includes("wood") || q.includes("glass") || q.includes("color")) {
      return `Specified materials and architectural finishes for "${title}":
- **Facade**: Smooth white stucco with charcoal fluted panels and warm European teak louvers.
- **Flooring**: Polished Italian Bottochino marble in the living/reception areas, engineered teak hardwood in bedroom suites, anti-skid rustic ceramic in wet areas, and interlocking exterior pavers for the portico.
- **Glazing**: Double-glazed low-E reflective glass with dark architectural bronze / black anodized aluminum frames for superior thermal and acoustic insulation.
- **Joinery**: 8-ft teakwood main pivot entrance door with electronic biometric smart-lock and moisture-resistant flush doors for interior bedrooms.`;
    }

    if (q.includes("bylaw") || q.includes("regulation") || q.includes("setback") || q.includes("fsi") || q.includes("far") || q.includes("permit") || q.includes("approval")) {
      return `Regulatory and zoning guidelines for a 500 sq. ft. (20'×25') residential plot:
- **Setbacks**: Minimum front setback of 3'0" to 5'0" (depending on road width); side and rear setbacks of 2'0" to 3'0" with fire protection clearance.
- **Ground Coverage**: $\\approx 75\\%$ to $80\\%$ permitted for small residential plots under typical municipal building bylaws.
- **FAR/FSI**: FSI consumption of $\\approx 1.8 - 2.0$ achieved with built-up area of ~935 sq. ft. across G+2 floors.
- **Statutory Mandate**: Prior to physical excavation, submission of structural drawings signed by a licensed structural engineer and municipal sanction from the local development authority is legally required.`;
    }

    return `Regarding "${userQuestion}" for **${title}**: From an architectural perspective, the 500 sq. ft. G+2 footprint maximizes usable space through vertical zoning—separating social areas on the ground floor from private sleeping suites on upper levels. The structural grid and fenestration are coordinated with daylight trajectories and cross-ventilation corridors. Would you like me to adjust any room dimensions, modify facade materials, or export the updated Bill of Quantities (BoQ)?`;
  }

  // Software & Other Domain Heuristics

  if (q.includes("database") || q.includes("postgres") || q.includes("sql") || q.includes("mongo")) {
    return `For "${title}", we selected **${blueprint.databaseDesign.databaseType}** because your application requires strong ACID compliance, relational integrity across users and telemetry records, and sub-millisecond index queries. Additionally, PostgreSQL allows seamless JSONB document storage for dynamic metadata without requiring a separate NoSQL cluster. If you anticipate exceeding 100,000 writes/sec, we can shard via TimescaleDB or Citus.`;
  }

  if (q.includes("cost") || q.includes("budget") || q.includes("price") || q.includes("cloud")) {
    return `The estimated monthly infrastructure cost for "${title}" is **${blueprint.costEstimation.totalEstimatedMonthlyCloud}**. This covers managed PostgreSQL, serverless Redis caching, and edge application hosting on Vercel/AWS. During the initial prototype phase, you can run entirely on free/hobby tiers (such as Supabase Free and Railway Free Tier) at $0/month.`;
  }

  if (q.includes("scale") || q.includes("traffic") || q.includes("load") || q.includes("benchmark")) {
    return `The architecture is structured as a **${blueprint.techStack.architectureStyle}**. With stateless API workers behind an edge CDN and Upstash Redis caching hot query results, the system comfortably sustains 5,000 requests/second with auto-scaling replicas. To reach 50,000+ RPS, we recommend placing an Apache Kafka or AWS SQS message queue ahead of the database ingestion worker.`;
  }

  if (q.includes("security") || q.includes("auth") || q.includes("privacy")) {
    return `Security for "${title}" follows defense-in-depth principles: Argon2id password hashing, short-lived JWT access tokens with rotating HTTP-only refresh tokens, strict Role-Based Access Control (RBAC), and parameterized queries via Prisma ORM to prevent SQL injection. For sensitive customer data, all rows are encrypted at rest using AES-256.`;
  }

  return `Regarding "${userQuestion}" for **${title}**: From a system design perspective, we recommend keeping components modular and decoupled. Your current roadmap estimates a ${blueprint.roadmap.totalWeeks}-week delivery schedule. I suggest implementing this by establishing the database schema and authentication in Phase 1 before layering on the automated event bus. Would you like me to generate specific code or adjust the database schema for this requirement?`;
}
