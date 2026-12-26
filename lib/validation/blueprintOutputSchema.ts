import { z } from "zod";

export function validateMermaidSyntax(
  diagram: string,
  expectedType?: "graph" | "flowchart" | "erDiagram"
): { valid: boolean; reason?: string } {
  if (!diagram || typeof diagram !== "string") {
    return { valid: false, reason: "Diagram string is empty" };
  }
  const trimmed = diagram.trim();
  const firstLine = trimmed.split(/\r?\n/)[0]?.trim() || "";

  if (expectedType === "erDiagram") {
    if (!firstLine.startsWith("erDiagram")) {
      return { valid: false, reason: `Expected erDiagram header, got "${firstLine}"` };
    }
  } else if (expectedType === "flowchart") {
    if (!/^(flowchart|graph)\s+(TD|TB|LR|RL|BT)/.test(firstLine)) {
      return { valid: false, reason: `Expected flowchart/graph direction header, got "${firstLine}"` };
    }
  } else if (expectedType === "graph") {
    if (!/^(graph|flowchart)\s+(TD|TB|LR|RL|BT)/.test(firstLine)) {
      return { valid: false, reason: `Expected graph/flowchart header, got "${firstLine}"` };
    }
  } else if (!/^(erDiagram|flowchart|graph)\b/.test(firstLine)) {
    return { valid: false, reason: `Unsupported Mermaid header "${firstLine}"` };
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 3) {
    return { valid: false, reason: "Mermaid diagram has fewer than 3 lines" };
  }

  // Check balanced quotes
  const quoteCount = (trimmed.match(/"/g) || []).length;
  if (quoteCount % 2 !== 0) {
    return { valid: false, reason: "Unbalanced double quotes in Mermaid diagram" };
  }

  return { valid: true };
}

const jsonOrStringOptional = z.preprocess(
  (v) => (typeof v === "object" && v !== null ? JSON.stringify(v, null, 2) : v),
  z.string().optional()
);

const jsonOrStringRequired = z.preprocess(
  (v) => (typeof v === "object" && v !== null ? JSON.stringify(v, null, 2) : v),
  z.string().min(1)
);

const mermaidString = (expected?: "graph" | "flowchart" | "erDiagram") =>
  z.preprocess(
    (v) => (typeof v === "string" && !v.includes("\n") && v.includes(";") ? v.replace(/;\s*/g, "\n") : v),
    z.string().min(20).superRefine((val, ctx) => {
      const res = validateMermaidSyntax(val, expected);
      if (!res.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: res.reason || "Invalid Mermaid syntax",
        });
      }
    })
  );

export const CompleteBlueprintOutputSchema = z.object({
  summary: z.object({
    title: z.string().min(2),
    tagline: z.string().min(2),
    executiveSummary: z.string().min(20),
    problemStatement: z.string().min(10),
    proposedSolution: z.string().min(10),
    targetUsers: z.array(z.string()).min(1),
    coreObjectives: z.array(z.string()).min(1),
    scope: z.object({
      inScope: z.array(z.string()).min(1),
      outOfScope: z.array(z.string()),
    }),
    assumptions: z.array(z.string()).min(1),
    limitations: z.array(z.string()),
  }),
  requirements: z.object({
    functional: z
      .array(
        z.object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          priority: z.enum(["High", "Medium", "Low"]),
          category: z.string(),
        })
      )
      .min(1),
    nonFunctional: z
      .array(
        z.object({
          id: z.string(),
          category: z.string(),
          description: z.string(),
          metric: z.string(),
        })
      )
      .min(1),
    userRoles: z
      .array(
        z.object({
          role: z.string(),
          description: z.string(),
          permissions: z.array(z.string()),
        })
      )
      .min(1),
    userStories: z
      .array(
        z.object({
          id: z.string(),
          asA: z.string(),
          iWantTo: z.string(),
          soThat: z.string(),
          acceptanceCriteria: z.array(z.string()),
        })
      )
      .min(1),
  }),
  techStack: z.object({
    architectureStyle: z.string().min(2),
    frontend: z.array(z.any()).min(1),
    backend: z.array(z.any()).min(1),
    database: z.array(z.any()).min(1),
    devops: z.array(z.any()).min(1),
    aiMl: z.array(z.any()).optional(),
  }),
  architecture: z.object({
    overview: z.string().min(20),
    diagramMermaid: mermaidString("graph"),
    components: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          type: z.string(),
          description: z.string(),
          technologies: z.array(z.string()).min(1),
          connectsTo: z.array(z.string()),
        })
      )
      .min(3),
    communicationProtocols: z.array(z.string()).min(1),
    deploymentStrategy: z.string().min(10),
    securityMeasures: z.array(z.string()).min(1),
  }),
  databaseDesign: z.object({
    databaseType: z.string(),
    diagramMermaid: mermaidString("erDiagram"),
    sqlSchema: z.string().min(30),
    entities: z
      .array(
        z.object({
          name: z.string(),
          description: z.string(),
          fields: z.array(z.any()).min(1),
          relations: z.array(z.string()),
        })
      )
      .min(2),
    indexRecommendations: z.array(z.string()),
  }),
  apiSpecs: z.object({
    baseUrl: z.string().min(5),
    authType: z.string(),
    endpoints: z
      .array(
        z.object({
          method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
          path: z.string().startsWith("/"),
          summary: z.string(),
          authRequired: z.boolean(),
          requestBodySchema: jsonOrStringOptional,
          responseBodySchema: jsonOrStringRequired,
          errorCodes: z.array(z.object({ code: z.number(), description: z.string() })),
        })
      )
      .min(2),
  }),
  workflows: z.object({
    diagramMermaid: mermaidString("flowchart"),
    workflows: z
      .array(
        z.object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          steps: z.array(z.string()).min(2),
        })
      )
      .min(1),
    errorRecoveryPaths: z.array(z.string()).min(1),
  }),
  feasibility: z.object({
    overallScore: z.number().min(0).max(100),
    technicalFeasibility: z.object({ score: z.number(), rationale: z.string() }),
    financialFeasibility: z.object({ score: z.number(), rationale: z.string() }),
    operationalFeasibility: z.object({ score: z.number(), rationale: z.string() }),
    majorRisks: z
      .array(
        z.object({
          risk: z.string(),
          severity: z.enum(["High", "Medium", "Low"]),
          mitigation: z.string(),
        })
      )
      .min(1),
  }),
  costEstimation: z.object({
    estimatedDevWeeks: z.number().positive(),
    teamRequirements: z.array(z.any()).min(1),
    infrastructureCostMonthly: z.array(z.any()).min(1),
    totalEstimatedMonthlyCloud: z.preprocess(
      (v) => (typeof v === "number" ? `$${v} / month` : v),
      z.string().min(2)
    ),
  }),
  roadmap: z.object({
    totalWeeks: z.number().positive(),
    phases: z
      .array(
        z.object({
          phase: z.number(),
          name: z.string(),
          durationWeeks: z.number(),
          milestones: z.array(z.string()).min(1),
          tasks: z.array(z.string()).min(1),
          deliverables: z.array(z.string()).min(1),
        })
      )
      .min(2),
  }),
  codeScaffold: z.object({
    fileTree: z.preprocess(
      (v) => (Array.isArray(v) ? v.join("\n") : v),
      z.string().min(10)
    ),
    starterFiles: z
      .array(
        z.object({
          path: z.string(),
          purpose: z.string(),
          content: z.string().min(10),
        })
      )
      .min(2),
    setupCommands: z.array(z.string()).min(1),
  }),
});
