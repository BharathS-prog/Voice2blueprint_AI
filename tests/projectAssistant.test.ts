import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { synthesizeBlueprint } from "../lib/ai/synthesizer";
import { applyProjectModification } from "../lib/ai/projectAssistant";

describe("Phase 4 & 5 - Intelligent Project Modification Assistant", () => {
  test("updates background color to dark blue on software branch while preserving screens", async () => {
    const bp = synthesizeBlueprint(
      "proj-soft-1",
      "MediBook Mobile",
      "Doctor appointment booking mobile app with patient records",
      "Healthcare & Biotech",
      "Production / Balanced"
    );

    const originalScreensCount =
      bp.modelSpecification?.type === "software" ? bp.modelSpecification.screens.length : 0;

    const outcome = await applyProjectModification(
      {
        projectId: "proj-soft-1",
        title: "MediBook Mobile",
        description: "Doctor appointment booking mobile app with patient records",
        domain: "Healthcare & Biotech",
        complexity: "Production / Balanced",
        branch: "software_mobile",
        blueprint: bp,
        chatHistory: [],
      },
      "Change the background to dark blue."
    );

    assert.equal(outcome.validationPassed, true);
    assert.ok(outcome.appliedOperations.length >= 1);
    assert.equal((outcome.updatedBlueprint.modelSpecification as any)?.visualConfig?.backgroundColor, "#0a192f");
    if (outcome.updatedBlueprint.modelSpecification?.type === "software") {
      assert.equal(outcome.updatedBlueprint.modelSpecification.screens.length, originalScreensCount);
    }
  });

  test("preserves background when making layout more professional", async () => {
    const bp = synthesizeBlueprint(
      "proj-biz-1",
      "ArtisanCraft Store",
      "Handmade crafts online store with tiered subscriptions",
      "E-Commerce & Digital Business",
      "MVP / Prototype"
    );
    (bp.modelSpecification as any).visualConfig = { backgroundColor: "#0a192f" };

    const outcome = await applyProjectModification(
      {
        projectId: "proj-biz-1",
        title: "ArtisanCraft Store",
        description: "Handmade crafts online store with tiered subscriptions",
        domain: "E-Commerce & Digital Business",
        complexity: "MVP / Prototype",
        branch: "business_service",
        blueprint: bp,
        chatHistory: [],
      },
      "Keep the design but make the layout more professional."
    );

    assert.equal(outcome.validationPassed, true);
    const vc = (outcome.updatedBlueprint.modelSpecification as any)?.visualConfig;
    assert.equal(vc.backgroundColor, "#0a192f");
    assert.equal(vc.themePreset, "professional");
    assert.equal(vc.layoutDensity, "comfortable");
  });

  test("changes title while preserving all other blueprint content and isolates projects", async () => {
    const bpA = synthesizeBlueprint(
      "proj-a",
      "CloudFlow Gateway",
      "Distributed FinTech payment settlement platform",
      "FinTech & Blockchain",
      "Production / Balanced"
    );
    const bpB = synthesizeBlueprint(
      "proj-b",
      "AgriSense Node",
      "Smart agriculture IoT soil moisture sensor mesh",
      "Smart Agriculture",
      "Production / Balanced"
    );

    const originalApiCountA = bpA.apiSpecs.endpoints.length;
    const outcomeA = await applyProjectModification(
      {
        projectId: "proj-a",
        title: "CloudFlow Gateway",
        description: "Distributed FinTech payment settlement platform",
        domain: "FinTech & Blockchain",
        complexity: "Production / Balanced",
        branch: "software_mobile",
        blueprint: bpA,
        chatHistory: [],
      },
      "Change the title to NovaPay Core and preserve all other content."
    );

    assert.equal(outcomeA.updatedTitle, "NovaPay Core");
    assert.equal(outcomeA.updatedBlueprint.summary.title, "NovaPay Core");
    assert.equal(outcomeA.updatedBlueprint.apiSpecs.endpoints.length, originalApiCountA);
    assert.equal(bpB.summary.title, "AgriSense Node");
  });

  test("regenerates from new requirements while preserving visualConfig and adds modificationHistory", async () => {
    const bp = synthesizeBlueprint(
      "proj-iot-1",
      "AgriSense",
      "Autonomous solar irrigation network with ESP32 sensors",
      "IoT & Embedded Hardware",
      "Production / Balanced"
    );
    (bp.modelSpecification as any).visualConfig = { backgroundColor: "#0a192f", themePreset: "professional" };

    const outcome = await applyProjectModification(
      {
        projectId: "proj-iot-1",
        title: "AgriSense",
        description: "Autonomous solar irrigation network with ESP32 sensors",
        domain: "IoT & Embedded Hardware",
        complexity: "Production / Balanced",
        branch: "iot_hardware",
        blueprint: bp,
        chatHistory: [],
      },
      "Update the previous output using these new requirements: Support LoRaWAN gateway and offline MQTT buffering"
    );

    assert.equal(outcome.regenerationStatus, "full");
    assert.equal(outcome.validationPassed, true);
    assert.equal((outcome.updatedBlueprint.modelSpecification as any)?.visualConfig?.backgroundColor, "#0a192f");
    assert.ok((outcome.updatedBlueprint.modificationHistory?.length || 0) >= 1);
  });

  test("updates database, Redis caching, API auth method, and architecture diagram", async () => {
    const bp = synthesizeBlueprint(
      "proj-web-1",
      "TeamPulse SaaS",
      "Multi-tenant SaaS application with workspace RBAC",
      "Web & Cloud Applications",
      "Production / Balanced"
    );

    const ctx = {
      projectId: "proj-web-1",
      title: "TeamPulse SaaS",
      description: "Multi-tenant SaaS application with workspace RBAC",
      domain: "Web & Cloud Applications",
      complexity: "Production / Balanced",
      branch: "software_mobile",
      blueprint: bp,
      chatHistory: [],
    };

    const r1 = await applyProjectModification(ctx, "Change the database to TimescaleDB");
    assert.equal(r1.updatedBlueprint.databaseDesign.databaseType, "TimescaleDB");
    assert.ok(r1.updatedBlueprint.architecture.diagramMermaid.includes("TimescaleDB"));

    const r2 = await applyProjectModification({ ...ctx, blueprint: r1.updatedBlueprint }, "Add Redis caching");
    assert.ok(r2.updatedBlueprint.techStack.backend.some((b) => b.name.toLowerCase().includes("redis")));
    assert.ok(r2.updatedBlueprint.architecture.diagramMermaid.includes("Redis"));

    const r3 = await applyProjectModification({ ...ctx, blueprint: r2.updatedBlueprint }, "Change the API authentication method to OAuth2");
    assert.equal(r3.updatedBlueprint.apiSpecs.authType, "OAuth2");

    const r4 = await applyProjectModification({ ...ctx, blueprint: r3.updatedBlueprint }, "Update the architecture to event-driven microservices");
    assert.ok(r4.updatedBlueprint.architecture.overview.includes("event-driven microservices"));
    assert.ok((r4.updatedBlueprint.modificationHistory?.length || 0) >= 4);
  });
});
