import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { retrieveArchitecturalGuidance } from "../lib/architecture/knowledgeEngine";
import { validateBuildingConstraints } from "../lib/architecture/constraintValidator";
import { planVisualDeliverables } from "../lib/ai/visualPlanner";
import { CivilBuildingModelSpec } from "../lib/types/blueprint";

describe("Phase 2 & 3 - Architectural Knowledge Engine & Constraint Validator", () => {
  test("retrieves verified NBC/IS architectural guidance with source metadata", async () => {
    const results = await retrieveArchitecturalGuidance("staircase bedroom minimum size");
    assert.ok(results.length > 0, "Should return architectural knowledge entries");
    for (const entry of results) {
      assert.ok(entry.source.sourceId, "Entry must cite sourceId");
      assert.ok(entry.source.lastVerifiedDate, "Entry must include lastVerifiedDate");
      assert.ok(entry.source.license, "Entry must declare license");
    }
  });

  test("validates generated civil model without hard errors", () => {
    const plan = planVisualDeliverables(
      "Modern Minimalist House",
      "Generate a modern minimalist 2-floor house with white exterior on a 30x40 plot",
      "Civil Construction & Architecture"
    );
    const civil = plan.modelSpecification as CivilBuildingModelSpec;
    const validation = validateBuildingConstraints(civil);

    assert.equal(validation.isValid, true, "Generated civil model should have zero hard structural conflicts");
    assert.ok(validation.checkedFloors >= 2, "Should validate multiple floors");
    assert.ok(validation.checkedRooms > 0, "Should validate rooms");
    assert.ok(validation.appliedStandards.length >= 2, "Should report applied standards");
  });

  test("detects invalid room dimensions and elevation order conflicts", () => {
    const badModel = {
      type: "civil",
      plotWidthFt: 20,
      plotLengthFt: 25,
      floors: [
        {
          floorNumber: 0,
          name: "Ground Floor",
          elevationYFt: 10,
          rooms: [
            { id: "r1", name: "Broken Room", type: "living", x: 0, z: 0, width: -5, depth: 10 },
          ],
        },
        {
          floorNumber: 1,
          name: "First Floor",
          elevationYFt: 5,
          rooms: [],
        },
      ],
    } as unknown as CivilBuildingModelSpec;

    const validation = validateBuildingConstraints(badModel);
    assert.equal(validation.isValid, false);
    assert.ok(validation.conflicts.some((c) => c.code === "INVALID_ROOM_DIMENSIONS"));
    assert.ok(validation.conflicts.some((c) => c.code === "ELEVATION_ORDER"));
  });
});
