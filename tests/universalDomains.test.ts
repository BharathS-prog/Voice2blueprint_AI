import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { synthesizeBlueprint } from "../lib/ai/synthesizer";
import {
  UNIVERSAL_BLUEPRINT_SECTIONS,
  validateUniversalBlueprint,
} from "../lib/blueprint/universalSchema";

describe("Standardized 7-Section Blueprint & Strict Domain Isolation", () => {
  test("enforces exact 7 universal sections in exact order", () => {
    assert.deepEqual(
      UNIVERSAL_BLUEPRINT_SECTIONS.map((s) => `${s.order}. ${s.label}`),
      [
        "1. Architecture",
        "2. Database & SQL",
        "3. API Specs",
        "4. Workflows",
        "5. Feasibility & Cost",
        "6. Roadmap",
        "7. Starter Code",
      ]
    );
  });

  const domainCases = [
    {
      domain: "Smart Agriculture",
      title: "AgriGreenhouse Monitor",
      description:
        "Greenhouse building crop monitoring with soil moisture sensors, automated irrigation, and weather intelligence",
      expectedTable: "crop_field_zones",
      forbiddenTerms: ["patient_profiles", "ledger_transactions", "rcc footing", "room_schedule"],
    },
    {
      domain: "Healthcare & Biotech",
      title: "MediCare Triage AI",
      description:
        "Patient clinical workflows, privacy-aware EHR records, and medical diagnostic decision support",
      expectedTable: "patient_profiles",
      forbiddenTerms: ["soil_moisture_readings", "ledger_transactions", "rcc footing", "room_schedule"],
    },
    {
      domain: "FinTech & Blockchain",
      title: "PayGuard Settlement",
      description:
        "High-throughput payment transactions, financial analytics, fraud detection, and multi-currency ledger",
      expectedTable: "wallet_accounts",
      forbiddenTerms: ["soil_moisture_readings", "patient_profiles", "rcc footing", "room_schedule"],
    },
    {
      domain: "Artificial Intelligence & ML",
      title: "VisionOps Pipeline",
      description:
        "Dataset curation, neural model training, evaluation benchmarks, and low-latency inference deployment",
      expectedTable: "inference_jobs",
      forbiddenTerms: ["soil_moisture_readings", "patient_profiles", "rcc footing", "room_schedule"],
    },
    {
      domain: "Web & Cloud Applications",
      title: "CloudDesk Portal",
      description:
        "Multi-tenant web application with React frontend, authenticated REST APIs, and cloud deployment",
      expectedTable: "users",
      forbiddenTerms: ["soil_moisture_readings", "patient_profiles", "rcc footing", "room_schedule"],
    },
    {
      domain: "IoT & Embedded Hardware",
      title: "HomeEdge Sensor Hub",
      description:
        "Smart home ESP32 sensor devices, firmware OTA updates, MQTT protocol, and telemetry pipelines",
      expectedTable: "sensor_telemetry_streams",
      forbiddenTerms: ["patient_profiles", "ledger_transactions", "rcc footing", "room_schedule"],
    },
  ];

  for (const tc of domainCases) {
    test(`generates valid, isolated 7-section blueprint for ${tc.domain}`, () => {
      const bp = synthesizeBlueprint(
        `test-${tc.domain.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
        tc.title,
        tc.description,
        tc.domain,
        "Production / Balanced",
        12
      );

      const audit = validateUniversalBlueprint(bp, tc.domain);
      assert.equal(
        audit.valid,
        true,
        `Audit failed for ${tc.domain}: missing=${audit.missingSections.join(",")}; leaks=${audit.domainLeaks.join(",")}; consistency=${audit.consistencyIssues.join(",")}`
      );

      const sqlLower = bp.databaseDesign.sqlSchema.toLowerCase();
      assert.ok(
        sqlLower.includes(tc.expectedTable),
        `${tc.domain} SQL should include "${tc.expectedTable}"`
      );

      const allText = JSON.stringify({
        architecture: bp.architecture,
        databaseDesign: bp.databaseDesign,
        apiSpecs: bp.apiSpecs,
        workflows: bp.workflows,
        codeScaffold: bp.codeScaffold,
      }).toLowerCase();

      for (const forbidden of tc.forbiddenTerms) {
        assert.equal(
          allText.includes(forbidden),
          false,
          `${tc.domain} must not contain "${forbidden}"`
        );
      }
    });
  }
});
