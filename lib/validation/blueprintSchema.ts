import { z } from "zod";

export const CreateProjectSchema = z.object({
  title: z.string().min(2, "Project title must have at least 2 characters").max(120),
  description: z.string().min(15, "Please describe your idea with at least 15 characters so AI can architect it effectively"),
  domain: z.enum([
    "Civil Engineering & Architecture",
    "Construction & Architecture",
    "Artificial Intelligence & ML",
    "Web & Cloud Applications",
    "Mobile & Cross-Platform",
    "IoT & Embedded Hardware",
    "Healthcare & Biotech",
    "Smart Agriculture",
    "FinTech & Blockchain",
    "EdTech & Learning",
    "Enterprise & SaaS",
    "Other",
  ]).default("Web & Cloud Applications"),
  complexity: z.enum(["MVP / Prototype", "Production / Balanced", "Enterprise / High-Scale"]).default("Production / Balanced"),
  timelineWeeks: z.number().min(1).max(104).optional().default(12),
  targetAudience: z.string().optional(),
  techPreferences: z.string().optional(),
  mode: z.enum(["demo", "ai"]).default("ai"),
});

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;

export const UpdateBlueprintSectionSchema = z.object({
  sectionKey: z.enum([
    "summary",
    "requirements",
    "techStack",
    "architecture",
    "databaseDesign",
    "apiSpecs",
    "workflows",
    "aiMlPipeline",
    "feasibility",
    "costEstimation",
    "roadmap",
    "codeScaffold",
  ]),
  content: z.any(),
});

export const ProjectChatSchema = z.object({
  message: z.string().min(1, "Message cannot be empty"),
});
