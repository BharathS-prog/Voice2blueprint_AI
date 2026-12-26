import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { buildPrototypeSceneSpec, PrototypeSceneSpecSchema } from "@/lib/prototype/sceneSpec";
import { CompleteBlueprint } from "@/lib/types/blueprint";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        blueprints: { orderBy: { version: "desc" }, take: 1 },
      },
    });

    if (!project) {
      return NextResponse.json({ success: false, error: "Project not found" }, { status: 404 });
    }

    const latestProto = await prisma.prototypeRecord.findFirst({
      where: { projectId: id },
      orderBy: { version: "desc" },
    });

    if (!latestProto) {
      return NextResponse.json({
        success: true,
        project: { id: project.id, title: project.title, domain: project.domain, currentVersion: project.currentVersion },
        prototype: null,
      });
    }

    return NextResponse.json({
      success: true,
      project: { id: project.id, title: project.title, domain: project.domain, currentVersion: project.currentVersion },
      prototype: {
        id: latestProto.id,
        projectId: latestProto.projectId,
        blueprintVersionId: latestProto.blueprintVersionId,
        domain: latestProto.domain,
        version: latestProto.version,
        sceneSpec: JSON.parse(latestProto.sceneSpec),
        componentAssets: JSON.parse(latestProto.componentAssets),
        simulationConfig: JSON.parse(latestProto.simulationConfig),
        videoStatus: latestProto.videoStatus,
        videoPath: latestProto.videoPath,
        videoError: latestProto.videoError,
        exportedGlbPath: latestProto.exportedGlbPath,
        createdAt: latestProto.createdAt.toISOString(),
        updatedAt: latestProto.updatedAt.toISOString(),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || "Failed to load prototype" }, { status: 500 });
  }
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        blueprints: { orderBy: { version: "desc" }, take: 1 },
      },
    });

    if (!project || !project.blueprints[0]) {
      return NextResponse.json({ success: false, error: "Project or blueprint not found" }, { status: 404 });
    }

    const latestBp = project.blueprints[0];
    const parsedBp: CompleteBlueprint = {
      projectId: project.id,
      version: latestBp.version,
      summary: JSON.parse(latestBp.summary),
      requirements: JSON.parse(latestBp.requirements),
      techStack: JSON.parse(latestBp.techStack),
      architecture: JSON.parse(latestBp.architecture),
      databaseDesign: JSON.parse(latestBp.databaseDesign),
      apiSpecs: JSON.parse(latestBp.apiSpecs),
      workflows: JSON.parse(latestBp.workflows),
      feasibility: JSON.parse(latestBp.feasibility),
      costEstimation: JSON.parse(latestBp.costEstimation),
      roadmap: JSON.parse(latestBp.roadmap),
      codeScaffold: JSON.parse(latestBp.codeScaffold),
      gapsAndRisks: latestBp.gapsAndRisks ? JSON.parse(latestBp.gapsAndRisks) : [],
      alternativeArchitectures: latestBp.alternativeArchitectures ? JSON.parse(latestBp.alternativeArchitectures) : [],
      createdAt: latestBp.createdAt.toISOString(),
    };

    const sceneSpec = buildPrototypeSceneSpec({
      projectId: project.id,
      blueprintVersionId: latestBp.id,
      title: project.title,
      domain: project.domain,
      blueprint: parsedBp,
    });

    const validatedSpec = PrototypeSceneSpecSchema.parse(sceneSpec);

    const prevProto = await prisma.prototypeRecord.findFirst({
      where: { projectId: id },
      orderBy: { version: "desc" },
    });

    const nextVersion = prevProto ? prevProto.version + 1 : 1;

    const created = await prisma.prototypeRecord.create({
      data: {
        projectId: project.id,
        blueprintVersionId: latestBp.id,
        domain: project.domain,
        version: nextVersion,
        sceneSpec: JSON.stringify(validatedSpec),
        componentAssets: prevProto?.componentAssets || "{}",
        simulationConfig: JSON.stringify(validatedSpec.simulationConfig),
        videoStatus: "not_generated",
      },
    });

    return NextResponse.json({
      success: true,
      prototype: {
        id: created.id,
        projectId: created.projectId,
        blueprintVersionId: created.blueprintVersionId,
        domain: created.domain,
        version: created.version,
        sceneSpec: validatedSpec,
        componentAssets: JSON.parse(created.componentAssets),
        simulationConfig: validatedSpec.simulationConfig,
        videoStatus: created.videoStatus,
        videoPath: created.videoPath,
        videoError: created.videoError,
        exportedGlbPath: created.exportedGlbPath,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || "Failed to generate prototype" }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const latestProto = await prisma.prototypeRecord.findFirst({
      where: { projectId: id },
      orderBy: { version: "desc" },
    });

    if (!latestProto) {
      return NextResponse.json({ success: false, error: "Prototype not found" }, { status: 404 });
    }

    const updated = await prisma.prototypeRecord.update({
      where: { id: latestProto.id },
      data: {
        ...(body.simulationConfig ? { simulationConfig: JSON.stringify(body.simulationConfig) } : {}),
        ...(body.sceneSpec ? { sceneSpec: JSON.stringify(body.sceneSpec) } : {}),
        ...(body.exportedGlbPath ? { exportedGlbPath: body.exportedGlbPath } : {}),
      },
    });

    return NextResponse.json({
      success: true,
      prototype: {
        ...updated,
        sceneSpec: JSON.parse(updated.sceneSpec),
        componentAssets: JSON.parse(updated.componentAssets),
        simulationConfig: JSON.parse(updated.simulationConfig),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || "Failed to update prototype" }, { status: 500 });
  }
}
