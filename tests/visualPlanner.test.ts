import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { planVisualDeliverables } from "../lib/ai/visualPlanner";
import { applyModelModification } from "../lib/ai/architectModifier";
import { CivilBuildingModelSpec, IoTPrototypeModelSpec, SoftwarePrototypeModelSpec, IndustrialLayoutModelSpec, BusinessConceptModelSpec } from "../lib/types/blueprint";

describe("Dynamic Visual Planning & Civil Visualization Suite", () => {
  // TEST A: CIVIL CONSTRUCTION
  test("TEST A - Civil Construction: Modern two-floor house on 1200 sq. ft plot", () => {
    const inputPrompt = "I want a modern two-floor house on a 1200 sq. ft. plot, with parking, a living room, kitchen, three bedrooms, two bathrooms, and a terrace.";
    const { visualPlan, modelSpecification, visualDeliverables } = planVisualDeliverables(
      "Modern Eco Villa",
      inputPrompt,
      "Construction & Architecture"
    );

    // 1. Classification
    assert.strictEqual(visualPlan.projectCategory, "civil_construction");
    assert.strictEqual(modelSpecification.type, "civil");

    const civil = modelSpecification as CivilBuildingModelSpec;

    // 2. Extracted Requirements & Dimensions
    assert.strictEqual(civil.totalPlotAreaSqFt, 1200);
    assert.strictEqual(civil.plotWidthFt, 30);
    assert.strictEqual(civil.plotLengthFt, 40);
    assert.strictEqual(civil.floorsCount, 2);
    assert.ok(civil.bedroomsCount >= 3);
    assert.ok(civil.bathroomsCount >= 2);
    assert.strictEqual(civil.hasParking, true);
    assert.strictEqual(civil.hasTerrace, true);

    // 3. Multi-floor Coordinated Slabs and Rooms
    assert.strictEqual(civil.floors.length, 2);
    const gf = civil.floors[0];
    const ff = civil.floors[1];

    assert.ok(gf.rooms.some((r) => r.type === "living"));
    assert.ok(gf.rooms.some((r) => r.type === "kitchen"));
    assert.ok(gf.rooms.some((r) => r.type === "parking"));
    assert.ok(ff.rooms.some((r) => r.type === "bedroom"));
    assert.ok(ff.rooms.some((r) => r.type === "terrace" || r.type === "balcony"));

    // 4. Civil Quantity Survey
    assert.ok(civil.civilQuantityEstimates.length >= 4);
    assert.ok(civil.civilQuantityEstimates.some((q) => q.material.includes("Steel")));
    assert.ok(civil.civilQuantityEstimates.some((q) => q.material.includes("Cement")));

    // 5. Walkthrough Camera Path
    assert.ok(civil.cameraWalkthroughPath.length >= 5);

    // 6. Regulatory Disclaimer
    assert.ok(civil.regulatoryDisclaimer.includes("licensed local architect"));

    // 7. Architectural Modification Test
    const modResult1 = applyModelModification(civil, "Add one more bedroom");
    const updatedCivil1 = modResult1.updatedModel as CivilBuildingModelSpec;
    assert.strictEqual(updatedCivil1.bedroomsCount, civil.bedroomsCount + 1);

    const modResult2 = applyModelModification(updatedCivil1, "Make the kitchen larger");
    const updatedCivil2 = modResult2.updatedModel as CivilBuildingModelSpec;
    const expandedKitchen = updatedCivil2.floors[0].rooms.find((r) => r.type === "kitchen");
    assert.ok(expandedKitchen && expandedKitchen.width > 14);

    const modResult3 = applyModelModification(updatedCivil2, "Add parking for two cars");
    const updatedCivil3 = modResult3.updatedModel as CivilBuildingModelSpec;
    const twinParking = updatedCivil3.floors[0].rooms.find((r) => r.type === "parking");
    assert.ok(twinParking && twinParking.width >= 18);
  });

  // TEST A2: LUXURY G+2 HOUSE (500 SQ. FT. PLOT - 20x25 FT)
  test("TEST A2 - Luxury G+2 Residential House on 500 sq. ft. plot (20ft x 25ft)", () => {
    const prompt = "Project: Luxury G+2 Residential House on a 500 sq. ft. plot (20ft x 25ft). Floors: Ground + First + Second with rooftop terrace.";
    const { visualPlan, modelSpecification } = planVisualDeliverables(
      "Luxury G+2 Villa",
      prompt,
      "Civil Engineering & Architecture"
    );

    assert.strictEqual(visualPlan.projectCategory, "civil_construction");
    assert.strictEqual(modelSpecification.type, "civil");

    const civil = modelSpecification as CivilBuildingModelSpec;
    assert.strictEqual(civil.totalPlotAreaSqFt, 500);
    assert.strictEqual(civil.plotWidthFt, 20);
    assert.strictEqual(civil.plotLengthFt, 25);
    assert.strictEqual(civil.floorsCount, 3);

    // 4 levels: Ground, First, Second, Terrace
    assert.strictEqual(civil.floors.length, 4);
    assert.strictEqual(civil.floors[0].name, "Ground Floor");
    assert.strictEqual(civil.floors[1].name, "First Floor");
    assert.strictEqual(civil.floors[2].name, "Second Floor");
    assert.strictEqual(civil.floors[3].name, "Terrace Floor");

    // Check key rooms
    const gf = civil.floors[0];
    assert.ok(gf.rooms.some((r) => r.type === "living"));
    assert.ok(gf.rooms.some((r) => r.type === "kitchen"));
    assert.ok(gf.rooms.some((r) => r.name.toLowerCase().includes("staircase")));

    const ff = civil.floors[1];
    assert.ok(ff.rooms.some((r) => r.type === "balcony"));
    assert.ok(ff.rooms.some((r) => r.type === "bedroom"));

    const sf = civil.floors[2];
    assert.ok(sf.rooms.some((r) => r.name.toLowerCase().includes("master")));
    assert.ok(sf.rooms.some((r) => r.name.toLowerCase().includes("study") || r.type === "bedroom"));

    const tf = civil.floors[3];
    assert.ok(tf.rooms.some((r) => r.type === "terrace"));

    // 10-point cinematic walkthrough
    assert.strictEqual(civil.cameraWalkthroughPath.length, 10);
  });

  // TEST B: SMART AGRICULTURE
  test("TEST B - Smart Agriculture: IoT soil moisture irrigation system", () => {
    const inputPrompt = "I want an IoT irrigation system with soil-moisture sensors, automatic water-pump control, and farmer notifications.";
    const { visualPlan, modelSpecification } = planVisualDeliverables(
      "AgriFlow IoT",
      inputPrompt,
      "Smart Agriculture"
    );

    assert.strictEqual(visualPlan.projectCategory, "iot_hardware");
    assert.strictEqual(modelSpecification.type, "iot");

    const iot = modelSpecification as IoTPrototypeModelSpec;
    assert.ok(iot.enclosure.material.includes("IP67") || iot.enclosure.material.includes("ABS"));
    assert.ok(iot.components.some((c) => c.name.toLowerCase().includes("esp32") || c.type === "Microcontroller"));
    assert.ok(iot.components.some((c) => c.name.toLowerCase().includes("soil") || c.type === "Sensor"));
    assert.ok(iot.wiringDiagram.length >= 3);
    assert.ok(iot.telemetryStreamDemo.length >= 2);
  });

  // TEST C: MOBILE APPLICATION
  test("TEST C - Mobile Application: Doctor appointment booking app", () => {
    const inputPrompt = "I want a mobile app for booking medical appointments.";
    const { visualPlan, modelSpecification } = planVisualDeliverables(
      "MedBook Mobile",
      inputPrompt,
      "Healthcare & Mobile"
    );

    assert.strictEqual(visualPlan.projectCategory, "software_mobile");
    assert.strictEqual(modelSpecification.type, "software");

    const soft = modelSpecification as SoftwarePrototypeModelSpec;
    assert.strictEqual(soft.platform, "Mobile (iOS/Android)");
    assert.ok(soft.screens.length >= 3);
    assert.ok(soft.screens.some((s) => s.title.toLowerCase().includes("book") || s.title.toLowerCase().includes("doctor")));
    assert.ok(soft.userFlow.length >= 2);
  });

  // TEST D: ONLINE BUSINESS
  test("TEST D - Online Business: Handmade crafts store", () => {
    const inputPrompt = "I want to start an online store for handmade products.";
    const { visualPlan, modelSpecification } = planVisualDeliverables(
      "ArtisanCraft Goods",
      inputPrompt,
      "E-Commerce & Retail"
    );

    assert.strictEqual(visualPlan.projectCategory, "business_service");
    assert.strictEqual(modelSpecification.type, "business");

    const bus = modelSpecification as BusinessConceptModelSpec;
    assert.ok(bus.storefrontConcept.productTiers.length >= 2);
    assert.ok(bus.customerTouchpoints.length >= 4);
    assert.ok(bus.customerTouchpoints.some((tp) => tp.stage === "Checkout"));
  });

  // TEST E: INDUSTRIAL SYSTEM
  test("TEST E - Industrial System: Factory layout with production, storage, dispatch", () => {
    const inputPrompt = "I want to design a factory layout with separate production, storage, and dispatch areas.";
    const { visualPlan, modelSpecification } = planVisualDeliverables(
      "MegaFab Plant",
      inputPrompt,
      "Industrial Engineering"
    );

    assert.strictEqual(visualPlan.projectCategory, "industrial_mechanical");
    assert.strictEqual(modelSpecification.type, "industrial");

    const ind = modelSpecification as IndustrialLayoutModelSpec;
    assert.ok(ind.zones.some((z) => z.type === "Production"));
    assert.ok(ind.zones.some((z) => z.type === "Storage"));
    assert.ok(ind.zones.some((z) => z.type === "Dispatch"));
    assert.ok(ind.logisticsWorkflow.length >= 3);
  });

  // TEST F: UNKNOWN PROJECT
  test("TEST F - Unknown Project: Deep-sea benthic exploration rover", () => {
    const inputPrompt = "Autonomous deep-sea benthic exploration rover that maps hydrothermal vents at 4000 meters depth with multi-beam sonar.";
    const { visualPlan, modelSpecification } = planVisualDeliverables(
      "AbyssRover 4000",
      inputPrompt,
      "Oceanographic Robotics"
    );

    // Verifies the app classifies dynamically without throwing or inventing a civil floor plan
    assert.ok(visualPlan.projectCategory !== "civil_construction");
    assert.ok(modelSpecification !== null);
  });

  // TEST G: USER PROMPT TASK 1 VERIFICATION (MINIMALIST WHITE VS MAFIA BLACK LUXURY ESTATE)
  test("TASK 1 VERIFICATION - Distinct Architectural Designs for Prompt A vs Prompt B", () => {
    const promptA = "Generate a modern minimalist house with a white exterior, large glass windows, and a simple garden.";
    const promptB = "Generate a Mafia-inspired luxury mansion with a black stone exterior, grand entrance, swimming pool, landscaped garden, and premium compound wall.";

    const resA = planVisualDeliverables("Modern Minimalist House", promptA, "Construction & Architecture");
    const resB = planVisualDeliverables("Mafia Luxury Estate", promptB, "Construction & Architecture");

    const modelA = resA.modelSpecification as CivilBuildingModelSpec;
    const modelB = resB.modelSpecification as CivilBuildingModelSpec;

    // 1. Verify Distinct Styles & Facade
    assert.ok(modelA.architecturalStyle.includes("Minimalist"));
    assert.strictEqual(modelA.facadeStyle, "minimalist_glass");

    assert.ok(modelB.architecturalStyle.includes("Mafia"));
    assert.strictEqual(modelB.facadeStyle, "mafia_luxury");

    // 2. Verify Distinct Exterior Wall Materials
    assert.ok(modelA.materials.exteriorWalls.toLowerCase().includes("white"));
    assert.ok(modelB.materials.exteriorWalls.toLowerCase().includes("basalt") || modelB.materials.exteriorWalls.toLowerCase().includes("black"));
    assert.notStrictEqual(modelA.materials.exteriorWalls, modelB.materials.exteriorWalls);

    // 3. Verify Swimming Pool Presence (Prompt A has no pool, Prompt B has resort pool)
    assert.strictEqual(modelA.hasPool, undefined);
    assert.strictEqual(modelA.poolSpec, undefined);
    assert.strictEqual(modelB.hasPool, true);
    assert.ok(modelB.poolSpec !== undefined && modelB.poolSpec.depthFt >= 5);
    assert.ok(modelB.floors[0].rooms.some((r) => r.type === "pool"));

    // 4. Verify Distinct Compound Wall & Gate
    assert.strictEqual(modelA.compoundWall?.style, "minimalist_hedges");
    assert.strictEqual(modelA.compoundWall?.gateStyle, "minimalist_black");

    assert.strictEqual(modelB.compoundWall?.style, "stone_fortress");
    assert.strictEqual(modelB.compoundWall?.gateStyle, "grand_bronze");

    // 5. Verify Distinct Landscaping Styles
    assert.strictEqual(modelA.landscapingStyle, "minimalist_zen");
    assert.strictEqual(modelB.landscapingStyle, "resort_palms");

    // 6. Test Model Transformation via In-Project Modification Engine
    const transformAtoB = applyModelModification(modelA, promptB);
    const updatedModelB = transformAtoB.updatedModel as CivilBuildingModelSpec;
    assert.ok(updatedModelB.architecturalStyle.includes("Mafia"));
    assert.strictEqual(updatedModelB.hasPool, true);
    assert.ok(updatedModelB.materials.exteriorWalls.toLowerCase().includes("basalt") || updatedModelB.materials.exteriorWalls.toLowerCase().includes("black"));

    const transformBtoA = applyModelModification(updatedModelB, promptA);
    const revertedModelA = transformBtoA.updatedModel as CivilBuildingModelSpec;
    assert.ok(revertedModelA.architecturalStyle.includes("Minimalist"));
    assert.strictEqual(revertedModelA.hasPool, false);
    assert.ok(revertedModelA.materials.exteriorWalls.toLowerCase().includes("white"));
  });
});

