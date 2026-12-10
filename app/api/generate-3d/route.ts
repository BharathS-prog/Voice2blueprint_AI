import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/database/prisma";

const Generate3DSchema = z.object({
  prompt: z.string().min(3, "Prompt is required to generate a 3D model"),
  title: z.string().optional(),
  domain: z.string().optional(),
  projectId: z.string().optional(),
  waitForCompletion: z.boolean().optional().default(false),
});

interface TripoTaskData {
  task_id: string;
  status: string;
  progress?: number;
  output?: {
    model_url?: string;
    pbr_model?: string;
    model?: string;
    rendered_image_url?: string;
  };
}

function extractTripoGlbUrl(data?: TripoTaskData): string | null {
  if (!data?.output) return null;
  return data.output.model_url || data.output.pbr_model || data.output.model || null;
}

/**
 * Step 1: Use Gemini to expand a user's voice/text prompt into a clean
 * isometric studio render prompt optimized for 3D reconstruction.
 */
async function buildIsometricStudioPrompt(
  geminiKey: string,
  userPrompt: string,
  title?: string,
  domain?: string
): Promise<string> {
  const fallbackPrompt = `Clean isometric 3D architectural studio render of ${title ? `${title}: ` : ""}${userPrompt}, centered on a neutral seamless light-grey studio background, sharp architectural proportions, realistic PBR materials, soft three-point studio lighting, no text, no labels, no watermarks.`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are an architectural & industrial 3D visualization director.
Convert the following user requirement into a single concise, highly detailed image-generation prompt for an ISOMETRIC 3D STUDIO RENDER suitable for image-to-3D mesh reconstruction.
Rules:
- Show the complete object/building from a 3/4 isometric elevated angle.
- Place it isolated on a clean neutral light-grey seamless studio background.
- Specify realistic surface materials, architectural/structural details, windows, doors, roof, and proportions.
- Strictly NO text, NO dimensions, NO annotations, NO watermarks.
- Output ONLY the prompt text (max 90 words).

Title: ${title || "Custom Design"}
Domain: ${domain || "Architecture / Prototype"}
User Requirement: ${userPrompt}`,
                },
              ],
            },
          ],
        }),
      }
    );

    if (!res.ok) return fallbackPrompt;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || fallbackPrompt;
  } catch {
    return fallbackPrompt;
  }
}

/**
 * Step 2: Generate a reference studio image using Gemini's native image generation
 * (or Imagen 3 fallback).
 */
async function generateReferenceImage(
  geminiKey: string,
  studioPrompt: string
): Promise<{ buffer: Buffer; mimeType: string; dataUrl: string }> {
  // Primary: Gemini 2.0 Flash native image generation
  const geminiImgRes = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${geminiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: studioPrompt }] }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
        },
      }),
    }
  );

  if (geminiImgRes.ok) {
    const json = await geminiImgRes.json();
    const parts = json?.candidates?.[0]?.content?.parts || [];
    const imgPart = parts.find((p: any) => p?.inlineData?.data);
    if (imgPart?.inlineData?.data) {
      const mimeType = imgPart.inlineData.mimeType || "image/png";
      const base64 = imgPart.inlineData.data;
      return {
        buffer: Buffer.from(base64, "base64"),
        mimeType,
        dataUrl: `data:${mimeType};base64,${base64}`,
      };
    }
  }

  // Fallback: Imagen 3 predict endpoint
  const imagenRes = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${geminiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        instances: [{ prompt: studioPrompt }],
        parameters: {
          sampleCount: 1,
          aspectRatio: "1:1",
          outputMimeType: "image/png",
        },
      }),
    }
  );

  if (!imagenRes.ok) {
    const errText = await imagenRes.text();
    throw new Error(`Gemini image generation failed (${imagenRes.status}): ${errText.slice(0, 200)}`);
  }

  const imagenJson = await imagenRes.json();
  const b64 = imagenJson?.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) {
    throw new Error("Gemini image generation returned no image data.");
  }

  const mimeType = imagenJson?.predictions?.[0]?.mimeType || "image/png";
  return {
    buffer: Buffer.from(b64, "base64"),
    mimeType,
    dataUrl: `data:${mimeType};base64,${b64}`,
  };
}

/**
 * Step 3: Upload reference image to Tripo3D v3 and start image-to-3d task.
 */
async function startTripoImageTo3D(
  tripoKey: string,
  imageBuffer: Buffer,
  mimeType: string
): Promise<string> {
  const ext = mimeType.includes("jpeg") || mimeType.includes("jpg") ? "jpg" : "png";
  const formData = new FormData();
  const blob = new Blob([new Uint8Array(imageBuffer)], { type: mimeType });
  formData.append("file", blob, `reference.${ext}`);

  const uploadRes = await fetch("https://openapi.tripo3d.ai/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tripoKey}`,
    },
    body: formData,
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Tripo3D file upload failed (${uploadRes.status}): ${errText.slice(0, 200)}`);
  }

  const uploadJson = await uploadRes.json();
  const fileToken = uploadJson?.data?.file_token;
  if (!fileToken) {
    throw new Error("Tripo3D upload did not return a file_token.");
  }

  const taskRes = await fetch("https://openapi.tripo3d.ai/v3/generation/image-to-model", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tripoKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input: fileToken,
      model: "v3.1-20260211",
      texture: true,
      pbr: true,
    }),
  });

  if (!taskRes.ok) {
    const errText = await taskRes.text();
    throw new Error(`Tripo3D task creation failed (${taskRes.status}): ${errText.slice(0, 200)}`);
  }

  const taskJson = await taskRes.json();
  const taskId = taskJson?.data?.task_id;
  if (!taskId) {
    throw new Error("Tripo3D task creation did not return a task_id.");
  }
  return taskId;
}

async function fetchTripoTaskStatus(tripoKey: string, taskId: string): Promise<TripoTaskData> {
  const res = await fetch(`https://openapi.tripo3d.ai/v3/tasks/${encodeURIComponent(taskId)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${tripoKey}`,
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Tripo3D status check failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  const json = await res.json();
  return json.data as TripoTaskData;
}

async function persistGlbUrlToProject(projectId: string, glbUrl: string) {
  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { blueprints: { orderBy: { version: "desc" }, take: 1 } },
    });
    const latest = project?.blueprints?.[0];
    if (!latest?.visualModelSpec) return;
    const spec = JSON.parse(latest.visualModelSpec);
    spec.glbModelUrl = glbUrl;
    await prisma.blueprintVersion.update({
      where: { id: latest.id },
      data: { visualModelSpec: JSON.stringify(spec) },
    });
  } catch (err) {
    console.warn("Could not persist glbModelUrl to project:", err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = Generate3DSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, fallbackToJson: true, error: parsed.error.issues[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    const tripoKey = process.env.TRIPO_API_KEY;

    if (!geminiKey || !tripoKey) {
      return NextResponse.json(
        {
          success: false,
          fallbackToJson: true,
          error: !geminiKey
            ? "GEMINI_API_KEY is not configured. Falling back to parametric JSON 3D scene."
            : "TRIPO_API_KEY is not configured. Falling back to parametric JSON 3D scene.",
        },
        { status: 503 }
      );
    }

    const { prompt, title, domain, projectId, waitForCompletion } = parsed.data;

    const studioPrompt = await buildIsometricStudioPrompt(geminiKey, prompt, title, domain);
    const referenceImage = await generateReferenceImage(geminiKey, studioPrompt);
    const taskId = await startTripoImageTo3D(tripoKey, referenceImage.buffer, referenceImage.mimeType);

    if (!waitForCompletion) {
      return NextResponse.json({
        success: true,
        status: "processing",
        taskId,
        studioPrompt,
        referenceImageDataUrl: referenceImage.dataUrl,
        progress: 15,
      });
    }

    // Optional synchronous polling (up to ~90s)
    const maxAttempts = 30;
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const taskData = await fetchTripoTaskStatus(tripoKey, taskId);
      const glbUrl = extractTripoGlbUrl(taskData);

      if (taskData.status === "success" && glbUrl) {
        if (projectId) await persistGlbUrlToProject(projectId, glbUrl);
        return NextResponse.json({
          success: true,
          status: "success",
          taskId,
          glbUrl,
          studioPrompt,
          referenceImageDataUrl: referenceImage.dataUrl,
          progress: 100,
        });
      }

      if (taskData.status === "failed" || taskData.status === "cancelled") {
        return NextResponse.json(
          { success: false, fallbackToJson: true, error: `Tripo3D generation ${taskData.status}` },
          { status: 502 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      status: "processing",
      taskId,
      studioPrompt,
      referenceImageDataUrl: referenceImage.dataUrl,
      progress: 50,
    });
  } catch (error: any) {
    console.error("POST /api/generate-3d error:", error);
    return NextResponse.json(
      {
        success: false,
        fallbackToJson: true,
        error: error?.message || "3D generation failed. Falling back to parametric JSON 3D scene.",
      },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const taskId = searchParams.get("taskId");
    const projectId = searchParams.get("projectId");

    if (!taskId) {
      return NextResponse.json({ success: false, error: "taskId query parameter is required" }, { status: 400 });
    }

    const tripoKey = process.env.TRIPO_API_KEY;
    if (!tripoKey) {
      return NextResponse.json(
        { success: false, fallbackToJson: true, error: "TRIPO_API_KEY is not configured" },
        { status: 503 }
      );
    }

    const taskData = await fetchTripoTaskStatus(tripoKey, taskId);
    const glbUrl = extractTripoGlbUrl(taskData);

    if (taskData.status === "success" && glbUrl && projectId) {
      await persistGlbUrlToProject(projectId, glbUrl);
    }

    return NextResponse.json({
      success: taskData.status !== "failed" && taskData.status !== "cancelled",
      status: taskData.status,
      progress: taskData.progress ?? (taskData.status === "success" ? 100 : 35),
      glbUrl,
      fallbackToJson: taskData.status === "failed" || taskData.status === "cancelled",
    });
  } catch (error: any) {
    console.error("GET /api/generate-3d error:", error);
    return NextResponse.json(
      { success: false, fallbackToJson: true, error: error?.message || "Failed to poll Tripo3D task" },
      { status: 500 }
    );
  }
}
