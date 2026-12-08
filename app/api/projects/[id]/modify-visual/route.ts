import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { applyModelModification } from "@/lib/ai/architectModifier";
import { planVisualDeliverables } from "@/lib/ai/visualPlanner";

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

    // Load or synthesize current modelSpecification
    let currentModel = latest.visualModelSpec
      ? JSON.parse(latest.visualModelSpec)
      : planVisualDeliverables(project.title, project.description, project.domain).modelSpecification;

    // Apply architectural modification
    const modResult = applyModelModification(currentModel, command.trim());

    // Save as new version in database
    const newVersion = project.currentVersion + 1;
    await prisma.blueprintVersion.create({
      data: {
        projectId: project.id,
        version: newVersion,
        summary: latest.summary,
        requirements: latest.requirements,
        techStack: latest.techStack,
        architecture: latest.architecture,
        databaseDesign: latest.databaseDesign,
        apiSpecs: latest.apiSpecs,
        workflows: latest.workflows,
        aiMlPipeline: latest.aiMlPipeline,
        feasibility: latest.feasibility,
        costEstimation: latest.costEstimation,
        roadmap: latest.roadmap,
        codeScaffold: latest.codeScaffold,
        gapsAndRisks: latest.gapsAndRisks,
        alternativeArchitectures: latest.alternativeArchitectures,
        visualPlan: latest.visualPlan,
        visualModelSpec: JSON.stringify(modResult.updatedModel),
        visualDeliverables: latest.visualDeliverables,
        notes: `Architectural modification: "${command}" - ${modResult.explanation}`,
      },
    });

    await prisma.project.update({
      where: { id },
      data: {
        currentVersion: newVersion,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      updatedModel: modResult.updatedModel,
      explanation: modResult.explanation,
      appliedChanges: modResult.appliedChanges,
      version: newVersion,
    });
  } catch (error: any) {
    console.error("POST /api/projects/[id]/modify-visual error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to apply architectural modification" },
      { status: 500 }
    );
  }
}

