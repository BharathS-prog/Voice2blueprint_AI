import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { PrototypeSceneSpec } from "@/lib/prototype/sceneSpec";
import { ComponentAssetStatus, generateTripoComponentGlb } from "@/lib/prototype/tripoService";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const forceRegenerate = Boolean(body?.force);

    const latestProto = await prisma.prototypeRecord.findFirst({
      where: { projectId: id },
      orderBy: { version: "desc" },
    });

    if (!latestProto) {
      return NextResponse.json({ success: false, error: "Prototype not found. Initialize prototype first." }, { status: 404 });
    }

    const sceneSpec: PrototypeSceneSpec = JSON.parse(latestProto.sceneSpec);
    const existingAssets: Record<string, ComponentAssetStatus> = JSON.parse(latestProto.componentAssets || "{}");
    const updatedAssets: Record<string, ComponentAssetStatus> = { ...existingAssets };

    const tripoTargets = sceneSpec.components.filter((c) => c.assetStrategy === "tripo_glb" && c.tripoPrompt);

    for (const comp of tripoTargets) {
      if (!forceRegenerate && updatedAssets[comp.id]?.source === "tripo" && updatedAssets[comp.id]?.status === "ready") {
        continue;
      }
      const res = await generateTripoComponentGlb({
        prototypeId: latestProto.id,
        componentId: comp.id,
        prompt: comp.tripoPrompt!,
      });
      updatedAssets[comp.id] = res;
    }

    await prisma.prototypeRecord.update({
      where: { id: latestProto.id },
      data: { componentAssets: JSON.stringify(updatedAssets) },
    });

    return NextResponse.json({
      success: true,
      prototypeId: latestProto.id,
      componentAssets: updatedAssets,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || "Asset generation failed" }, { status: 500 });
  }
}
