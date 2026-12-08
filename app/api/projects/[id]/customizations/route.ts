import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { ProjectCustomizationState } from "@/lib/architecture/customizationTypes";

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
          take: 1,
        },
      },
    });

    if (!project || !project.blueprints[0]) {
      return NextResponse.json({ success: false, error: "Project not found" }, { status: 404 });
    }

    const latest = project.blueprints[0];
    const spec = latest.visualModelSpec ? JSON.parse(latest.visualModelSpec) : null;
    const customizations: ProjectCustomizationState | null = spec?.customizations || null;

    return NextResponse.json({ success: true, customizations });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const customizations: ProjectCustomizationState = body.customizations;

    if (!customizations) {
      return NextResponse.json({ success: false, error: "Customization payload is required" }, { status: 400 });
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
      return NextResponse.json({ success: false, error: "Project not found" }, { status: 404 });
    }

    const latest = project.blueprints[0];
    const currentSpec = latest.visualModelSpec ? JSON.parse(latest.visualModelSpec) : {};
    currentSpec.customizations = customizations;

    // Update the blueprint version with saved customizations
    await prisma.blueprintVersion.update({
      where: { id: latest.id },
      data: {
        visualModelSpec: JSON.stringify(currentSpec),
      },
    });

    return NextResponse.json({ success: true, customizations });
  } catch (error: any) {
    console.error("POST /api/projects/[id]/customizations error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

