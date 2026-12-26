import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { PrototypeSceneSpec } from "@/lib/prototype/sceneSpec";
import { renderPrototypeDemoVideo } from "@/lib/prototype/videoRenderer";

export const dynamic = "force-dynamic";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const latestProto = await prisma.prototypeRecord.findFirst({
      where: { projectId: id },
      orderBy: { version: "desc" },
    });

    if (!latestProto) {
      return NextResponse.json({ success: false, error: "Prototype not found" }, { status: 404 });
    }

    await prisma.prototypeRecord.update({
      where: { id: latestProto.id },
      data: { videoStatus: "generating", videoError: null },
    });

    const sceneSpec: PrototypeSceneSpec = JSON.parse(latestProto.sceneSpec);
    const result = await renderPrototypeDemoVideo({
      prototypeId: latestProto.id,
      sceneSpec,
    });

    if (!result.success || !result.videoUrl) {
      await prisma.prototypeRecord.update({
        where: { id: latestProto.id },
        data: {
          videoStatus: "failed",
          videoError: result.error || "Remotion rendering failed",
        },
      });
      return NextResponse.json(
        { success: false, videoStatus: "failed", error: result.error },
        { status: 500 }
      );
    }

    await prisma.prototypeRecord.update({
      where: { id: latestProto.id },
      data: {
        videoStatus: "ready",
        videoPath: result.videoUrl,
        videoError: null,
      },
    });

    return NextResponse.json({
      success: true,
      videoStatus: "ready",
      videoPath: result.videoUrl,
      durationSec: result.durationSec,
      sizeBytes: result.sizeBytes,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || "Video generation error" }, { status: 500 });
  }
}
