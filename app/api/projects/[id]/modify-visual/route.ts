import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { applyProjectModification } from "@/lib/ai/projectAssistant";
import { planVisualDeliverables } from "@/lib/ai/visualPlanner";
import { CompleteBlueprint } from "@/lib/types/blueprint";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { command } = body;

    if (!command || typeof command !== "string" || !command.trim()) {
      return NextResponse.json(
        { success: false, error: "A valid modification command is required" },
        { status: 400 }
      );
    }

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        blueprints: {
          orderBy: { version: "desc" },
          take: 1,
        },
      },
    });

    if (!project || !project.blueprints[0]) {
      return NextResponse.json(
        { success: false, error: "Project or blueprint not found" },
        { status: 404 }
      );
    }

    const latest = project.blueprints[0];
    const currentModel = latest.visualModelSpec
      ? JSON.parse(latest.visualModelSpec)
      : planVisualDeliverables(project.title, project.description, project.domain).modelSpecification;
    const visualPlan = latest.visualPlan
      ? JSON.parse(latest.visualPlan)
      : planVisualDeliverables(project.title, project.description, project.domain).visualPlan;

    const blueprint: CompleteBlueprint = {
      projectId: project.id,
      version: latest.version,
      summary: JSON.parse(latest.summary),
      requirements: JSON.parse(latest.requirements),
      techStack: JSON.parse(latest.techStack),
      architecture: JSON.parse(latest.architecture),
      databaseDesign: JSON.parse(latest.databaseDesign),
      apiSpecs: JSON.parse(latest.apiSpecs),
      workflows: JSON.parse(latest.workflows),
      aiMlPipeline: latest.aiMlPipeline ? JSON.parse(latest.aiMlPipeline) : undefined,
      feasibility: JSON.parse(latest.feasibility),
      costEstimation: JSON.parse(latest.costEstimation),
      roadmap: JSON.parse(latest.roadmap),
      codeScaffold: JSON.parse(latest.codeScaffold),
      gapsAndRisks: latest.gapsAndRisks ? JSON.parse(latest.gapsAndRisks) : [],
      alternativeArchitectures: latest.alternativeArchitectures
        ? JSON.parse(latest.alternativeArchitectures)
        : [],
      visualPlan,
      modelSpecification: currentModel,
      visualDeliverables: latest.visualDeliverables ? JSON.parse(latest.visualDeliverables) : undefined,
      modificationHistory: latest.modificationHistory ? JSON.parse(latest.modificationHistory) : [],
      createdAt: latest.createdAt.toISOString(),
    };

    const outcome = await applyProjectModification(
      {
        projectId: project.id,
        title: project.title,
        description: project.description,
        domain: project.domain,
        complexity: project.complexity,
        branch: visualPlan?.projectCategory || currentModel?.type || project.domain,
        blueprint,
        chatHistory: [],
      },
      command.trim()
    );

    const newVersion = project.currentVersion + 1;
    outcome.updatedBlueprint.version = newVersion;

    await prisma.blueprintVersion.create({
      data: {
        projectId: project.id,
        version: newVersion,
        summary: JSON.stringify(outcome.updatedBlueprint.summary),
        requirements: JSON.stringify(outcome.updatedBlueprint.requirements),
        techStack: JSON.stringify(outcome.updatedBlueprint.techStack),
        architecture: JSON.stringify(outcome.updatedBlueprint.architecture),
        databaseDesign: JSON.stringify(outcome.updatedBlueprint.databaseDesign),
        apiSpecs: JSON.stringify(outcome.updatedBlueprint.apiSpecs),
        workflows: JSON.stringify(outcome.updatedBlueprint.workflows),
        aiMlPipeline: outcome.updatedBlueprint.aiMlPipeline
          ? JSON.stringify(outcome.updatedBlueprint.aiMlPipeline)
          : null,
        feasibility: JSON.stringify(outcome.updatedBlueprint.feasibility),
        costEstimation: JSON.stringify(outcome.updatedBlueprint.costEstimation),
        roadmap: JSON.stringify(outcome.updatedBlueprint.roadmap),
        codeScaffold: JSON.stringify(outcome.updatedBlueprint.codeScaffold),
        gapsAndRisks: JSON.stringify(outcome.updatedBlueprint.gapsAndRisks || []),
        alternativeArchitectures: JSON.stringify(outcome.updatedBlueprint.alternativeArchitectures || []),
        visualPlan: latest.visualPlan,
        visualModelSpec: JSON.stringify(outcome.updatedBlueprint.modelSpecification),
        visualDeliverables: latest.visualDeliverables,
        modificationHistory: JSON.stringify(outcome.updatedBlueprint.modificationHistory || []),
        notes: `Visual/Project modification: "${command}" - ${outcome.explanation}`,
      },
    });

    await prisma.project.update({
      where: { id },
      data: {
        title: outcome.updatedTitle,
        description: outcome.updatedDescription,
        currentVersion: newVersion,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      updatedModel: outcome.updatedBlueprint.modelSpecification,
      updatedBlueprint: outcome.updatedBlueprint,
      explanation: outcome.explanation,
      appliedChanges: outcome.appliedChanges,
      failedOperations: outcome.failedOperations,
      version: newVersion,
    });
  } catch (error: any) {
    console.error("POST /api/projects/[id]/modify-visual error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to apply modification" },
      { status: 500 }
    );
  }
}
