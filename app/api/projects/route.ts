import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { CreateProjectSchema } from "@/lib/validation/blueprintSchema";
import { generateProjectBlueprint } from "@/lib/ai/provider";

export const dynamic = "force-dynamic";

// Default seed projects if database is fresh
const SAMPLE_PROJECTS = [
  {
    title: "AgriSense: Autonomous Solar Irrigation Network",
    description: "An AI-powered smart agriculture IoT mesh network that continuously samples soil volumetric water content, predicts evapotranspiration with weather forecasts, and triggers drip solenoid valves autonomously.",
    domain: "Smart Agriculture",
    complexity: "Production / Balanced",
  },
  {
    title: "NeuroPulse: Real-Time Cardiac Arrhythmia Detection",
    description: "A clinical edge AI system ingesting 12-lead ECG telemetry, executing lightweight temporal convolutional models on microcontrollers, and alerting cardiologists of ventricular tachycardia events with sub-second latency.",
    domain: "Healthcare & Biotech",
    complexity: "Enterprise / High-Scale",
  },
  {
    title: "CloudFlow: Event-Driven FinTech Payment Settlement",
    description: "A distributed payment gateway coordinating multi-currency ledger settlements, fraud anomaly detection using graph neural embeddings, and sub-100ms idempotent webhook dispatching.",
    domain: "FinTech & Blockchain",
    complexity: "Production / Balanced",
  },
];

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const domain = searchParams.get("domain") || "";

    let projects = await prisma.project.findMany({
      where: {
        AND: [
          search
            ? {
                OR: [
                  { title: { contains: search } },
                  { description: { contains: search } },
                ],
              }
            : {},
          domain && domain !== "All"
            ? { domain: { equals: domain } }
            : {},
        ],
      },
      include: {
        blueprints: {
          orderBy: { version: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Auto-seed if brand new database
    if (projects.length === 0 && !search && (!domain || domain === "All")) {
      for (const sample of SAMPLE_PROJECTS) {
        const dummyId = "seed-" + Math.random().toString(36).substring(2, 9);
        const aiResult = await generateProjectBlueprint({
          projectId: dummyId,
          title: sample.title,
          description: sample.description,
          domain: sample.domain,
          complexity: sample.complexity,
          mode: "ai",
        });
        const blueprint = aiResult.blueprint;

        await prisma.project.create({
          data: {
            title: sample.title,
            description: sample.description,
            domain: sample.domain,
            complexity: sample.complexity,
            status: "completed",
            tags: JSON.stringify([sample.domain, "Sample Showcase"]),
            blueprints: {
              create: {
                version: 1,
                summary: JSON.stringify(blueprint.summary),
                requirements: JSON.stringify(blueprint.requirements),
                techStack: JSON.stringify(blueprint.techStack),
                architecture: JSON.stringify(blueprint.architecture),
                databaseDesign: JSON.stringify(blueprint.databaseDesign),
                apiSpecs: JSON.stringify(blueprint.apiSpecs),
                workflows: JSON.stringify(blueprint.workflows),
                aiMlPipeline: blueprint.aiMlPipeline ? JSON.stringify(blueprint.aiMlPipeline) : null,
                feasibility: JSON.stringify(blueprint.feasibility),
                costEstimation: JSON.stringify(blueprint.costEstimation),
                roadmap: JSON.stringify(blueprint.roadmap),
                codeScaffold: JSON.stringify(blueprint.codeScaffold),
                gapsAndRisks: JSON.stringify(blueprint.gapsAndRisks),
                alternativeArchitectures: JSON.stringify(blueprint.alternativeArchitectures),
                visualPlan: blueprint.visualPlan ? JSON.stringify(blueprint.visualPlan) : null,
                visualModelSpec: blueprint.modelSpecification ? JSON.stringify(blueprint.modelSpecification) : null,
                visualDeliverables: blueprint.visualDeliverables ? JSON.stringify(blueprint.visualDeliverables) : null,
                notes: aiResult.metadata.note,
              },
            },
          },
        });
      }

      projects = await prisma.project.findMany({
        include: {
          blueprints: {
            orderBy: { version: "desc" },
            take: 1,
          },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    return NextResponse.json({ success: true, projects });
  } catch (error: any) {
    console.error("GET /api/projects error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to retrieve projects" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = CreateProjectSchema.parse(body);

    // Create preliminary project row in DB
    const project = await prisma.project.create({
      data: {
        title: validated.title,
        description: validated.description,
        domain: validated.domain,
        complexity: validated.complexity,
        status: "generating",
        tags: JSON.stringify([validated.domain, validated.complexity]),
      },
    });

    // Run AI / Architect Synthesis Pipeline
    const aiResult = await generateProjectBlueprint({
      projectId: project.id,
      title: validated.title,
      description: validated.description,
      domain: validated.domain,
      complexity: validated.complexity,
      timelineWeeks: validated.timelineWeeks,
      mode: validated.mode,
    });

    const bp = aiResult.blueprint;

    // Persist complete Blueprint version
    await prisma.blueprintVersion.create({
      data: {
        projectId: project.id,
        version: 1,
        summary: JSON.stringify(bp.summary),
        requirements: JSON.stringify(bp.requirements),
        techStack: JSON.stringify(bp.techStack),
        architecture: JSON.stringify(bp.architecture),
        databaseDesign: JSON.stringify(bp.databaseDesign),
        apiSpecs: JSON.stringify(bp.apiSpecs),
        workflows: JSON.stringify(bp.workflows),
        aiMlPipeline: bp.aiMlPipeline ? JSON.stringify(bp.aiMlPipeline) : null,
        feasibility: JSON.stringify(bp.feasibility),
        costEstimation: JSON.stringify(bp.costEstimation),
        roadmap: JSON.stringify(bp.roadmap),
        codeScaffold: JSON.stringify(bp.codeScaffold),
        gapsAndRisks: JSON.stringify(bp.gapsAndRisks),
        alternativeArchitectures: JSON.stringify(bp.alternativeArchitectures),
        visualPlan: bp.visualPlan ? JSON.stringify(bp.visualPlan) : null,
        visualModelSpec: bp.modelSpecification ? JSON.stringify(bp.modelSpecification) : null,
        visualDeliverables: bp.visualDeliverables ? JSON.stringify(bp.visualDeliverables) : null,
        notes: aiResult.metadata.note,
      },
    });

    // Update project status to completed
    const updatedProject = await prisma.project.update({
      where: { id: project.id },
      data: { status: "completed" },
      include: {
        blueprints: {
          orderBy: { version: "desc" },
          take: 1,
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        project: updatedProject,
        metadata: aiResult.metadata,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("POST /api/projects error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create project blueprint" },
      { status: 400 }
    );
  }
}
