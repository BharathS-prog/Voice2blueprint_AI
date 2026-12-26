import path from "path";
import fs from "fs/promises";
import type { PrototypeSceneSpec } from "./sceneSpec";

let cachedServeUrl: string | null = null;

export interface VideoRenderOutcome {
  success: boolean;
  videoUrl?: string;
  localPath?: string;
  durationSec?: number;
  sizeBytes?: number;
  error?: string;
}

/**
 * Renders an actual 1080p MP4 demonstration video from PrototypeSceneSpec
 * using @remotion/bundler and @remotion/renderer.
 */
export async function renderPrototypeDemoVideo(params: {
  prototypeId: string;
  sceneSpec: PrototypeSceneSpec;
}): Promise<VideoRenderOutcome> {
  const { prototypeId, sceneSpec } = params;

  try {
    const { bundle } = await import("@remotion/bundler");
    const { selectComposition, renderMedia } = await import("@remotion/renderer");

    const entryPoint = path.join(process.cwd(), "remotion", "index.ts");
    if (!cachedServeUrl) {
      cachedServeUrl = await bundle({
        entryPoint,
        onProgress: () => {},
      });
    }

    const inputProps = { sceneSpec };
    const composition = await selectComposition({
      serveUrl: cachedServeUrl,
      id: "AgriFlowDemo",
      inputProps,
    });

    const outDir = path.join(process.cwd(), "public", "prototypes", prototypeId);
    await fs.mkdir(outDir, { recursive: true });
    const outputLocation = path.join(outDir, "demo.mp4");

    await renderMedia({
      composition: {
        ...composition,
        durationInFrames: sceneSpec.videoConfig.durationSec * sceneSpec.videoConfig.fps,
        fps: sceneSpec.videoConfig.fps,
      },
      serveUrl: cachedServeUrl,
      codec: "h264",
      outputLocation,
      inputProps,
      chromiumOptions: {
        gl: "angle",
      },
      overwrite: true,
    });

    const stat = await fs.stat(outputLocation);
    return {
      success: stat.size > 1000,
      videoUrl: `/prototypes/${prototypeId}/demo.mp4`,
      localPath: outputLocation,
      durationSec: sceneSpec.videoConfig.durationSec,
      sizeBytes: stat.size,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Remotion MP4 rendering failed",
    };
  }
}
