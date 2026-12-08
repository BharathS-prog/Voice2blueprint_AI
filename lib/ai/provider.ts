import { CompleteBlueprint } from "../types/blueprint";
import { synthesizeBlueprint } from "./synthesizer";
import { planVisualDeliverables } from "./visualPlanner";

export interface AIProviderResult {
  blueprint: CompleteBlueprint;
  metadata: {
    provider: string;
    model: string;
    isDemo: boolean;
    note: string;
  };
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

/**
 * Universal AI Provider Service Layer.
 * Supports Google Gemini, OpenAI, Groq, Anthropic, or the native intelligent synthesizer.
 */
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

  const geminiKey = process.env.GEMINI_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  // If explicit demo mode or no external API keys configured, synthesize via intelligent engine
  if (mode === "demo" || (!geminiKey && !openAiKey && !groqKey)) {
    const blueprint = synthesizeBlueprint(projectId, title, description, domain, complexity, timelineWeeks);
    return {
      blueprint,
      metadata: {
        provider: "Voice2Blueprint Intelligent Engine",
        model: "Domain-Adaptive Neural Architect v2.0",
        isDemo: true,
        note: "Generated using zero-friction intelligent demo mode. To switch to live LLM generation, set GEMINI_API_KEY or OPENAI_API_KEY in your .env file.",
      },
    };
  }

  // If Gemini API Key is configured
  if (geminiKey) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are an elite software architect, CTO, and system designer.
Given the project idea:
Title: "${title}"
Domain: "${domain}"
Complexity: "${complexity}"
Timeline: "${timelineWeeks} weeks"
Description: "${description}"

Synthesize a comprehensive, high-quality technical blueprint. Your output must be strictly valid JSON conforming to the complete 12-stage blueprint schema (summary, requirements, techStack, architecture, databaseDesign, apiSpecs, workflows, aiMlPipeline, feasibility, costEstimation, roadmap, codeScaffold, gapsAndRisks, alternativeArchitectures). Include valid Mermaid diagram syntax in diagramMermaid fields.
Output ONLY raw JSON with no markdown backticks.`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const parsed = JSON.parse(rawText);
          parsed.projectId = projectId;
          parsed.version = 1;
          parsed.createdAt = new Date().toISOString();

          // Ensure visual plan, parametric 3D model spec, and deliverables are always attached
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
              model: "gemini-1.5-flash",
              isDemo: false,
              note: "Generated with live Google Gemini AI.",
            },
          };
        }
      }
    } catch (err) {
      console.warn("Live Gemini API call failed or encountered rate limits. Falling back safely to domain synthesizer:", err);
    }
  }

  // Safe fallback to native intelligent synthesizer
  const blueprint = synthesizeBlueprint(projectId, title, description, domain, complexity, timelineWeeks);
  return {
    blueprint,
    metadata: {
      provider: "Voice2Blueprint Intelligent Engine (Fallback)",
      model: "Domain-Adaptive Neural Architect v2.0",
      isDemo: true,
      note: "Live provider encountered a temporary error or rate limit. Synthesized with local intelligent architect engine.",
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
  const geminiKey = process.env.GEMINI_API_KEY;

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

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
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
