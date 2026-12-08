import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { chatWithProjectArchitect } from "@/lib/ai/provider";
import { applyModelModification } from "@/lib/ai/architectModifier";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { message } = body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json(
        { success: false, error: "Valid message string is required" },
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
        chats: {
          orderBy: { createdAt: "desc" },
          take: 10,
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
    const parsedModel = latest.visualModelSpec ? JSON.parse(latest.visualModelSpec) : null;
    const parsedVisualPlan = latest.visualPlan ? JSON.parse(latest.visualPlan) : null;
    const parsedDeliverables = latest.visualDeliverables ? JSON.parse(latest.visualDeliverables) : [];

    const parsedBlueprint = {
      projectId: project.id,
      version: latest.version,
      summary: JSON.parse(latest.summary),
      requirements: JSON.parse(latest.requirements),
      techStack: JSON.parse(latest.techStack),
      architecture: JSON.parse(latest.architecture),
      databaseDesign: JSON.parse(latest.databaseDesign),
      apiSpecs: JSON.parse(latest.apiSpecs),
      workflows: JSON.parse(latest.workflows),
      aiMlPipeline: latest.aiMlPipeline ? JSON.parse(latest.aiMlPipeline) : null,
      feasibility: JSON.parse(latest.feasibility),
      costEstimation: JSON.parse(latest.costEstimation),
      roadmap: JSON.parse(latest.roadmap),
      codeScaffold: JSON.parse(latest.codeScaffold),
      gapsAndRisks: latest.gapsAndRisks ? JSON.parse(latest.gapsAndRisks) : [],
      alternativeArchitectures: latest.alternativeArchitectures
        ? JSON.parse(latest.alternativeArchitectures)
        : [],
      visualPlan: parsedVisualPlan,
      modelSpecification: parsedModel,
      visualDeliverables: parsedDeliverables,
      createdAt: latest.createdAt.toISOString(),
    };

    // Store user message
    await prisma.projectChatMessage.create({
      data: {
        projectId: project.id,
        role: "user",
        content: message.trim(),
      },
    });

    // Check if the user message is an architectural modification instruction
    let updatedModel = null;
    let modificationDetails: string[] = [];

    const lowerMsg = message.toLowerCase().trim();
    const isModificationCommand =
      parsedModel &&
      (lowerMsg.includes("move") ||
        lowerMsg.includes("add") ||
        lowerMsg.includes("make") ||
        lowerMsg.includes("expand") ||
        lowerMsg.includes("change") ||
        lowerMsg.includes("style") ||
        lowerMsg.includes("luxury") ||
        lowerMsg.includes("reduce") ||
        lowerMsg.includes("bedroom") ||
        lowerMsg.includes("balcony") ||
        lowerMsg.includes("kitchen"));

    if (isModificationCommand) {
      try {
        const modRes = applyModelModification(parsedModel, message.trim());
        if (modRes.appliedChanges.length > 0) {
          updatedModel = modRes.updatedModel;
          modificationDetails = modRes.appliedChanges;

          // Save updated model spec to database
          await prisma.blueprintVersion.update({
            where: { id: latest.id },
            data: {
              visualModelSpec: JSON.stringify(updatedModel),
            },
          });
          parsedBlueprint.modelSpecification = updatedModel;
        }
      } catch (modErr) {
        console.warn("Could not apply automated model modification:", modErr);
      }
    }

    // Generate answer using context-aware architect
    const history = project.chats.reverse().map((c) => ({
      role: c.role as "user" | "assistant" | "system",
      content: c.content,
    }));

    let responseText = await chatWithProjectArchitect(
      parsedBlueprint,
      history,
      message.trim()
    );

    if (modificationDetails.length > 0) {
      responseText = `${responseText}\n\n**Architectural Modifications Applied to 3D Model:**\n${modificationDetails.map((d) => `• ${d}`).join("\n")}`;
    }

    // Store assistant message
    const savedAssistantMessage = await prisma.projectChatMessage.create({
      data: {
        projectId: project.id,
        role: "assistant",
        content: responseText,
      },
    });

    return NextResponse.json({
      success: true,
      message: savedAssistantMessage,
      updatedModel,
      appliedChanges: modificationDetails,
    });
  } catch (error: any) {
    console.error("POST /api/projects/[id]/chat error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to process chat" },
      { status: 500 }
    );
  }
}
