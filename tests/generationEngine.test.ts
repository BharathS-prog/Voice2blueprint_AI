import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { synthesizeBlueprint } from "../lib/ai/synthesizer";
import { generateProjectBlueprint } from "../lib/ai/provider";
import {
  CompleteBlueprintOutputSchema,
  validateMermaidSyntax,
} from "../lib/validation/blueprintOutputSchema";

describe("Phase 1 & 2 - Core Blueprint Generation Engine Verification", () => {
  test("validates all 6 domains against CompleteBlueprintOutputSchema and ensures distinct diagrams & costs", () => {
    const specs = [
      {
        domain: "Smart Agriculture",
        title: "AgriFlow Autonomous Irrigation",
        desc: "Autonomous soil moisture irrigation and crop monitoring with solar ESP32 nodes and weather intelligence",
      },
      {
        domain: "Healthcare & Biotech",
        title: "CardioGuard ECG",
        desc: "Real-time cardiac arrhythmia detection from 12-lead ECG telemetry with cardiologist alerts",
      },
      {
        domain: "FinTech & Blockchain",
        title: "SentinelPay Fraud Monitor",
        desc: "Real-time fraud detection and transaction monitoring with double-entry ledger",
      },
      {
        domain: "Artificial Intelligence & ML",
        title: "DocuMind Intelligence",
        desc: "Document intelligence platform with OCR chunking, pgvector RAG, and evaluation benchmarks",
      },
      {
        domain: "Web & Cloud Applications",
        title: "TeamPulse SaaS",
        desc: "Multi-tenant SaaS application with workspace RBAC, audit logs, and subscription billing",
      },
      {
        domain: "IoT & Embedded Hardware",
        title: "PlantPulse Monitor",
        desc: "Industrial equipment monitoring with vibration sensors, MQTT broker, and predictive maintenance",
      },
    ];

    const archSet = new Set<string>();
    const erSet = new Set<string>();
    const wfSet = new Set<string>();
    const costSet = new Set<string>();

    for (const s of specs) {
      const bp = synthesizeBlueprint(
        `gen-${s.domain.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
        s.title,
        s.desc,
        s.domain,
        "Production / Balanced",
        12
      );

      const parsed = CompleteBlueprintOutputSchema.safeParse(bp);
      assert.equal(
        parsed.success,
        true,
        `Schema validation failed for ${s.domain}: ${!parsed.success ? JSON.stringify(parsed.error.issues.slice(0, 3)) : ""}`
      );

      assert.equal(validateMermaidSyntax(bp.architecture.diagramMermaid, "graph").valid, true);
      assert.equal(validateMermaidSyntax(bp.databaseDesign.diagramMermaid, "erDiagram").valid, true);
      assert.equal(validateMermaidSyntax(bp.workflows.diagramMermaid, "flowchart").valid, true);

      archSet.add(bp.architecture.diagramMermaid);
      erSet.add(bp.databaseDesign.diagramMermaid);
      wfSet.add(bp.workflows.diagramMermaid);
      costSet.add(bp.costEstimation.totalEstimatedMonthlyCloud);
    }

    assert.equal(archSet.size, 6, "All 6 domains must produce distinct architecture diagrams");
    assert.equal(erSet.size, 6, "All 6 domains must produce distinct ER diagrams");
    assert.equal(wfSet.size, 6, "All 6 domains must produce distinct workflow diagrams");
    assert.equal(costSet.size, 6, "All 6 domains must produce distinct cost estimations");
  });

  test("produces substantially different outputs for two different projects in the same domain", () => {
    const finFraud = synthesizeBlueprint(
      "fin-1",
      "FraudShield Monitor",
      "Real-time payment fraud detection and AML transaction monitoring",
      "FinTech & Blockchain",
      "Production / Balanced",
      12
    );
    const finEscrow = synthesizeBlueprint(
      "fin-2",
      "ChainEscrow Vault",
      "Peer-to-peer blockchain crypto escrow settlement and smart contract release",
      "FinTech & Blockchain",
      "Production / Balanced",
      12
    );

    assert.notEqual(finFraud.databaseDesign.sqlSchema, finEscrow.databaseDesign.sqlSchema);
    assert.ok(finFraud.databaseDesign.sqlSchema.includes("fraud_risk_events"));
    assert.ok(finEscrow.databaseDesign.sqlSchema.includes("escrow_settlements"));
    assert.notEqual(finFraud.architecture.diagramMermaid, finEscrow.architecture.diagramMermaid);

    const agIrrig = synthesizeBlueprint(
      "ag-1",
      "SolarDrip",
      "Autonomous soil moisture irrigation with solenoid valves",
      "Smart Agriculture",
      "Production / Balanced",
      12
    );
    const agDrone = synthesizeBlueprint(
      "ag-2",
      "SkyCrop NDVI",
      "Multispectral drone aerial imaging and NDVI crop stress mapping",
      "Smart Agriculture",
      "Production / Balanced",
      12
    );

    assert.notEqual(agIrrig.databaseDesign.sqlSchema, agDrone.databaseDesign.sqlSchema);
    assert.ok(agIrrig.databaseDesign.sqlSchema.includes("irrigation_valve_events"));
    assert.ok(agDrone.databaseDesign.sqlSchema.includes("ndvi_aerial_scans"));
    assert.notEqual(agIrrig.workflows.diagramMermaid, agDrone.workflows.diagramMermaid);
  });

  test("reports Gemini provider failures explicitly instead of hiding behind silent fallback", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    const prevFetch = globalThis.fetch;
    process.env.GEMINI_API_KEY = "test-invalid-key";
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: { message: "Rate limit" } }), {
        status: 429,
        headers: { "Content-Type": "application/json" },
      })) as any;

    try {
      const result = await generateProjectBlueprint({
        projectId: "test-fail-1",
        title: "DocuMind AI",
        description: "Document intelligence platform with OCR and RAG",
        domain: "Artificial Intelligence & ML",
        complexity: "Production / Balanced",
        mode: "ai",
      });

      assert.equal(result.metadata.isFallback, true);
      assert.ok(result.metadata.fallbackReason?.includes("429"), "Must expose HTTP 429 failure reason");
      assert.ok(result.metadata.note.includes("failed"));
      assert.equal(CompleteBlueprintOutputSchema.safeParse(result.blueprint).success, true);
    } finally {
      globalThis.fetch = prevFetch;
      if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevKey;
    }
  });
});
