import fs from "fs/promises";
import path from "path";

export interface ComponentAssetStatus {
  componentId: string;
  status: "ready" | "procedural_fallback" | "failed";
  source: "tripo" | "procedural_fallback";
  glbUrl?: string;
  localPath?: string;
  tripoTaskId?: string;
  error?: string;
  updatedAt: string;
}

function normalizeTripoKey(raw?: string): string {
  return (raw || "").trim().replace(/^["']|["']$/g, "");
}

/**
 * Validates that a downloaded buffer is a genuine binary glTF (.glb) file
 * by checking the 4-byte magic header "glTF" (0x46546C67).
 */
export function isValidGlbBuffer(buf: Buffer): boolean {
  if (!buf || buf.length < 12) return false;
  return buf.slice(0, 4).toString("ascii") === "glTF";
}

/**
 * Calls Tripo v3 text-to-model API for a single component, polls until complete,
 * downloads and validates the .glb binary, and persists it under public/prototypes/{prototypeId}/assets/.
 * Never fabricates a Tripo asset if the API fails or returns insufficient balance.
 */
export async function generateTripoComponentGlb(params: {
  prototypeId: string;
  componentId: string;
  prompt: string;
}): Promise<ComponentAssetStatus> {
  const { prototypeId, componentId, prompt } = params;
  const apiKey = normalizeTripoKey(process.env.TRIPO_API_KEY);
  const now = new Date().toISOString();

  if (!apiKey || !apiKey.startsWith("tsk_")) {
    return {
      componentId,
      status: "procedural_fallback",
      source: "procedural_fallback",
      error: "TRIPO_API_KEY missing or invalid (must start with tsk_)",
      updatedAt: now,
    };
  }

  try {
    const createRes = await fetch("https://openapi.tripo3d.ai/v3/generation/text-to-model", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt,
        model_version: "v2.5-20250123",
      }),
    });

    const createJson = await createRes.json().catch(() => ({}));
    const taskId: string | undefined = createJson?.data?.task_id;

    if (!createRes.ok || !taskId) {
      const msg =
        createJson?.message ||
        createJson?.error ||
        `Tripo HTTP ${createRes.status}`;
      return {
        componentId,
        status: "procedural_fallback",
        source: "procedural_fallback",
        error: `Tripo API rejected task (${msg}). Using clearly labelled procedural 3D geometry.`,
        updatedAt: now,
      };
    }

    // Poll task status (up to 36 attempts * 2.5s = 90s)
    let modelUrl: string | undefined;
    for (let i = 0; i < 36; i++) {
      await new Promise((r) => setTimeout(r, 2500));
      const pollRes = await fetch(`https://openapi.tripo3d.ai/v3/tasks/${taskId}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      const pollJson = await pollRes.json().catch(() => ({}));
      const status = pollJson?.data?.status;
      if (status === "success") {
        modelUrl =
          pollJson?.data?.output?.model ||
          pollJson?.data?.output?.pbr_model ||
          pollJson?.data?.result?.model?.url;
        break;
      }
      if (status === "failed" || status === "cancelled" || status === "expired") {
        return {
          componentId,
          status: "procedural_fallback",
          source: "procedural_fallback",
          tripoTaskId: taskId,
          error: `Tripo task ${taskId} ended with status: ${status}`,
          updatedAt: new Date().toISOString(),
        };
      }
    }

    if (!modelUrl) {
      return {
        componentId,
        status: "procedural_fallback",
        source: "procedural_fallback",
        tripoTaskId: taskId,
        error: `Tripo task ${taskId} timed out before returning a GLB URL`,
        updatedAt: new Date().toISOString(),
      };
    }

    const dlRes = await fetch(modelUrl);
    if (!dlRes.ok) {
      return {
        componentId,
        status: "procedural_fallback",
        source: "procedural_fallback",
        tripoTaskId: taskId,
        error: `Failed to download GLB from Tripo CDN (HTTP ${dlRes.status})`,
        updatedAt: new Date().toISOString(),
      };
    }

    const buf = Buffer.from(await dlRes.arrayBuffer());
    if (!isValidGlbBuffer(buf)) {
      return {
        componentId,
        status: "procedural_fallback",
        source: "procedural_fallback",
        tripoTaskId: taskId,
        error: "Downloaded file failed glTF/GLB binary magic-header validation",
        updatedAt: new Date().toISOString(),
      };
    }

    const relDir = path.join("prototypes", prototypeId, "assets");
    const absDir = path.join(process.cwd(), "public", relDir);
    await fs.mkdir(absDir, { recursive: true });
    const absFile = path.join(absDir, `${componentId}.glb`);
    await fs.writeFile(absFile, buf);

    return {
      componentId,
      status: "ready",
      source: "tripo",
      glbUrl: `/prototypes/${prototypeId}/assets/${componentId}.glb`,
      localPath: absFile,
      tripoTaskId: taskId,
      updatedAt: new Date().toISOString(),
    };
  } catch (err: any) {
    return {
      componentId,
      status: "procedural_fallback",
      source: "procedural_fallback",
      error: err?.message || "Tripo request failed",
      updatedAt: new Date().toISOString(),
    };
  }
}
