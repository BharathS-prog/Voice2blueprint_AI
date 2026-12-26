import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { planVisualDeliverables } from "@/lib/ai/visualPlanner";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        blueprints: {
          orderBy: { version: "desc" },
          take: 5,
        },
        chats: {
          orderBy: { createdAt: "asc" },
          take: 50,
        },
      },
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: "Project not found" },
        { status: 404 }
      );
    }

    const latestBlueprint = project.blueprints[0];
    let parsedBlueprint = null;

    if (latestBlueprint) {
      parsedBlueprint = {
        projectId: project.id,
        version: latestBlueprint.version,
        summary: JSON.parse(latestBlueprint.summary),
        requirements: JSON.parse(latestBlueprint.requirements),
        techStack: JSON.parse(latestBlueprint.techStack),
        architecture: JSON.parse(latestBlueprint.architecture),
        databaseDesign: JSON.parse(latestBlueprint.databaseDesign),
        apiSpecs: JSON.parse(latestBlueprint.apiSpecs),
        workflows: JSON.parse(latestBlueprint.workflows),
        aiMlPipeline: latestBlueprint.aiMlPipeline
          ? JSON.parse(latestBlueprint.aiMlPipeline)
          : null,
        feasibility: JSON.parse(latestBlueprint.feasibility),
        costEstimation: JSON.parse(latestBlueprint.costEstimation),
        roadmap: JSON.parse(latestBlueprint.roadmap),
        codeScaffold: JSON.parse(latestBlueprint.codeScaffold),
        gapsAndRisks: latestBlueprint.gapsAndRisks
          ? JSON.parse(latestBlueprint.gapsAndRisks)
          : [],
        alternativeArchitectures: latestBlueprint.alternativeArchitectures
          ? JSON.parse(latestBlueprint.alternativeArchitectures)
          : [],
        visualPlan: latestBlueprint.visualPlan
          ? JSON.parse(latestBlueprint.visualPlan)
          : planVisualDeliverables(project.title, project.description, project.domain).visualPlan,
        modelSpecification: latestBlueprint.visualModelSpec
          ? JSON.parse(latestBlueprint.visualModelSpec)
          : planVisualDeliverables(project.title, project.description, project.domain).modelSpecification,
        visualDeliverables: latestBlueprint.visualDeliverables
          ? JSON.parse(latestBlueprint.visualDeliverables)
          : planVisualDeliverables(project.title, project.description, project.domain).visualDeliverables,
        modificationHistory: latestBlueprint.modificationHistory
          ? JSON.parse(latestBlueprint.modificationHistory)
          : [],
        createdAt: latestBlueprint.createdAt.toISOString(),
      };
    }

    const isLegacy = latestBlueprint
      ? latestBlueprint.databaseDesign.includes("TELEMETRY_RECORDS") ||
        latestBlueprint.workflows.includes("Start([User Initiates Action])") ||
        Boolean(latestBlueprint.notes?.includes("zero-friction"))
      : false;

    const isFallback = latestBlueprint
      ? Boolean(
          latestBlueprint.notes?.toLowerCase().includes("fallback") ||
            latestBlueprint.notes?.toLowerCase().includes("failed") ||
            latestBlueprint.notes?.toLowerCase().includes("demo mode")
        )
      : false;

    return NextResponse.json({
      success: true,
      project: {
        ...project,
        isLegacy,
        isFallback,
        latestNotes: latestBlueprint?.notes || null,
        parsedBlueprint,
      },
    });
  } catch (error: any) {
    console.error("GET /api/projects/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch project" },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    // Check project exists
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

    const latest = project.blueprints[0];
    if (!latest) {
      return NextResponse.json(
        { success: false, error: "No blueprint version exists to update" },
        { status: 400 }
      );
    }

    // Update section if specified
    const updateData: any = {};
    if (body.summary) updateData.summary = JSON.stringify(body.summary);
    if (body.requirements) updateData.requirements = JSON.stringify(body.requirements);
    if (body.techStack) updateData.techStack = JSON.stringify(body.techStack);
    if (body.architecture) updateData.architecture = JSON.stringify(body.architecture);
    if (body.databaseDesign) updateData.databaseDesign = JSON.stringify(body.databaseDesign);
    if (body.apiSpecs) updateData.apiSpecs = JSON.stringify(body.apiSpecs);
    if (body.workflows) updateData.workflows = JSON.stringify(body.workflows);
    if (body.feasibility) updateData.feasibility = JSON.stringify(body.feasibility);
    if (body.costEstimation) updateData.costEstimation = JSON.stringify(body.costEstimation);
    if (body.roadmap) updateData.roadmap = JSON.stringify(body.roadmap);
    if (body.codeScaffold) updateData.codeScaffold = JSON.stringify(body.codeScaffold);
    if (body.visualPlan) updateData.visualPlan = JSON.stringify(body.visualPlan);
    if (body.modelSpecification) updateData.visualModelSpec = JSON.stringify(body.modelSpecification);
    if (body.visualDeliverables) updateData.visualDeliverables = JSON.stringify(body.visualDeliverables);
    if (body.modificationHistory) updateData.modificationHistory = JSON.stringify(body.modificationHistory);

    // Save as new blueprint version to preserve history
    const newVersionNumber = project.currentVersion + 1;
    await prisma.blueprintVersion.create({
      data: {
        projectId: project.id,
        version: newVersionNumber,
        summary: updateData.summary || latest.summary,
        requirements: updateData.requirements || latest.requirements,
        techStack: updateData.techStack || latest.techStack,
        architecture: updateData.architecture || latest.architecture,
        databaseDesign: updateData.databaseDesign || latest.databaseDesign,
        apiSpecs: updateData.apiSpecs || latest.apiSpecs,
        workflows: updateData.workflows || latest.workflows,
        aiMlPipeline: latest.aiMlPipeline,
        feasibility: updateData.feasibility || latest.feasibility,
        costEstimation: updateData.costEstimation || latest.costEstimation,
        roadmap: updateData.roadmap || latest.roadmap,
        codeScaffold: updateData.codeScaffold || latest.codeScaffold,
        gapsAndRisks: latest.gapsAndRisks,
        alternativeArchitectures: latest.alternativeArchitectures,
        visualPlan: updateData.visualPlan || latest.visualPlan,
        visualModelSpec: updateData.visualModelSpec || latest.visualModelSpec,
        visualDeliverables: updateData.visualDeliverables || latest.visualDeliverables,
        modificationHistory: updateData.modificationHistory || latest.modificationHistory,
        notes: body.notes || `Manual edits saved in version ${newVersionNumber}`,
      },
    });

    await prisma.project.update({
      where: { id },
      data: {
        currentVersion: newVersionNumber,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Blueprint updated successfully to version ${newVersionNumber}`,
      version: newVersionNumber,
    });
  } catch (error: any) {
    console.error("PUT /api/projects/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update blueprint" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.project.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Project and associated blueprints deleted successfully",
    });
  } catch (error: any) {
    console.error("DELETE /api/projects/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to delete project" },
      { status: 500 }
    );
  }
}
