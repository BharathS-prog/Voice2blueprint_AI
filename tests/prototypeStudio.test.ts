import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { synthesizeBlueprint } from "../lib/ai/synthesizer";
import { buildPrototypeSceneSpec, PrototypeSceneSpecSchema } from "../lib/prototype/sceneSpec";
import {
  createInitialSimulationState,
  evaluateDemoTimelineAtSecond,
  stepSimulation,
} from "../lib/prototype/simulationEngine";
import { isValidGlbBuffer } from "../lib/prototype/tripoService";

describe("Gate 2-4 - PrototypeSceneSpec, Simulation Engine & GLB Validator", () => {
  test("builds valid PrototypeSceneSpec for Smart Agriculture from blueprint", () => {
    const bp = synthesizeBlueprint(
      "proto-ag-1",
      "AgriFlow Autonomous Irrigation",
      "ESP32 sensor network, LoRaWAN gateway, MQTT broker, soil moisture sensors, automated irrigation valves, TimescaleDB",
      "Smart Agriculture",
      "Production / Balanced"
    );

    const spec = buildPrototypeSceneSpec({
      projectId: "proto-ag-1",
      blueprintVersionId: "ver-1",
      title: "AgriFlow Autonomous Irrigation",
      domain: "Smart Agriculture",
      blueprint: bp,
    });

    assert.equal(PrototypeSceneSpecSchema.safeParse(spec).success, true);
    assert.equal(spec.projectType, "smart_agriculture");
    assert.ok(spec.components.some((c) => c.id === "esp32_controller"));
    assert.ok(spec.components.some((c) => c.id === "solenoid_valve"));
    assert.ok(spec.components.some((c) => c.id === "water_pump"));
    assert.equal(spec.videoConfig.scenes.length, 7);
  });

  test("auto irrigation triggers when moisture drops below threshold and stops when recovered", () => {
    const bp = synthesizeBlueprint(
      "proto-ag-2",
      "AgriFlow",
      "Soil moisture irrigation",
      "Smart Agriculture",
      "Production / Balanced"
    );
    const spec = buildPrototypeSceneSpec({
      projectId: "proto-ag-2",
      blueprintVersionId: "ver-1",
      title: "AgriFlow",
      domain: "Smart Agriculture",
      blueprint: bp,
    });

    let sim = createInitialSimulationState({
      ...spec.simulationConfig,
      soilMoisturePct: 30,
      moistureThresholdPct: 35,
      mode: "auto",
    });

    sim = stepSimulation(sim);
    assert.equal(sim.valveOpen, true);
    assert.equal(sim.pumpActive, true);
    assert.equal(sim.waterFlowActive, true);
    assert.ok(sim.soilMoisturePct > 30);

    // Advance until moisture exceeds threshold + 6% (41%)
    for (let i = 0; i < 10; i++) {
      sim = stepSimulation(sim);
    }
    assert.equal(sim.valveOpen, false);
    assert.equal(sim.pumpActive, false);
  });

  test("Remotion deterministic timeline triggers irrigation mid-demo", () => {
    const bp = synthesizeBlueprint("proto-ag-3", "AgriFlow", "Soil moisture", "Smart Agriculture", "Production / Balanced");
    const spec = buildPrototypeSceneSpec({
      projectId: "proto-ag-3",
      blueprintVersionId: "ver-1",
      title: "AgriFlow",
      domain: "Smart Agriculture",
      blueprint: bp,
    });

    const t0 = evaluateDemoTimelineAtSecond(spec.simulationConfig, 0);
    const t25 = evaluateDemoTimelineAtSecond(spec.simulationConfig, 25);
    assert.equal(t0.pumpActive, false);
    assert.equal(t25.pumpActive, true);
    assert.equal(t25.valveOpen, true);
  });

  test("validates glTF binary magic header", () => {
    assert.equal(isValidGlbBuffer(Buffer.from("glTF\x02\x00\x00\x00\x10\x00\x00\x00")), true);
    assert.equal(isValidGlbBuffer(Buffer.from("<html>not a glb</html>")), false);
  });
});
