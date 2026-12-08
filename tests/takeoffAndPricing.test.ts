import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { calculateDetailedTakeoff } from "../lib/architecture/quantityTakeoffEngine";
import { getCityMaterialPrice, TAMIL_NADU_CITIES } from "../lib/architecture/marketPricingService";
import { ARCHITECTURAL_PARTS } from "../components/visual/ArchitecturalHouseWorkspace";
import { CivilBuildingModelSpec } from "../lib/types/blueprint";

describe("Architectural Takeoff, Pricing & Part 1-10 Verification", () => {
  const sampleLuxuryHouse: CivilBuildingModelSpec = {
    type: "civil",
    plotWidthFt: 20,
    plotLengthFt: 25,
    totalPlotAreaSqFt: 500,
    builtUpAreaSqFt: 935,
    floorsCount: 3,
    bedroomsCount: 2,
    bathroomsCount: 3,
    hasParking: true,
    hasTerrace: true,
    hasBalcony: true,
    architecturalStyle: "Modern Contemporary Luxury Villa",
    wallThicknessFt: 0.75,
    floorHeightFt: 10,
    orientation: "North-East Facing",
    materials: {
      exteriorWalls: "Smooth Stucco with Teak Louvers",
      roofing: "RCC Roof with Pergola",
      framing: "RCC Columns & Beams",
      glazing: "Double Glazed Low-E Glass",
      paintFinish: "Luxury Emulsion",
      flooringPrimary: "Italian Marble & Vitrified Tiles",
    },
    staircase: {
      type: "dog_legged",
      x: 12.5,
      z: 6,
      width: 6.5,
      depth: 10,
    },
    civilQuantityEstimates: [],
    cameraWalkthroughPath: [],
    regulatoryDisclaimer: "Subject to local NBC bylaws verification",
    floors: [
      {
        floorNumber: 0,
        name: "Ground Floor",
        elevationYFt: 0,
        rooms: [
          {
            id: "living_gf",
            name: "Living Room",
            type: "living",
            x: 2,
            z: 2,
            width: 14,
            depth: 14,
            height: 10,
            color: "#f8fafc",
            flooring: "Italian Marble",
            features: ["Sofa", "TV Wall"],
            windows: [{ wall: "front", width: 6, height: 5 }],
            doors: [{ wall: "front", width: 4, leadsTo: "foyer" }],
          },
          {
            id: "kitchen_gf",
            name: "Kitchen",
            type: "kitchen",
            x: 2,
            z: 16,
            width: 10,
            depth: 7,
            height: 10,
            color: "#f1f5f9",
            flooring: "Vitrified Tiles",
            features: ["Countertop", "Hob"],
            windows: [{ wall: "back", width: 4, height: 4 }],
            doors: [{ wall: "front", width: 3, leadsTo: "living_gf" }],
          },
        ],
      },
    ],
  };

  test("Quantity takeoff calculates all 18 structural items based on 3D geometry", () => {
    const takeoff = calculateDetailedTakeoff(sampleLuxuryHouse, "chennai");

    assert.equal(takeoff.city, "chennai");
    assert.equal(takeoff.cityName, "Chennai");
    assert.ok(takeoff.grandTotalTurnkeyINR > 2000000, "Turnkey cost should be > ₹20 Lakhs for 935 sq. ft.");
    assert.ok(takeoff.ratePerSqFtINR >= 2400 && takeoff.ratePerSqFtINR <= 3800, "Rate per sq ft should be between ₹2,400 - ₹3,800");

    // Check itemized materials
    assert.ok(takeoff.items.some((i) => i.materialOrWork.includes("Cement")), "Includes Cement");
    assert.ok(takeoff.items.some((i) => i.materialOrWork.includes("TMT")), "Includes TMT Steel");
    assert.ok(takeoff.items.some((i) => i.materialOrWork.includes("M-Sand")), "Includes M-Sand");
    assert.ok(takeoff.items.some((i) => i.materialOrWork.includes("AAC")), "Includes AAC Blocks");
    assert.ok(takeoff.items.some((i) => i.materialOrWork.includes("Vitrified")), "Includes Vitrified Tiles");
    assert.ok(takeoff.items.some((i) => i.materialOrWork.includes("Paint")), "Includes Paint");
    assert.ok(takeoff.items.some((i) => i.materialOrWork.includes("Mason")), "Includes Mason Labour");

    // Verify formula transparency
    takeoff.items.forEach((item) => {
      assert.ok(item.calculationMethod.length > 0, `Calculation method missing for ${item.materialOrWork}`);
      assert.ok(item.unitRateINR > 0, `Unit rate missing for ${item.materialOrWork}`);
      assert.equal(item.totalAmountINR, Math.round(item.calculatedQuantity * item.unitRateINR));
    });
  });

  test("Market pricing supports Tamil Nadu cities and user overrides", () => {
    // 1. All 8 Tamil Nadu cities supported
    assert.equal(TAMIL_NADU_CITIES.length, 8);
    assert.ok(TAMIL_NADU_CITIES.some((c) => c.id === "chennai"));
    assert.ok(TAMIL_NADU_CITIES.some((c) => c.id === "coimbatore"));
    assert.ok(TAMIL_NADU_CITIES.some((c) => c.id === "madurai"));
    assert.ok(TAMIL_NADU_CITIES.some((c) => c.id === "tiruchirappalli"));
    assert.ok(TAMIL_NADU_CITIES.some((c) => c.id === "salem"));

    // 2. City variation (Chennai vs Salem cement rate)
    const chennaiCement = getCityMaterialPrice("cement_opc53_ultratech", "chennai");
    const salemCement = getCityMaterialPrice("cement_opc53_ultratech", "salem");
    assert.ok(chennaiCement.rate >= salemCement.rate, "Chennai wholesale rate typically higher or equal due to freight/metro taxes");

    // 3. User supplier quotation override
    const override = getCityMaterialPrice("cement_opc53_ultratech", "chennai", {
      cement_opc53_ultratech: 375,
    });
    assert.equal(override.rate, 375);
    assert.equal(override.isOverridden, true);
    assert.ok(override.source.includes("Custom Supplier Quotation"));
  });

  test("Architectural Parts 1 to 10 are strictly ordered and defined", () => {
    assert.equal(ARCHITECTURAL_PARTS.length, 10);
    assert.equal(ARCHITECTURAL_PARTS[0].id, "part_1_overview");
    assert.equal(ARCHITECTURAL_PARTS[1].id, "part_2_floor_plans_2d");
    assert.equal(ARCHITECTURAL_PARTS[2].id, "part_3_floor_plan_3d");
    assert.equal(ARCHITECTURAL_PARTS[3].id, "part_4_exterior_3d");
    assert.equal(ARCHITECTURAL_PARTS[4].id, "part_5_interior_3d");
    assert.equal(ARCHITECTURAL_PARTS[5].id, "part_6_walkthrough");
    assert.equal(ARCHITECTURAL_PARTS[6].id, "part_7_structural");
    assert.equal(ARCHITECTURAL_PARTS[7].id, "part_8_materials");
    assert.equal(ARCHITECTURAL_PARTS[8].id, "part_9_quantity_takeoff");
    assert.equal(ARCHITECTURAL_PARTS[9].id, "part_10_cost_estimation");
  });
});
