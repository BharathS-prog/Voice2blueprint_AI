import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { generateProjectBlueprint } from "@/lib/ai/provider";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const mode: "ai" | "demo" = body?.mode === "demo" ? "demo" : "ai";

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        blueprints: {
          orderBy: { version: "desc" },
          take: 1,
        },
      },
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: "Project not found" },
        { status: 404 }
      );
    }

    const aiResult = await generateProjectBlueprint({
      projectId: project.id,
      title: project.title,
      description: project.description,
      domain: project.domain,
      complexity: project.complexity,
      mode,
    });

    const bp = aiResult.blueprint;
    const newVersion = project.currentVersion + 1;
    bp.version = newVersion;

    const existingModHistory = project.blueprints[0]?.modificationHistory
      ? JSON.parse(project.blueprints[0].modificationHistory)
      : [];

    const modEntry = {
      version: newVersion,
      timestamp: new Date().toISOString(),
      instruction: `Safe blueprint regeneration (${aiResult.metadata.provider})`,
      branch: bp.visualPlan?.projectCategory || project.domain,
      operations: [],
      appliedChanges: [`Regenerated all 7 blueprint sections in v${newVersion} (${aiResult.metadata.model})`],
      failedOperations: aiResult.metadata.fallbackReason ? [aiResult.metadata.fallbackReason] : [],
      validationPassed: true,
      regenerationStatus: "full" as const,
    };

    const nextHistory = [...existingModHistory, modEntry];
    bp.modificationHistory = nextHistory;

    await prisma.blueprintVersion.create({
      data: {
        projectId: project.id,
        version: newVersion,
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
        gapsAndRisks: JSON.stringify(bp.gapsAndRisks || []),
        alternativeArchitectures: JSON.stringify(bp.alternativeArchitectures || []),
        visualPlan: bp.visualPlan ? JSON.stringify(bp.visualPlan) : null,
        visualModelSpec: bp.modelSpecification ? JSON.stringify(bp.modelSpecification) : null,
        visualDeliverables: bp.visualDeliverables ? JSON.stringify(bp.visualDeliverables) : null,
        modificationHistory: JSON.stringify(nextHistory),
        notes: aiResult.metadata.note,
      },
    });

    await prisma.project.update({
      where: { id: project.id },
      data: {
        currentVersion: newVersion,
        status: "completed",
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      version: newVersion,
      blueprint: bp,
      metadata: aiResult.metadata,
    });
  } catch (error: any) {
    console.error("POST /api/projects/[id]/regenerate error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to regenerate blueprint" },
      { status: 500 }
    );
  }
}
