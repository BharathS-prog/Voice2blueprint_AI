import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { synthesizeBlueprint } from "../lib/ai/synthesizer";
import { chatWithProjectArchitect } from "../lib/ai/provider";

describe("Voice2Blueprint AI Synthesis Engine", () => {
  test("generates all 12 stages for an IoT project idea", () => {
    const blueprint = synthesizeBlueprint(
      "test-iot-1",
      "AgriSense Mesh",
      "An automated solar-powered irrigation network monitoring soil moisture with ESP32 sensors and triggering solenoid valves",
      "Smart Agriculture",
      "Production / Balanced",
      12
    );

    // 1. Summary
    assert.ok(blueprint.summary.title.includes("AgriSense Mesh"));
    assert.ok(blueprint.summary.executiveSummary.length > 50);
    assert.ok(blueprint.summary.coreObjectives.length >= 3);

    // 2. Requirements
    assert.ok(blueprint.requirements.functional.length >= 5);
    assert.ok(blueprint.requirements.nonFunctional.length >= 3);
    assert.ok(blueprint.requirements.functional.some((f) => f.id === "FR-001"));

    // 3. Tech Stack
    assert.ok(blueprint.techStack.frontend.length >= 1);
    assert.ok(blueprint.techStack.backend.length >= 1);
    assert.ok(blueprint.techStack.database.length >= 1);
    assert.ok(
      blueprint.techStack.architectureStyle.includes("MQTT") ||
        blueprint.techStack.architectureStyle.includes("Hybrid") ||
        blueprint.techStack.architectureStyle.includes("Monolith")
    );

    // 4. Architecture
    assert.ok(blueprint.architecture.diagramMermaid.includes("graph"));
    assert.ok(blueprint.architecture.components.length >= 4);

    // 5. Database Design
    assert.ok(blueprint.databaseDesign.sqlSchema.includes("CREATE TABLE"));
    assert.ok(blueprint.databaseDesign.diagramMermaid.includes("erDiagram"));
    assert.ok(blueprint.databaseDesign.indexRecommendations.length >= 1);

    // 6. API Specs
    assert.ok(blueprint.apiSpecs.endpoints.length >= 3);
    assert.ok(blueprint.apiSpecs.endpoints.some((e) => e.method === "POST"));

    // 7. Workflows
    assert.ok(blueprint.workflows.diagramMermaid.includes("flowchart"));
    assert.ok(blueprint.workflows.workflows.length >= 2);

    // 8. AI / ML Pipeline
    assert.ok(blueprint.aiMlPipeline !== undefined);
    assert.ok(blueprint.aiMlPipeline.recommendedModels.length >= 1);

    // 9. Feasibility
    assert.ok(blueprint.feasibility.overallScore >= 70);
    assert.ok(blueprint.feasibility.majorRisks.length >= 2);

    // 10. Cost Estimation
    assert.ok(blueprint.costEstimation.estimatedDevWeeks === 12);
    assert.ok(blueprint.costEstimation.infrastructureCostMonthly.length >= 3);

    // 11. Roadmap
    assert.ok(blueprint.roadmap.phases.length >= 4);
    assert.ok(blueprint.roadmap.totalWeeks === 12);

    // 12. Code Scaffold
    assert.ok(blueprint.codeScaffold.fileTree.includes("package.json"));
    assert.ok(blueprint.codeScaffold.starterFiles.length >= 2);
  });

  test("generates healthcare blueprint with clinical security constraints", () => {
    const blueprint = synthesizeBlueprint(
      "test-health-1",
      "NeuroPulse ECG",
      "Clinical edge AI analyzing 12-lead ECG signals to detect arrhythmia under 200 milliseconds and alert cardiologists",
      "Healthcare & Biotech",
      "Enterprise / High-Scale"
    );

    assert.ok(
      blueprint.architecture.overview.toLowerCase().includes("zero-trust") ||
        blueprint.techStack.architectureStyle.toLowerCase().includes("zero-trust")
    );
    assert.ok(
      blueprint.feasibility.majorRisks.some(
        (r) =>
          r.risk.toLowerCase().includes("privacy") ||
          r.mitigation.toLowerCase().includes("encryption")
      )
    );
  });

  test("generates authentic architectural blueprint for Luxury G+2 Residential House", () => {
    const blueprint = synthesizeBlueprint(
      "test-civil-1",
      "Luxury G+2 Residential House",
      "Luxury G+2 residential house on a 500 sq. ft. plot (20ft x 25ft) with Ground, First, Second, and Terrace floors.",
      "Civil Engineering & Architecture",
      "Production / Balanced"
    );

    // 1. Summary
    assert.ok(blueprint.summary.title.includes("Luxury G+2 Residential House"));
    assert.ok(blueprint.summary.executiveSummary.toLowerCase().includes("architectural") || blueprint.summary.executiveSummary.toLowerCase().includes("villa"));

    // 2. Requirements
    assert.ok(blueprint.requirements.functional.some((f) => f.title.toLowerCase().includes("spatial") || f.category.toLowerCase().includes("spatial")));
    assert.ok(blueprint.requirements.functional.some((f) => f.title.toLowerCase().includes("seismic") || f.category.toLowerCase().includes("structural")));

    // 3. Database Design / BoQ
    assert.ok(blueprint.databaseDesign.sqlSchema.includes("room_schedule"));
    assert.ok(blueprint.databaseDesign.sqlSchema.includes("door_window_schedule"));
    assert.ok(blueprint.databaseDesign.sqlSchema.includes("civil_bill_of_quantities"));

    // 4. API Specs / Smart Home BMS
    assert.ok(blueprint.apiSpecs.endpoints.some((e) => e.path.includes("smart-home")));

    // 5. Workflows
    assert.ok(blueprint.workflows.diagramMermaid.includes("Excavation") || blueprint.workflows.diagramMermaid.includes("Superstructure"));
  });

  test("chatWithProjectArchitect provides authentic architectural consultation for civil projects", async () => {
    const blueprint = synthesizeBlueprint(
      "test-civil-chat",
      "Luxury G+2 Residential House",
      "Luxury G+2 residential house on a 500 sq. ft. plot (20ft x 25ft) with Ground, First, Second, and Terrace floors.",
      "Civil Engineering & Architecture",
      "Production / Balanced"
    );

    // 1. Structure question
    const structAnswer = await chatWithProjectArchitect(blueprint, [], "What is the structural foundation and column specification?");
    assert.ok(structAnswer.toLowerCase().includes("footing") || structAnswer.toLowerCase().includes("rcc"));
    assert.ok(!structAnswer.toLowerCase().includes("database"));

    // 2. Cost question
    const costAnswer = await chatWithProjectArchitect(blueprint, [], "What is the approximate construction cost?");
    assert.ok(costAnswer.toLowerCase().includes("sq. ft") || costAnswer.includes("$") || costAnswer.includes("₹"));

    // 3. Layout question
    const layoutAnswer = await chatWithProjectArchitect(blueprint, [], "Tell me about the room layout across floors");
    assert.ok(layoutAnswer.toLowerCase().includes("ground floor") || layoutAnswer.toLowerCase().includes("terrace"));
  });
});
