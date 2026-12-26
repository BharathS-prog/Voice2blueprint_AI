import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { chatWithProjectArchitect } from "@/lib/ai/provider";
import { applyProjectModification } from "@/lib/ai/projectAssistant";
import { CompleteBlueprint } from "@/lib/types/blueprint";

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
    const parsedModHistory = latest.modificationHistory ? JSON.parse(latest.modificationHistory) : [];

    const parsedBlueprint: CompleteBlueprint = {
      projectId: project.id,
      version: latest.version,
      summary: JSON.parse(latest.summary),
      requirements: JSON.parse(latest.requirements),
      techStack: JSON.parse(latest.techStack),
      architecture: JSON.parse(latest.architecture),
      databaseDesign: JSON.parse(latest.databaseDesign),
      apiSpecs: JSON.parse(latest.apiSpecs),
      workflows: JSON.parse(latest.workflows),
      aiMlPipeline: latest.aiMlPipeline ? JSON.parse(latest.aiMlPipeline) : undefined,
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
      modificationHistory: parsedModHistory,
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

    const history = project.chats.reverse().map((c) => ({
      role: c.role as "user" | "assistant" | "system",
      content: c.content,
    }));

    const branch = parsedVisualPlan?.projectCategory || parsedModel?.type || project.domain;

    // Evaluate structured project modification operations
    const outcome = await applyProjectModification(
      {
        projectId: project.id,
        title: project.title,
        description: project.description,
        domain: project.domain,
        complexity: project.complexity,
        branch,
        blueprint: parsedBlueprint,
        chatHistory: history,
      },
      message.trim()
    );

    const hasAppliedOps = outcome.appliedOperations.length > 0 && outcome.validationPassed;
    let newVersion = latest.version;

    if (hasAppliedOps) {
      newVersion = project.currentVersion + 1;
      outcome.updatedBlueprint.version = newVersion;

      await prisma.blueprintVersion.create({
        data: {
          projectId: project.id,
          version: newVersion,
          summary: JSON.stringify(outcome.updatedBlueprint.summary),
          requirements: JSON.stringify(outcome.updatedBlueprint.requirements),
          techStack: JSON.stringify(outcome.updatedBlueprint.techStack),
          architecture: JSON.stringify(outcome.updatedBlueprint.architecture),
          databaseDesign: JSON.stringify(outcome.updatedBlueprint.databaseDesign),
          apiSpecs: JSON.stringify(outcome.updatedBlueprint.apiSpecs),
          workflows: JSON.stringify(outcome.updatedBlueprint.workflows),
          aiMlPipeline: outcome.updatedBlueprint.aiMlPipeline
            ? JSON.stringify(outcome.updatedBlueprint.aiMlPipeline)
            : null,
          feasibility: JSON.stringify(outcome.updatedBlueprint.feasibility),
          costEstimation: JSON.stringify(outcome.updatedBlueprint.costEstimation),
          roadmap: JSON.stringify(outcome.updatedBlueprint.roadmap),
          codeScaffold: JSON.stringify(outcome.updatedBlueprint.codeScaffold),
          gapsAndRisks: JSON.stringify(outcome.updatedBlueprint.gapsAndRisks || []),
          alternativeArchitectures: JSON.stringify(outcome.updatedBlueprint.alternativeArchitectures || []),
          visualPlan: outcome.updatedBlueprint.visualPlan
            ? JSON.stringify(outcome.updatedBlueprint.visualPlan)
            : latest.visualPlan,
          visualModelSpec: outcome.updatedBlueprint.modelSpecification
            ? JSON.stringify(outcome.updatedBlueprint.modelSpecification)
            : latest.visualModelSpec,
          visualDeliverables: outcome.updatedBlueprint.visualDeliverables
            ? JSON.stringify(outcome.updatedBlueprint.visualDeliverables)
            : latest.visualDeliverables,
          modificationHistory: JSON.stringify(outcome.updatedBlueprint.modificationHistory || []),
          notes: `AI Assistant v${newVersion}: ${outcome.appliedChanges.join("; ")}`,
        },
      });

      await prisma.project.update({
        where: { id: project.id },
        data: {
          title: outcome.updatedTitle,
          description: outcome.updatedDescription,
          currentVersion: newVersion,
          updatedAt: new Date(),
        },
      });
    }

    let responseText = "";
    if (hasAppliedOps) {
      responseText = `${outcome.explanation}\n\n**Applied Project Updates (Saved as Version ${newVersion}):**\n${outcome.appliedChanges.map((d) => `• ${d}`).join("\n")}`;
      if (outcome.failedOperations.length > 0) {
        responseText += `\n\n**Skipped / Failed Operations:**\n${outcome.failedOperations.map((f) => `• ${f}`).join("\n")}`;
      }
    } else if (outcome.failedOperations.length > 0) {
      responseText = outcome.explanation;
    } else {
      responseText = await chatWithProjectArchitect(
        parsedBlueprint,
        history,
        message.trim()
      );
    }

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
      modified: hasAppliedOps,
      version: newVersion,
      updatedProjectTitle: outcome.updatedTitle,
      updatedBlueprint: hasAppliedOps ? outcome.updatedBlueprint : null,
      updatedModel: hasAppliedOps ? outcome.updatedBlueprint.modelSpecification : null,
      appliedChanges: outcome.appliedChanges,
      failedOperations: outcome.failedOperations,
      validationPassed: outcome.validationPassed,
      regenerationStatus: outcome.regenerationStatus,
    });
  } catch (error: any) {
    console.error("POST /api/projects/[id]/chat error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to process chat" },
      { status: 500 }
    );
  }
}
