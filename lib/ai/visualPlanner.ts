import {
  VisualPlan,
  VisualProjectCategory,
  UniversalModelSpec,
  CivilBuildingModelSpec,
  SoftwarePrototypeModelSpec,
  IoTPrototypeModelSpec,
  IndustrialLayoutModelSpec,
  BusinessConceptModelSpec,
  VisualDeliverablesBundle,
  VisualDeliverablePlanItem,
  FloorSpec,
  RoomSpec,
  ScreenSpec,
} from "../types/blueprint";

/**
 * Dynamic Visual Planning Engine.
 * Analyzes natural language inputs, categorizes project into civil, IoT, mobile,
 * industrial, business, or custom domain, and synthesizes a coordinated visual plan
 * and parametric model specification.
 */
export function planVisualDeliverables(
  title: string,
  description: string,
  domain: string
): {
  visualPlan: VisualPlan;
  modelSpecification: UniversalModelSpec;
  visualDeliverables: VisualDeliverablesBundle;
} {
  const text = `${title} ${description} ${domain}`.toLowerCase();

  // 1. Project Category Classification
  let category: VisualProjectCategory = "software_mobile";
  let categoryLabel = "Software & Digital Interface";
  let physicalOrDigital: "physical" | "digital" | "hybrid" = "digital";

  const domainLower = domain.toLowerCase();
  const isExplicitCivilDomain =
    domainLower.includes("construction") ||
    domainLower.includes("architect") ||
    domainLower.includes("civil");
  const isExplicitTechDomain =
    !isExplicitCivilDomain &&
    (domainLower.includes("agri") ||
      domainLower.includes("health") ||
      domainLower.includes("biotech") ||
      domainLower.includes("fintech") ||
      domainLower.includes("blockchain") ||
      domainLower.includes("artificial intelligence") ||
      domainLower.includes("ai") ||
      domainLower.includes("ml") ||
      domainLower.includes("web") ||
      domainLower.includes("cloud") ||
      domainLower.includes("iot") ||
      domainLower.includes("embedded") ||
      domainLower.includes("mobile") ||
      domainLower.includes("industrial") ||
      domainLower.includes("business") ||
      domainLower.includes("commerce") ||
      domainLower.includes("saas"));

  const isCivil =
    isExplicitCivilDomain ||
    (!isExplicitTechDomain &&
      (text.includes("house") ||
        text.includes("villa") ||
        text.includes("apartment") ||
        text.includes("floor plan") ||
        text.includes("elevation") ||
        text.includes("bedroom") ||
        text.includes("bhk") ||
        text.includes("sq. ft") ||
        text.includes("sqft") ||
        text.includes("sq ft") ||
        text.includes("terrace") ||
        text.includes("construction") ||
        text.includes("civil") ||
        text.includes("duplex") ||
        text.includes("triplex") ||
        text.includes("g+1") ||
        text.includes("g+2") ||
        text.includes("g+3") ||
        text.includes("g + 2") ||
        text.includes("g + 1") ||
        text.includes("architectural") ||
        text.includes("residential")));

  const isIoT =
    !isCivil &&
    (text.includes("iot") ||
      text.includes("sensor") ||
      text.includes("esp32") ||
      text.includes("raspberry") ||
      text.includes("telemetry") ||
      text.includes("hardware") ||
      text.includes("soil") ||
      text.includes("irrigation") ||
      text.includes("embedded") ||
      domain.includes("IoT") ||
      domain.includes("Agriculture"));

  const isIndustrial =
    !isCivil &&
    !isIoT &&
    (text.includes("factory") ||
      text.includes("plant") ||
      text.includes("warehouse") ||
      text.includes("manufacturing") ||
      text.includes("facility layout") ||
      text.includes("dispatch") ||
      text.includes("assembly line") ||
      text.includes("industrial"));

  const isBusiness =
    !isCivil &&
    !isIoT &&
    !isIndustrial &&
    (text.includes("store") ||
      text.includes("shop") ||
      text.includes("handmade") ||
      text.includes("ecommerce") ||
      text.includes("e-commerce") ||
      text.includes("storefront") ||
      text.includes("business") ||
      text.includes("customer journey") ||
      text.includes("retail"));

  const isSoftwareOrMobile =
    !isCivil &&
    !isIoT &&
    !isIndustrial &&
    !isBusiness &&
    (text.includes("mobile") ||
      text.includes("app") ||
      text.includes("booking") ||
      text.includes("screen") ||
      text.includes("patient") ||
      text.includes("doctor") ||
      text.includes("appointment") ||
      text.includes("web") ||
      text.includes("saas") ||
      text.includes("platform") ||
      domain.includes("Web") ||
      domain.includes("Mobile"));

  if (isCivil) {
    category = "civil_construction";
    categoryLabel = "Civil Construction & Architecture";
    physicalOrDigital = "physical";
  } else if (isIoT) {
    category = "iot_hardware";
    categoryLabel = "IoT & Embedded Hardware System";
    physicalOrDigital = "hybrid";
  } else if (isIndustrial) {
    category = "industrial_mechanical";
    categoryLabel = "Industrial Facility & Operations";
    physicalOrDigital = "physical";
  } else if (isBusiness) {
    category = "business_service";
    categoryLabel = "Business & Customer Storefront";
    physicalOrDigital = "digital";
  } else if (isSoftwareOrMobile) {
    category = "software_mobile";
    categoryLabel = "Software & Mobile Interface";
    physicalOrDigital = "digital";
  } else {
    category = "custom_other";
    categoryLabel = "Custom Technical System";
    physicalOrDigital = "hybrid";
  }

  // 2. Synthesize Category-Specific Deliverables & Model Specification
  let deliverables: VisualDeliverablePlanItem[] = [];
  let modelSpecification: UniversalModelSpec;

  if (category === "civil_construction") {
    // --- CIVIL CONSTRUCTION MODE (HIGHEST PRIORITY) ---
    // Extract numbers / parameters or apply realistic defaults
    const plotSqFtMatch = text.match(/(\d+)\s*(sq\.?\s*ft|sqft)/);
    const plotArea = plotSqFtMatch ? parseInt(plotSqFtMatch[1], 10) : 1200;

    const dimMatch = text.match(/(\d+)\s*(?:ft|')?\s*(?:×|x|\*|by)\s*(\d+)\s*(?:ft|')?/i);
    let plotWidth = 30;
    let plotLength = 40;
    if (dimMatch) {
      plotWidth = parseInt(dimMatch[1], 10);
      plotLength = parseInt(dimMatch[2], 10);
    } else if (plotArea <= 600) {
      plotWidth = 20;
      plotLength = Math.round(plotArea / plotWidth) || 25;
    } else if (plotArea <= 1000) {
      plotWidth = 25;
      plotLength = Math.round(plotArea / plotWidth) || 35;
    } else {
      plotWidth = 30;
      plotLength = Math.round(plotArea / plotWidth) || 40;
    }

    const isGPlus3 = text.includes("g+3") || text.includes("g + 3") || text.includes("four-floor") || text.includes("4-floor");
    const isGPlus2 = !isGPlus3 && (text.includes("g+2") || text.includes("g + 2") || text.includes("ground + first + second") || text.includes("three-floor") || text.includes("3-floor") || text.includes("3 floor") || text.includes("three storeys") || text.includes("3 storey") || text.includes("triplex"));
    const hasTwoFloors = !isGPlus3 && !isGPlus2 && (text.includes("two-floor") || text.includes("2-floor") || text.includes("two floor") || text.includes("2 floor") || text.includes("duplex") || text.includes("g+1") || text.includes("g + 1"));

    let floorsCount = 1;
    if (isGPlus3) floorsCount = 4;
    else if (isGPlus2) floorsCount = 3;
    else if (hasTwoFloors) floorsCount = 2;
    else if (plotArea >= 1200) floorsCount = 2;

    const bedMatch = text.match(/(\d+)\s*bed/);
    const bedroomsCount = bedMatch ? parseInt(bedMatch[1], 10) : (floorsCount >= 3 ? 4 : (floorsCount >= 2 ? 3 : 2));

    const bathMatch = text.match(/(\d+)\s*bath/);
    const bathroomsCount = bathMatch ? parseInt(bathMatch[1], 10) : (floorsCount >= 3 ? 3 : 2);

    const hasParking = text.includes("parking") || text.includes("garage") || text.includes("car") || plotWidth > 24;
    const hasTerrace = text.includes("terrace") || text.includes("roof") || floorsCount >= 2;
    const hasBalcony = text.includes("balcony") || floorsCount > 1;

    // Detect Architectural Themes, Styles, Exterior Finishes, and Amenities from Prompt
    const isMafiaLuxury =
      text.includes("mafia") ||
      text.includes("luxury mansion") ||
      text.includes("mansion") ||
      text.includes("estate") ||
      text.includes("godfather") ||
      text.includes("italian villa") ||
      (text.includes("black stone") && (text.includes("grand") || text.includes("pool") || text.includes("luxury") || text.includes("mansion") || text.includes("compound")));

    const isMinimalist =
      !isMafiaLuxury &&
      (text.includes("minimalist") ||
        text.includes("minimal") ||
        text.includes("white exterior") ||
        text.includes("scandinavian") ||
        text.includes("bauhaus") ||
        text.includes("zen"));

    const hasPool =
      text.includes("pool") ||
      text.includes("swimming") ||
      isMafiaLuxury;

    const hasGarden =
      text.includes("garden") ||
      text.includes("landscaped") ||
      text.includes("lawn") ||
      text.includes("courtyard");

    const hasLargeGlass =
      text.includes("glass window") ||
      text.includes("large window") ||
      text.includes("curtain wall") ||
      text.includes("french window") ||
      isMinimalist;

    const hasBlackStone =
      text.includes("black stone") ||
      text.includes("black marble") ||
      text.includes("basalt") ||
      text.includes("charcoal slate") ||
      isMafiaLuxury;

    const hasWhiteExterior =
      text.includes("white exterior") ||
      text.includes("white stucco") ||
      text.includes("pure white") ||
      isMinimalist;

    let architecturalStyle = "Modern Contemporary Geometric";
    let facadeStyle: "mafia_luxury" | "minimalist_glass" | "contemporary_villa" = "contemporary_villa";
    let landscapingStyle: "resort_palms" | "minimalist_zen" | "standard_lawn" = "standard_lawn";
    let compoundWall = {
      heightFt: 4.2,
      style: "modern_slate",
      gateStyle: "sliding_steel",
    };
    let exteriorWallsMaterial = "Smooth Weather-Shield Acrylic Emulsion with Textured Charcoal Cladding";
    let roofingMaterial = "RCC Slab with Waterproofing Membrane and Heat Reflective Terracing";
    let framingMaterial = "Reinforced Cement Concrete (RCC) Column-and-Beam Frame";
    let glazingMaterial = "Double-Glazed Low-E Aluminum Architectural Windows";
    let paintFinishMaterial = "Zero-VOC Satin Luxury Emulsion";
    let flooringPrimaryMaterial = "Italian Statuario Marble (Living) & Teak Laminate (Bedrooms)";

    if (isMafiaLuxury) {
      architecturalStyle = "Modern Italian Mafia-Style Luxury Mansion";
      facadeStyle = "mafia_luxury";
      landscapingStyle = "resort_palms";
      compoundWall = {
        heightFt: 5.8,
        style: "stone_fortress",
        gateStyle: "grand_bronze",
      };
      exteriorWallsMaterial = "Monolithic Dark Basalt Slate Cladding & Black Nero Marquina Stone";
      roofingMaterial = "RCC Flat Roof with Dark Basalt Coping & Hidden Parapet Drainage";
      framingMaterial = "Heavy-Duty Reinforced Concrete with Fluted Stone Columns";
      glazingMaterial = "Floor-to-Ceiling Smoked Architectural Privacy Glass with Black Anodized Framing";
      paintFinishMaterial = "Matte Alabaster with Dark Basalt Slate Borders";
      flooringPrimaryMaterial = "Polished Italian Statuario Marble & Black Nero Marquina";
    } else if (isMinimalist) {
      architecturalStyle = "Modern Minimalist Villa with White Stucco & Glass Curtain Walls";
      facadeStyle = "minimalist_glass";
      landscapingStyle = "minimalist_zen";
      compoundWall = {
        heightFt: 3.2,
        style: "minimalist_hedges",
        gateStyle: "minimalist_black",
      };
      exteriorWallsMaterial = "Ultra-Smooth Pure White Stucco & Architectural Glass Facade";
      roofingMaterial = "Ultra-Flat RCC Cantilevered Roof with Concealed Rainwater Channels";
      framingMaterial = "Slender High-Tensile Steel & Reinforced Concrete Structure";
      glazingMaterial = "Floor-to-Ceiling Ultra-Clear Low-Iron Architectural Glass with Slim White Framing";
      paintFinishMaterial = "Zero-VOC Pure Satin White Emulsion";
      flooringPrimaryMaterial = "Seamless White Statuario Marble & Light European Oak";
    } else if (hasWhiteExterior) {
      exteriorWallsMaterial = "Ultra-Smooth Pure White Stucco Facade";
      paintFinishMaterial = "Zero-VOC Pure Satin White Emulsion";
    } else if (hasBlackStone) {
      exteriorWallsMaterial = "Monolithic Dark Basalt Slate Cladding";
    }

    const poolSpec = hasPool
      ? {
          x: 4,
          z: Math.max(plotLength + 2, 40),
          width: Math.min(plotWidth - 8, 14),
          depth: 16,
          depthFt: 5.5,
        }
      : undefined;

    const gardenSpec = hasGarden || isMafiaLuxury || isMinimalist
      ? {
          width: plotWidth,
          depth: isMinimalist ? 14 : 16,
        }
      : undefined;

    const isCompactPlot = plotWidth <= 24;

    // Build Ground Floor Rooms (Unified Architectural Footprint Grid: X in [2, 28], Z in [3, 37])
    const gfRooms: RoomSpec[] = isCompactPlot
      ? [
          {
            id: "parking_gf",
            name: "Entrance Foyer & Portico",
            type: "parking",
            x: 1,
            z: 2,
            width: 6,
            depth: 5,
            height: 10,
            color: "#334155",
            flooring: "Interlocking Paved Pavers",
            features: ["Teak Pivot Door", "Covered Canopy", "LED Recessed Spotlight"],
            windows: [],
            doors: [{ wall: "right", width: 3.5, leadsTo: "living_gf" }],
          },
          {
            id: "living_gf",
            name: "Living & Reception Hall",
            type: "living",
            x: 7,
            z: 2,
            width: 12,
            depth: 11,
            height: 10,
            color: "#0284c7",
            flooring: "Polished Italian Statuario Marble",
            features: ["Acoustic Slat TV Wall", "False Ceiling with Cove Lighting", "Double-Glazed French Windows"],
            windows: [{ wall: "front", width: 5, height: 5 }],
            doors: [
              { wall: "left", width: 4, leadsTo: "parking_gf" },
              { wall: "back", width: 3.5, leadsTo: "dining_kitchen_gf" },
            ],
          },
          {
            id: "staircase_gf",
            name: "Cantilevered RCC Staircase & Lobby",
            type: "living",
            x: 1,
            z: 7,
            width: 6,
            depth: 10,
            height: 10,
            color: "#64748b",
            flooring: "Statuario Marble Treads",
            features: ["Cantilevered Marble Treads", "Frameless Toughened Glass Balustrade", "Step Lights"],
            windows: [{ wall: "left", width: 3, height: 6 }],
            doors: [
              { wall: "right", width: 3, leadsTo: "living_gf" },
              { wall: "back", width: 3, leadsTo: "bath_1_gf" },
            ],
          },
          {
            id: "dining_kitchen_gf",
            name: "Modular Kitchen & Dining Nook",
            type: "kitchen",
            x: 7,
            z: 13,
            width: 12,
            depth: 10,
            height: 10,
            color: "#eab308",
            flooring: "Matte Anti-Skid Ceramic Tile",
            features: ["L-Shaped Quartz Countertop", "Chimney Exhaust Duct", "Breakfast Island"],
            windows: [{ wall: "right", width: 4, height: 3.5 }],
            doors: [
              { wall: "front", width: 3.5, leadsTo: "living_gf" },
              { wall: "left", width: 3, leadsTo: "bath_1_gf" },
            ],
          },
          {
            id: "bath_1_gf",
            name: "Powder Room / Bath",
            type: "bathroom",
            x: 1,
            z: 17,
            width: 6,
            depth: 6,
            height: 10,
            color: "#06b6d4",
            flooring: "Non-slip Vitrified Ceramic",
            features: ["Wall-Hung EWC", "Concealed Diverter", "Louvered Glass Vent"],
            windows: [{ wall: "left", width: 2, height: 2 }],
            doors: [{ wall: "front", width: 2.5, leadsTo: "staircase_gf" }],
          },
        ]
      : [
          {
            id: "parking_gf",
            name: isMafiaLuxury
              ? "Porte-Cochère & Secure Car Vault"
              : isMinimalist
              ? "Minimalist Open Carport"
              : "Covered Car Porch",
            type: "parking",
            x: 2,
            z: 3,
            width: 12,
            depth: 13,
            height: 10,
            color: isMafiaLuxury ? "#1e293b" : "#334155",
            flooring: isMinimalist ? "Polished Architectural Concrete" : "Interlocking Paved Pavers",
            features: isMafiaLuxury
              ? ["EV Fast Charger", "Automated Bronze Gate Entry", "Recessed Downlights"]
              : isMinimalist
              ? ["Concealed LED Strip Lighting", "Smooth Concrete Finish", "Slender Steel Canopy"]
              : ["EV Charging Point", "Water Tap for Wash", "Recessed Downlights"],
            windows: [],
            doors: [{ wall: "right", width: 3.5, leadsTo: "living_gf" }],
          },
          {
            id: "living_gf",
            name: isMafiaLuxury
              ? "Grand Reception Salon & Double-Height Living"
              : isMinimalist
              ? "Minimalist Open Living Pavilion"
              : "Living & Reception Hall",
            type: "living",
            x: 14,
            z: 3,
            width: 14,
            depth: 17,
            height: 10,
            color: isMafiaLuxury ? "#0f172a" : isMinimalist ? "#0284c7" : "#0284c7",
            flooring: isMafiaLuxury
              ? "Polished Italian Statuario Marble & Black Nero Marquina"
              : isMinimalist
              ? "Seamless White Statuario Marble"
              : "Polished Italian Statuario Marble",
            features: isMafiaLuxury
              ? ["Double Height Ceiling Corner", "Italian Chandelier & Recessed Cove", "Basalt Slate TV Wall"]
              : isMinimalist
              ? ["Floor-to-Ceiling Glass Curtain Walls", "Recessed Track Lighting", "Flush In-Wall Storage"]
              : ["Double Height Ceiling Corner", "False Ceiling with Cove Lighting", "TV Console Wall"],
            windows: isMinimalist
              ? [
                  { wall: "front", width: 8, height: 7.5 },
                  { wall: "right", width: 6, height: 7.5 },
                ]
              : [{ wall: "front", width: 6, height: 6 }],
            doors: [
              { wall: "left", width: 4, leadsTo: "parking_gf" },
              { wall: "back", width: 4, leadsTo: "dining_kitchen_gf" },
            ],
          },
          {
            id: "staircase_gf",
            name: "Cantilevered RCC Staircase & Foyer",
            type: "living",
            x: 2,
            z: 16,
            width: 6.5,
            depth: 10,
            height: 10,
            color: "#64748b",
            flooring: "Statuario Marble Treads",
            features: ["Cantilevered Marble Treads", "Frameless Toughened Glass Balustrade", "Step Lights"],
            windows: [{ wall: "left", width: 3, height: 6 }],
            doors: [
              { wall: "right", width: 3, leadsTo: "bath_1_gf" },
              { wall: "back", width: 3, leadsTo: "bed_1_gf" },
            ],
          },
          {
            id: "bath_1_gf",
            name: "Common Powder Room / Bathroom",
            type: "bathroom",
            x: 8.5,
            z: 16,
            width: 5.5,
            depth: 10,
            height: 10,
            color: "#06b6d4",
            flooring: "Non-slip Vitrified Ceramic",
            features: ["Wall-Hung EWC", "Concealed Diverter", "Louvered Glass Vent", "Vanity Counter Sink"],
            windows: [{ wall: "right", width: 2, height: 2 }],
            doors: [{ wall: "left", width: 2.5, leadsTo: "staircase_gf" }],
          },
          {
            id: "dining_kitchen_gf",
            name: isMafiaLuxury
              ? "Gourmet Chef's Modular Kitchen & Wine Lounge"
              : isMinimalist
              ? "Monolithic Minimalist Kitchen & Dining"
              : "Modular Kitchen & Dining",
            type: "kitchen",
            x: 14,
            z: 20,
            width: 14,
            depth: 17,
            height: 10,
            color: "#eab308",
            flooring: isMinimalist ? "Matte Pure White Porcelain Tile" : "Matte Anti-Skid Ceramic Tile",
            features: isMafiaLuxury
              ? ["Quartz Waterfall Island with Breakfast Bar", "Custom Teak Wine Display Wall", "Hidden Butler Pantry"]
              : isMinimalist
              ? ["Handleless Matte White Cabinetry", "Seamless Corian Island", "Integrated Induction Cooktop"]
              : ["Quartz Countertop with Breakfast Island", "Chimney Duct Exhaust", "Pantry Storage"],
            windows: isMinimalist
              ? [{ wall: "right", width: 6, height: 5 }]
              : [{ wall: "right", width: 4, height: 3.5 }],
            doors: [
              { wall: "front", width: 4, leadsTo: "living_gf" },
              { wall: "left", width: 3, leadsTo: "bed_1_gf" },
            ],
          },
          {
            id: "bed_1_gf",
            name: isMafiaLuxury
              ? "Executive Study / Private Office"
              : isMinimalist
              ? "Guest Bedroom / Zen Sanctuary"
              : "Guest / Parents Bedroom",
            type: "bedroom",
            x: 2,
            z: 26,
            width: 12,
            depth: 11,
            height: 10,
            color: "#8b5cf6",
            flooring: isMafiaLuxury
              ? "Natural Teak & Oak Hardwood"
              : isMinimalist
              ? "Light European Oak Plank"
              : "Natural Oak Hardwood Laminate",
            features: isMafiaLuxury
              ? ["Soundproof Acoustic Paneling", "Built-in Cigar Humidor & Safe", "Executive Library"]
              : isMinimalist
              ? ["Low-Profile Tatami Platform Bed", "Concealed Closets", "Garden View Window"]
              : ["Built-in Wardrobe Space", "Cross-Ventilation Windows"],
            windows: isMinimalist
              ? [
                  { wall: "left", width: 5, height: 5 },
                  { wall: "back", width: 5, height: 5 },
                ]
              : [{ wall: "left", width: 4, height: 4 }],
            doors: [{ wall: "front", width: 3, leadsTo: "staircase_gf" }],
          },
          ...(hasPool && poolSpec
            ? [
                {
                  id: "backyard_pool",
                  name: "Heated Resort-Style Lap Pool & Sun Deck",
                  type: "pool" as const,
                  x: poolSpec.x,
                  z: poolSpec.z,
                  width: poolSpec.width,
                  depth: poolSpec.depth,
                  height: 0,
                  color: "#0284c7",
                  flooring: "Teak Decking & Mosaic Pool Tiles",
                  features: [
                    "In-Ground Infinity Edge Pool (5.5 ft deep)",
                    "Teak Sun Lounger Deck",
                    "Underwater LED Color Lights",
                    "Saltwater Sand Filtration Unit",
                  ],
                  windows: [],
                  doors: [],
                },
              ]
            : []),
        ];

    // Build First Floor Rooms
    const ffRooms: RoomSpec[] = [];
    if (floorsCount >= 2) {
      if (isCompactPlot) {
        ffRooms.push(
          {
            id: "balcony_ff",
            name: "Front Scenic Balcony",
            type: "balcony",
            x: 1,
            z: 0,
            width: 6,
            depth: 2,
            height: 3.5,
            color: "#14b8a6",
            flooring: "Rustic Weather-proof Deck Tiles",
            features: ["Toughened Glass Railing with SS Handrail", "Planter Box Ledge"],
            windows: [],
            doors: [{ wall: "back", width: 3.5, leadsTo: "study_ff" }],
          },
          {
            id: "study_ff",
            name: "Study & Work Nook",
            type: "bedroom",
            x: 1,
            z: 2,
            width: 6,
            depth: 5,
            height: 10,
            color: "#6366f1",
            flooring: "Hardwood Laminate",
            features: ["Built-in Bookcase", "Window Desk"],
            windows: [{ wall: "left", width: 3, height: 4 }],
            doors: [
              { wall: "front", width: 3.5, leadsTo: "balcony_ff" },
              { wall: "back", width: 3, leadsTo: "staircase_ff" },
              { wall: "right", width: 3, leadsTo: "lounge_ff" },
            ],
          },
          {
            id: "staircase_ff",
            name: "Staircase Landing & Lobby",
            type: "living",
            x: 1,
            z: 7,
            width: 6,
            depth: 10,
            height: 10,
            color: "#64748b",
            flooring: "Marble Treads",
            features: ["Glass Balustrade", "Step Lights"],
            windows: [{ wall: "left", width: 3, height: 6 }],
            doors: [
              { wall: "front", width: 3, leadsTo: "study_ff" },
              { wall: "back", width: 3, leadsTo: "bath_1_ff" },
              { wall: "right", width: 3, leadsTo: "lounge_ff" },
            ],
          },
          {
            id: "bath_1_ff",
            name: "Attached Luxury Bathroom",
            type: "bathroom",
            x: 1,
            z: 17,
            width: 6,
            depth: 6,
            height: 10,
            color: "#06b6d4",
            flooring: "Acid-Resistant Vitrified Tiles",
            features: ["Glass Shower Partition", "Vanity Counter Sink"],
            windows: [{ wall: "left", width: 2, height: 2 }],
            doors: [{ wall: "front", width: 2.5, leadsTo: "staircase_ff" }],
          },
          {
            id: "lounge_ff",
            name: "Family Lounge & Sitting",
            type: "living",
            x: 7,
            z: 2,
            width: 12,
            depth: 11,
            height: 10,
            color: "#3b82f6",
            flooring: "Polished Statuario Marble",
            features: ["TV Entertainment Console", "Double-Glazed French Windows"],
            windows: [{ wall: "front", width: 5, height: 5 }],
            doors: [
              { wall: "left", width: 3.5, leadsTo: "study_ff" },
              { wall: "back", width: 3.5, leadsTo: "bed_1_ff" },
            ],
          },
          {
            id: "bed_1_ff",
            name: "Master Bedroom Suite",
            type: "bedroom",
            x: 7,
            z: 13,
            width: 12,
            depth: 10,
            height: 10,
            color: "#8b5cf6",
            flooring: "Natural Oak Hardwood",
            features: ["King Size Platform Bed", "Floor-to-Ceiling Wardrobe"],
            windows: [{ wall: "right", width: 4, height: 4 }],
            doors: [
              { wall: "front", width: 3.5, leadsTo: "lounge_ff" },
              { wall: "left", width: 3, leadsTo: "staircase_ff" },
            ],
          }
        );
      } else {
        ffRooms.push(
          {
            id: "balcony_ff",
            name: isMafiaLuxury
              ? "Front Sunset Balcony with Teak Louvers"
              : isMinimalist
              ? "Cantilevered Frameless Glass Balcony"
              : "Front Scenic Balcony",
            type: "balcony",
            x: 2,
            z: 0,
            width: 12,
            depth: 3,
            height: 3.5,
            color: "#14b8a6",
            flooring: "Rustic Weather-proof Deck Tiles",
            features: isMinimalist
              ? ["Frameless Ultra-Clear Glass Railing", "Concealed Floor Drain"]
              : ["Toughened Glass Railing with SS Handrail", "Planter Box Ledge"],
            windows: [],
            doors: [{ wall: "back", width: 3.5, leadsTo: "bed_master_ff" }],
          },
          {
            id: "bed_master_ff",
            name: isMafiaLuxury
              ? "Don's Master Penthouse Suite with Walk-In Vault"
              : isMinimalist
              ? "Minimalist Master Bedroom with Panoramic Glass"
              : "Master Bedroom Suite",
            type: "bedroom",
            x: 2,
            z: 3,
            width: 12,
            depth: 13,
            height: 10,
            color: isMafiaLuxury ? "#831843" : isMinimalist ? "#38bdf8" : "#ec4899",
            flooring: isMafiaLuxury
              ? "Polished Italian Statuario Marble & Teak"
              : isMinimalist
              ? "Light European Oak Hardwood"
              : "Teak Hardwood Plank",
            features: isMafiaLuxury
              ? ["En-Suite Luxury Bathroom", "French Doors to Balcony", "King Size Bed Alcove", "Walk-In Dressing Room"]
              : isMinimalist
              ? ["Platform King Bed with Slim Oak Frame", "Frameless Glass Balcony Access", "Concealed Floating Wardrobe"]
              : ["En-Suite Bathroom", "French Doors to Balcony", "King Size Bed Alcove", "Walk-in Wardrobe"],
            windows: isMinimalist
              ? [{ wall: "left", width: 8, height: 7.5 }]
              : [{ wall: "left", width: 5, height: 5 }],
            doors: [
              { wall: "front", width: 3.5, leadsTo: "balcony_ff" },
              { wall: "back", width: 3, leadsTo: "staircase_ff" },
              { wall: "right", width: 3, leadsTo: "lounge_ff" },
            ],
          },
          {
            id: "staircase_ff",
            name: "Staircase Lobby & Landing",
            type: "living",
            x: 2,
            z: 16,
            width: 6.5,
            depth: 10,
            height: 10,
            color: "#64748b",
            flooring: "Polished Marble Treads",
            features: ["Toughened Glass Balustrade", "Step Recessed Lighting"],
            windows: [{ wall: "left", width: 3, height: 6 }],
            doors: [
              { wall: "right", width: 3, leadsTo: "bath_master_ff" },
              { wall: "front", width: 3, leadsTo: "bed_master_ff" },
              { wall: "back", width: 3, leadsTo: "bed_child_ff" },
            ],
          },
          {
            id: "bath_master_ff",
            name: "Master En-Suite Bathroom",
            type: "bathroom",
            x: 8.5,
            z: 16,
            width: 5.5,
            depth: 10,
            height: 10,
            color: "#06b6d4",
            flooring: "Acid-Resistant Vitrified Tiles",
            features: ["Glass Shower Partition", "Vanity Counter Sink", "Wall-Hung EWC"],
            windows: [{ wall: "back", width: 2, height: 2 }],
            doors: [{ wall: "left", width: 2.5, leadsTo: "staircase_ff" }],
          },
          {
            id: "bed_child_ff",
            name: "Bedroom 2 (Guest / Kids Suite)",
            type: "bedroom",
            x: 2,
            z: 26,
            width: 12,
            depth: 11,
            height: 10,
            color: "#8b5cf6",
            flooring: "Engineered Wood Tile",
            features: ["Study Desk Provision", "Double Glazed Window", "Built-in Wardrobe"],
            windows: [{ wall: "left", width: 4, height: 4 }],
            doors: [
              { wall: "front", width: 3, leadsTo: "staircase_ff" },
              { wall: "right", width: 3, leadsTo: "study_ff" },
            ],
          },
          {
            id: "lounge_ff",
            name: isMafiaLuxury
              ? "Private Family Lounge & Cigar Den"
              : isMinimalist
              ? "Minimalist Family Lounge & Gallery"
              : "Family Lounge & Entertainment",
            type: "living",
            x: 14,
            z: 3,
            width: 14,
            depth: 17,
            height: 10,
            color: "#3b82f6",
            flooring: isMinimalist ? "Polished Statuario Marble" : "Natural Teak Laminate",
            features: ["Acoustic Wall Slatting", "Entertainment Unit", "Double-Glazed Panoramic Window"],
            windows: [{ wall: "right", width: 6, height: 6 }],
            doors: [
              { wall: "left", width: 3, leadsTo: "bed_master_ff" },
              { wall: "back", width: 3, leadsTo: "bath_2_ff" },
            ],
          },
          {
            id: "bath_2_ff",
            name: "First Floor Common Bathroom",
            type: "bathroom",
            x: 14,
            z: 20,
            width: 6.5,
            depth: 8,
            height: 10,
            color: "#06b6d4",
            flooring: "Acid-Resistant Vitrified Tiles",
            features: ["Rain Shower Stall", "Countertop Wash Basin", "Louvered Glass Vent"],
            windows: [{ wall: "left", width: 2, height: 2 }],
            doors: [{ wall: "front", width: 2.5, leadsTo: "lounge_ff" }],
          },
          {
            id: "terrace_ff",
            name: "Open Sit-Out Terrace",
            type: "terrace",
            x: 20.5,
            z: 20,
            width: 7.5,
            depth: 8,
            height: 3.5,
            color: "#14b8a6",
            flooring: "Rustic Weather-proof Deck Tiles",
            features: ["Glass Balustrade", "Planter Box Ledge"],
            windows: [],
            doors: [{ wall: "front", width: 3, leadsTo: "lounge_ff" }],
          },
          {
            id: "study_ff",
            name: "Executive Study & Library",
            type: "bedroom",
            x: 14,
            z: 28,
            width: 14,
            depth: 9,
            height: 10,
            color: "#6366f1",
            flooring: "Oak Wood Plank",
            features: ["Bookshelf Paneling", "Panoramic Window"],
            windows: [{ wall: "right", width: 5, height: 5 }],
            doors: [
              { wall: "front", width: 3, leadsTo: "bath_2_ff" },
              { wall: "left", width: 3, leadsTo: "bed_child_ff" },
            ],
          }
        );
      }
    }

    // Build Second Floor Rooms if G+2 (floorsCount >= 3)
    const sfRooms: RoomSpec[] = [];
    if (floorsCount >= 3) {
      if (isCompactPlot) {
        sfRooms.push(
          {
            id: "balcony_sf",
            name: "Master Front Balcony",
            type: "balcony",
            x: 1,
            z: 0,
            width: 6,
            depth: 2,
            height: 3.5,
            color: "#14b8a6",
            flooring: "Rustic Weather-proof Deck Tiles",
            features: ["Glass Railing with SS Top Handrail"],
            windows: [],
            doors: [{ wall: "back", width: 3.5, leadsTo: "bed_master_sf" }],
          },
          {
            id: "bed_master_sf",
            name: "Master Bedroom Suite",
            type: "bedroom",
            x: 1,
            z: 2,
            width: 6,
            depth: 5,
            height: 10,
            color: "#ec4899",
            flooring: "Herringbone Teak Wood",
            features: ["King Size Platform Bed", "Walk-in Wardrobe Space", "Large Corner Window"],
            windows: [{ wall: "left", width: 5, height: 5 }],
            doors: [
              { wall: "front", width: 3.5, leadsTo: "balcony_sf" },
              { wall: "back", width: 3, leadsTo: "staircase_sf" },
            ],
          },
          {
            id: "staircase_sf",
            name: "Staircase to Terrace",
            type: "living",
            x: 1,
            z: 7,
            width: 6,
            depth: 10,
            height: 10,
            color: "#64748b",
            flooring: "Marble Treads",
            features: ["Glass Balustrade"],
            windows: [],
            doors: [],
          },
          {
            id: "bath_master_sf",
            name: "Master En-Suite Bathroom",
            type: "bathroom",
            x: 1,
            z: 17,
            width: 6,
            depth: 6,
            height: 10,
            color: "#06b6d4",
            flooring: "Italian Porcelain Slabs",
            features: ["Walk-in Rain Shower", "Dual Faucet Vanity", "Towel Warmer"],
            windows: [{ wall: "back", width: 2.5, height: 2.5 }],
            doors: [{ wall: "front", width: 2.5, leadsTo: "staircase_sf" }],
          },
          {
            id: "study_sf",
            name: "Private Study / Home Office",
            type: "bedroom",
            x: 7,
            z: 2,
            width: 12,
            depth: 11,
            height: 10,
            color: "#6366f1",
            flooring: "Oak Wood Plank",
            features: ["Ergonomic Desk Alcove", "High-Speed Data Points"],
            windows: [{ wall: "right", width: 4, height: 4 }],
            doors: [{ wall: "left", width: 3, leadsTo: "bed_master_sf" }],
          }
        );
      } else {
        sfRooms.push(
          {
            id: "balcony_sf",
            name: "Upper Sky Balcony",
            type: "balcony",
            x: 2,
            z: 0,
            width: 12,
            depth: 3,
            height: 3.5,
            color: "#14b8a6",
            flooring: "Rustic Weather-proof Deck Tiles",
            features: ["Glass Balustrade"],
            windows: [],
            doors: [{ wall: "back", width: 3.5, leadsTo: "bed_master_sf" }],
          },
          {
            id: "bed_master_sf",
            name: "Penthouse Master Suite",
            type: "bedroom",
            x: 2,
            z: 3,
            width: 12,
            depth: 13,
            height: 10,
            color: "#ec4899",
            flooring: "Teak Hardwood Plank",
            features: ["Private Dressing Room", "Jacuzzi Bath Access"],
            windows: [{ wall: "left", width: 5, height: 5 }],
            doors: [
              { wall: "front", width: 3.5, leadsTo: "balcony_sf" },
              { wall: "back", width: 3, leadsTo: "staircase_sf" },
              { wall: "right", width: 3, leadsTo: "lounge_sf" },
            ],
          },
          {
            id: "staircase_sf",
            name: "Staircase to Sky Terrace",
            type: "living",
            x: 2,
            z: 16,
            width: 6.5,
            depth: 10,
            height: 10,
            color: "#64748b",
            flooring: "Marble Treads",
            features: ["Glass Balustrade"],
            windows: [{ wall: "left", width: 3, height: 6 }],
            doors: [
              { wall: "right", width: 3, leadsTo: "bath_master_sf" },
              { wall: "front", width: 3, leadsTo: "bed_master_sf" },
            ],
          },
          {
            id: "bath_master_sf",
            name: "Sky Bath & Spa",
            type: "bathroom",
            x: 8.5,
            z: 16,
            width: 5.5,
            depth: 10,
            height: 10,
            color: "#06b6d4",
            flooring: "Acid-Resistant Vitrified Tiles",
            features: ["Jacuzzi Tub", "Vanity Counter Sink", "Wall-Hung EWC"],
            windows: [{ wall: "back", width: 2, height: 2 }],
            doors: [{ wall: "left", width: 2.5, leadsTo: "staircase_sf" }],
          },
          {
            id: "lounge_sf",
            name: "Sky Entertainment Lounge",
            type: "living",
            x: 14,
            z: 3,
            width: 14,
            depth: 17,
            height: 10,
            color: "#3b82f6",
            flooring: "Polished Statuario Marble",
            features: ["Home Theatre Setup", "Panoramic Balcony Access"],
            windows: [{ wall: "right", width: 6, height: 6 }],
            doors: [{ wall: "left", width: 3, leadsTo: "bed_master_sf" }],
          },
          {
            id: "terrace_sf",
            name: "Rooftop Sky Deck",
            type: "terrace",
            x: 14,
            z: 20,
            width: 14,
            depth: 17,
            height: 3.5,
            color: "#14b8a6",
            flooring: "Rustic Weather-proof Deck Tiles",
            features: ["Open Sky Deck", "Glass Balustrade"],
            windows: [],
            doors: [{ wall: "front", width: 3, leadsTo: "lounge_sf" }],
          }
        );
      }
    }

    // Build Terrace Level (floorsCount >= 3)
    const tfRooms: RoomSpec[] = [];
    if (floorsCount >= 3) {
      if (isCompactPlot) {
        tfRooms.push(
          {
            id: "sky_lounge_tf",
            name: "Rooftop Sky Lounge & Gazebo",
            type: "terrace",
            x: 1,
            z: 1,
            width: 18,
            depth: 15,
            height: 3.5,
            color: "#475569",
            flooring: "Heat-Reflective Mosaic Tile & Decking",
            features: ["Wooden Pergola Trellis", "Weatherproof Outdoor Decking", "Rainwater Harvesting Inlets"],
            windows: [],
            doors: [{ wall: "back", width: 3, leadsTo: "mumty_tf" }],
          },
          {
            id: "mumty_tf",
            name: "Staircase Headroom / Mumty",
            type: "terrace",
            x: 11.5,
            z: 16,
            width: 7.5,
            depth: 7,
            height: 8,
            color: "#334155",
            flooring: "Vitrified Tile",
            features: ["Weatherproof Steel Door", "Overhead Water Tank Base"],
            windows: [],
            doors: [{ wall: "front", width: 3, leadsTo: "sky_lounge_tf" }],
          }
        );
      }
    }

    const floors: FloorSpec[] = [
      {
        floorNumber: 0,
        name: "Ground Floor",
        elevationYFt: 0,
        rooms: gfRooms,
      },
      ...(floorsCount >= 2
        ? [
            {
              floorNumber: 1,
              name: "First Floor",
              elevationYFt: 10,
              rooms: ffRooms,
            },
          ]
        : []),
      ...(floorsCount >= 3
        ? [
            {
              floorNumber: 2,
              name: "Second Floor",
              elevationYFt: 20,
              rooms: sfRooms,
            },
            ...(tfRooms.length > 0
              ? [
                  {
                    floorNumber: 3,
                    name: "Terrace Floor",
                    elevationYFt: 30,
                    rooms: tfRooms,
                  },
                ]
              : []),
          ]
        : []),
    ];

    const builtUpArea =
      gfRooms.reduce((acc, r) => acc + (r.type !== "balcony" && r.type !== "terrace" ? r.width * r.depth : 0), 0) +
      ffRooms.reduce((acc, r) => acc + (r.type !== "balcony" && r.type !== "terrace" ? r.width * r.depth : 0), 0) +
      sfRooms.reduce((acc, r) => acc + (r.type !== "balcony" && r.type !== "terrace" ? r.width * r.depth : 0), 0);

    const civilModel: CivilBuildingModelSpec = {
      type: "civil",
      plotWidthFt: plotWidth,
      plotLengthFt: plotLength,
      totalPlotAreaSqFt: plotArea,
      builtUpAreaSqFt: builtUpArea,
      floorsCount,
      bedroomsCount,
      bathroomsCount,
      hasParking,
      hasTerrace,
      hasBalcony,
      hasPool: hasPool || undefined,
      poolSpec: poolSpec,
      gardenSpec: gardenSpec,
      facadeStyle: facadeStyle,
      landscapingStyle: landscapingStyle,
      compoundWall: compoundWall,
      architecturalStyle: architecturalStyle,
      wallThicknessFt: 0.75, // 9-inch exterior walls
      floorHeightFt: 10,
      orientation: "North-Facing Entrance (Vastu & Solar Compliant)",
      floors,
      staircase: isCompactPlot
        ? {
            x: 1,
            z: 7,
            width: 6,
            depth: 10,
            type: "Dog-Legged RCC Cantilever with Glass Balustrade",
          }
        : {
            x: 2,
            z: 16,
            width: 6.5,
            depth: 10,
            type: "Dog-Legged RCC Cantilever with Glass Balustrade",
          },
      materials: {
        exteriorWalls: exteriorWallsMaterial,
        roofing: roofingMaterial,
        framing: framingMaterial,
        glazing: glazingMaterial,
        paintFinish: paintFinishMaterial,
        flooringPrimary: flooringPrimaryMaterial,
      },
      civilQuantityEstimates: [
        {
          material: "Structural Steel (Fe 500D TMT Rebars)",
          quantity: `${Math.round(builtUpArea * 0.0035)} - ${Math.round(builtUpArea * 0.0042)} Metric Tons`,
          unit: "MT",
          approxCostRange: "$5,200 - $6,800",
          coverage: "Footings, Columns, Plinth Beams, and Slab Reinforcements",
        },
        {
          material: "Portland Pozzolana / OPC 53 Cement",
          quantity: `${Math.round(builtUpArea * 0.42)} - ${Math.round(builtUpArea * 0.48)} Bags (50kg)`,
          unit: "Bags",
          approxCostRange: "$2,800 - $3,500",
          coverage: "Foundation, RCC Pouring, Brick Masonry & Internal/External Plastering",
        },
        {
          material: "AAC Blocks / Red Clay Bricks",
          quantity: `${Math.round(builtUpArea * 8.5)} Blocks`,
          unit: "Pieces",
          approxCostRange: "$1,800 - $2,400",
          coverage: "9-inch External Perimeter & 4.5-inch Internal Partition Walls",
        },
        {
          material: "River Sand / Manufactured Sand (M-Sand)",
          quantity: `${Math.round(builtUpArea * 0.045)} Tonnes`,
          unit: "Tonnes",
          approxCostRange: "$1,200 - $1,600",
          coverage: "Mortar Jointing and 2-Coat Sand-Face Plaster",
        },
        {
          material: "Vitrified & Marble Flooring Tiles",
          quantity: `${Math.round(builtUpArea * 1.15)} sq. ft`,
          unit: "Sq. Ft",
          approxCostRange: "$2,600 - $4,200",
          coverage: "Living, Bedrooms, Kitchen, Bathrooms & Exterior Balconies",
        },
      ],
      cameraWalkthroughPath: isCompactPlot
        ? [
            { x: 10, y: 12, z: -25, targetX: 10, targetY: 6, targetZ: 10, label: "Street Elevation & Modern Facade", durationSec: 3 },
            { x: 3, y: 5.5, z: -2, targetX: 3, targetY: 5.5, targetZ: 5, label: "Entrance Foyer & Portico", durationSec: 3 },
            { x: 6, y: 5.5, z: 9, targetX: 6, targetY: 5.5, targetZ: 16, label: "Living & Reception Hall", durationSec: 4 },
            { x: 6, y: 5.5, z: 18, targetX: 10, targetY: 5.5, targetZ: 19, label: "Modular Kitchen & Dining Nook", durationSec: 3 },
            { x: 14, y: 9, z: 10, targetX: 10, targetY: 12, targetZ: 10, label: "Staircase Flight to First Floor", durationSec: 3 },
            { x: 6, y: 15.5, z: 9, targetX: 6, targetY: 15.5, targetZ: 2, label: "First Floor Lounge & Scenic Balcony", durationSec: 4 },
            { x: 6, y: 15.5, z: 18, targetX: 12, targetY: 15.5, targetZ: 18, label: "Guest Bedroom Suite", durationSec: 3 },
            { x: 6, y: 25.5, z: 10, targetX: 10, targetY: 25.5, targetZ: 12, label: "Second Floor Master Bedroom Suite", durationSec: 4 },
            { x: 10, y: 35.5, z: 10, targetX: 10, targetY: 34, targetZ: 18, label: "Rooftop Sky Lounge & Pergola", durationSec: 4 },
            { x: 25, y: 38, z: -18, targetX: 10, targetY: 15, targetZ: 12, label: "Sunset Aerial Panoramic Vista", durationSec: 4 },
          ]
        : [
            { x: 15, y: 12, z: -25, targetX: 15, targetY: 5, targetZ: 10, label: "Street Elevation View", durationSec: 3 },
            { x: 8, y: 5, z: 2, targetX: 8, targetY: 5, targetZ: 8, label: "Car Porch & Main Entry", durationSec: 3 },
            { x: 18, y: 5, z: 8, targetX: 18, targetY: 5, targetZ: 14, label: "Living & Reception Hall", durationSec: 4 },
            { x: 18, y: 5, z: 25, targetX: 18, targetY: 5, targetZ: 28, label: "Modular Kitchen & Dining Island", durationSec: 3 },
            { x: 12, y: 15, z: 12, targetX: 10, targetY: 15, targetZ: 12, label: "First Floor Master Suite", durationSec: 4 },
            { x: 8, y: 14, z: 2, targetX: 8, targetY: 14, targetZ: -10, label: "Front Scenic Balcony View", durationSec: 3 },
            { x: 15, y: 20, z: 25, targetX: 15, targetY: 15, targetZ: 25, label: "Open-Air Roof Terrace & Pergola", durationSec: 4 },
          ],
      regulatoryDisclaimer:
        "CRITICAL NOTICE: This is an AI-generated architectural conceptual design. It does not constitute certified civil engineering blueprints, municipal sanction drawings, or soil-bearing structural certifications. Foundation design, shear walls, fire safety egress, plumbing, electrical conduit loads, and setback regulations MUST be verified by a licensed local architect and registered structural engineer prior to construction.",
    };

    deliverables = [
      {
        id: "deliv-3d-model",
        type: "3d_model",
        title: "Interactive 3D Architectural Model",
        purpose: "Full orbit, zoom, slice, layer toggle (roof, floors, rooms), and material inspector",
        status: "ready",
        format: "Three.js Parametric Scene",
        dependencies: ["modelSpecification"],
      },
      {
        id: "deliv-floor-plan",
        type: "floor_plan",
        title: "Coordinated 2D Architectural Floor Plans",
        purpose: "Top-down schematic showing room dimensions, door swings, and window alignments",
        status: "ready",
        format: "Vector Floor Plan SVG / Canvas",
        dependencies: ["modelSpecification"],
      },
      {
        id: "deliv-walkthrough-video",
        type: "video_walkthrough",
        title: "Exterior-to-Interior Cinematic Walkthrough",
        purpose: "Automated camera path orbiting the facade and gliding through key living areas with real-time video recorder",
        status: "ready",
        format: "Canvas Video Recording (WebM/MP4)",
        dependencies: ["deliv-3d-model"],
      },
      {
        id: "deliv-materials-cost",
        type: "materials_cost",
        title: "Civil Quantities & Material Finishes Board",
        purpose: "Steel, cement, masonry, and finish cost ranges with unit breakdowns",
        status: "ready",
        format: "Tabular Matrix with Specifications",
        dependencies: ["modelSpecification"],
      },
    ];

    modelSpecification = civilModel;
  } else if (category === "iot_hardware") {
    // --- IOT HARDWARE PROTOTYPE ---
    const iotModel: IoTPrototypeModelSpec = {
      type: "iot",
      enclosure: {
        widthMm: 120,
        depthMm: 80,
        heightMm: 45,
        material: "Flame-Retardant ABS Plastic with Silicone Gasket",
        ipRating: "IP67 Weatherproof / Dust-tight",
      },
      components: [
        {
          id: "mcu-esp32",
          name: "ESP32-S3 Dual-Core SoC",
          type: "Microcontroller",
          xMm: 20,
          yMm: 10,
          zMm: 20,
          color: "#0284c7",
          description: "240MHz Wi-Fi + BLE 5.0 wireless controller with 8MB PSRAM",
          pinConnections: ["GPIO4 (I2C SDA)", "GPIO5 (I2C SCL)", "GPIO12 (Relay Control)", "VCC 3.3V", "GND"],
        },
        {
          id: "sensor-soil",
          name: "Capacitive Soil Moisture Probe (V2.0)",
          type: "Sensor",
          xMm: 75,
          yMm: 10,
          zMm: 25,
          color: "#10b981",
          description: "Corrosion-resistant analog capacitive probe measuring soil dielectric permittivity",
          pinConnections: ["AOUT -> ESP32 GPIO34 (ADC1)", "VCC 3.3V", "GND"],
        },
        {
          id: "relay-pump",
          name: "Solid State Solenoid Valve Relay",
          type: "Actuator",
          xMm: 75,
          yMm: 10,
          zMm: 55,
          color: "#ef4444",
          description: "Optocoupled 5V/12V solid state relay switching 12V DC irrigation valve",
          pinConnections: ["IN -> ESP32 GPIO12", "DC+ 12V", "DC- GND", "NO Valve Line"],
        },
        {
          id: "power-solar",
          name: "Solar LiFePO4 Power Management & BMS",
          type: "Power",
          xMm: 20,
          yMm: 10,
          zMm: 55,
          color: "#f59e0b",
          description: "TP4056 MPPT solar battery charger with 3.2V 2500mAh 18650 cell",
          pinConnections: ["Solar Panel 6V IN", "BAT+ Cell", "OUT+ 3.3V LDO"],
        },
      ],
      wiringDiagram: [
        { fromComponent: "mcu-esp32", fromPin: "GPIO34", toComponent: "sensor-soil", toPin: "AOUT", wireColor: "#22c55e" },
        { fromComponent: "mcu-esp32", fromPin: "GPIO12", toComponent: "relay-pump", toPin: "IN", wireColor: "#ef4444" },
        { fromComponent: "power-solar", fromPin: "3.3V OUT", toComponent: "mcu-esp32", toPin: "VCC", wireColor: "#f59e0b" },
        { fromComponent: "power-solar", fromPin: "GND", toComponent: "mcu-esp32", toPin: "GND", wireColor: "#0f172a" },
      ],
      telemetryStreamDemo: [
        { sensor: "Soil Moisture VWC", unit: "% Volumetric", simulatedValues: [22.4, 21.8, 20.9, 19.5, 45.2, 58.0, 56.4] },
        { sensor: "Soil Temperature", unit: "°C", simulatedValues: [24.1, 24.3, 24.8, 25.2, 23.9, 23.5, 23.2] },
        { sensor: "Battery State of Charge", unit: "%", simulatedValues: [98, 97, 96, 95, 96, 98, 99] },
      ],
    };

    deliverables = [
      {
        id: "deliv-iot-3d",
        type: "3d_model",
        title: "3D Hardware Enclosure & Sensor Placement",
        purpose: "Explore the IP67 weatherproof casing, component PCB layout, and cable glands in 3D",
        status: "ready",
        format: "Three.js 3D Hardware Explorer",
        dependencies: ["modelSpecification"],
      },
      {
        id: "deliv-iot-wiring",
        type: "hardware_wiring",
        title: "Schematic Wiring & Pinout Diagram",
        purpose: "Pin-to-pin wiring matrix between ESP32, capacitive probe, solar BMS, and relay",
        status: "ready",
        format: "Interactive Pinout Map",
        dependencies: ["modelSpecification"],
      },
    ];

    modelSpecification = iotModel;
  } else if (category === "industrial_mechanical") {
    // --- INDUSTRIAL FACILITY PROTOTYPE ---
    const indModel: IndustrialLayoutModelSpec = {
      type: "industrial",
      facilityDimensions: { widthM: 60, depthM: 40, heightM: 8 },
      zones: [
        {
          id: "zone-production",
          name: "Automated Production & Assembly",
          type: "Production",
          xM: 5,
          zM: 5,
          widthM: 25,
          depthM: 20,
          color: "#0284c7",
          equipment: ["Robotic Workcells", "SMT Assembly Line", "Overhead Crane 5T"],
        },
        {
          id: "zone-storage",
          name: "High-Bay Raw Material Storage",
          type: "Storage",
          xM: 32,
          zM: 5,
          widthM: 23,
          depthM: 18,
          color: "#eab308",
          equipment: ["Pallet Racks (4-Tier)", "Narrow Aisle Forklift Route", "Barcode Scanner Hub"],
        },
        {
          id: "zone-dispatch",
          name: "Finished Goods Staging & Dispatch",
          type: "Dispatch",
          xM: 5,
          zM: 27,
          widthM: 30,
          depthM: 10,
          color: "#10b981",
          equipment: ["Roller Conveyor Feeder", "Dual Loading Docks", "Shrink-Wrap Station"],
        },
        {
          id: "zone-inspection",
          name: "Quality Assurance & Calibration Lab",
          type: "Inspection",
          xM: 37,
          zM: 25,
          widthM: 18,
          depthM: 12,
          color: "#8b5cf6",
          equipment: ["CMM Inspection Bed", "ESD-Safe Workbenches", "Cleanroom Air Shower"],
        },
      ],
      logisticsWorkflow: [
        "Raw materials enter via East Loading Dock -> Verified at Inbound Inspection",
        "Pallets transferred to Automated Storage Racks with FIFO routing",
        "Kitted subcomponents move via AGV to Production Line Workcells",
        "Finished assemblies pass Optical QA -> Boxed & Dispatched at South Loading Bay",
      ],
    };

    deliverables = [
      {
        id: "deliv-industrial-3d",
        type: "3d_model",
        title: "3D Facility Layout & Equipment Planner",
        purpose: "Explore warehouse zones, equipment clearance, and material traffic pathways in 3D",
        status: "ready",
        format: "Three.js Industrial Layout",
        dependencies: ["modelSpecification"],
      },
      {
        id: "deliv-process-flow",
        type: "process_layout",
        title: "Facility Logistics & Production Flow",
        purpose: "End-to-end material throughput flow from raw inbound to final customer shipping",
        status: "ready",
        format: "Interactive Workflow Diagram",
        dependencies: ["modelSpecification"],
      },
    ];

    modelSpecification = indModel;
  } else if (category === "business_service") {
    // --- BUSINESS & E-COMMERCE CONCEPT ---
    const busModel: BusinessConceptModelSpec = {
      type: "business",
      customerTouchpoints: [
        { stage: "Discovery", channel: "Instagram & TikTok Organic Video", action: "Sees artisan craft demo video", conversionGoal: "Click bio link to storefront (CTR 4.2%)" },
        { stage: "Evaluation", channel: "Interactive Product Showcase", action: "Browses 360° product photos & material origin stories", conversionGoal: "Add item to shopping bag (18%)" },
        { stage: "Checkout", channel: "1-Click Accelerated Checkout", action: "Apple Pay / Card with carbon-neutral shipping badge", conversionGoal: "Completed Order (68% funnel)" },
        { stage: "Unboxing", channel: "Eco-Packaging & QR Story Card", action: "Scans QR card to see artisan bio", conversionGoal: "Share on social media & review (22%)" },
      ],
      storefrontConcept: {
        brandName: title || "ArtisanCraft Studio",
        tagline: "Handcrafted with Soul. Designed for Modern Living.",
        heroPitch: "Every piece tells a story. Sustainably sourced, ethically crafted by master artisans.",
        productTiers: [
          { name: "Signature Ceramic Mug Set", price: "$48.00", features: ["Wheel-thrown stoneware", "Food-safe speckled glaze", "Dishwasher safe"] },
          { name: "Hand-Carved Walnut Cutting Board", price: "$85.00", features: ["Sustainably harvested wood", "Organic beeswax finish", "Juice groove channel"] },
          { name: "Artisan Collector's Bundle", price: "$160.00", features: ["Full kitchen set", "Custom monogram engraving", "Free international express"] },
        ],
      },
    };

    deliverables = [
      {
        id: "deliv-storefront-concept",
        type: "storefront_journey",
        title: "Interactive E-Commerce Storefront Concept",
        purpose: "Preview the customer-facing hero pitch, product gallery, and conversion checkout flow",
        status: "ready",
        format: "Interactive Storefront Prototype",
        dependencies: ["modelSpecification"],
      },
    ];

    modelSpecification = busModel;
  } else {
    // --- SOFTWARE & MOBILE APPLICATION (DEFAULT / MEDICAL APPT / ETC.) ---
    const isMedical = text.includes("medical") || text.includes("doctor") || text.includes("appointment");

    const screens: ScreenSpec[] = isMedical
      ? [
          {
            id: "screen-home",
            name: "Patient Dashboard",
            title: "Find & Book Doctors",
            purpose: "Browse medical specialties, upcoming consultations, and top-rated specialists",
            route: "/home",
            themeColor: "#0284c7",
            components: [
              { type: "header", label: "Good morning, Alex 🩺" },
              { type: "input", label: "Search cardiologist, pediatrician, clinic..." },
              { type: "card", label: "Upcoming: Dr. Sarah Lin (Cardiologist) - Tomorrow 10:00 AM" },
              { type: "list", label: "Specialties: Cardiology • Neurology • Orthopedics • Dermatology" },
            ],
          },
          {
            id: "screen-search",
            name: "Doctor Profile & Availability",
            title: "Dr. Sarah Lin, MD (Cardiologist)",
            purpose: "Inspect qualifications, patient reviews, clinical hospital affiliations, and available slots",
            route: "/doctor/profile",
            themeColor: "#0ea5e9",
            components: [
              { type: "avatar", label: "Dr. Sarah Lin (14 yrs experience, 4.9 ★, 820 reviews)" },
              { type: "card", label: "Consultation Fee: $45 (In-Person / Video Consult)" },
              { type: "button", label: "Select Available Slot (10:00 AM, 11:30 AM, 02:00 PM)", action: "navigate_booking" },
            ],
          },
          {
            id: "screen-booking",
            name: "Appointment Confirmation",
            title: "Review & Confirm Booking",
            purpose: "Upload medical reports, enter symptoms, and confirm with insurance / co-pay",
            route: "/booking/confirm",
            themeColor: "#10b981",
            components: [
              { type: "input", label: "Reason for visit: 'Chest tightness after exertion'" },
              { type: "card", label: "HIPAA Compliant Encrypted Telehealth Link Generated" },
              { type: "button", label: "Confirm Appointment & Add to Calendar", action: "confirm" },
            ],
          },
        ]
      : [
          {
            id: "screen-dash",
            name: "Core Application Dashboard",
            title: title || "System Control Console",
            purpose: "Primary user command center displaying operational metrics and quick actions",
            route: "/dashboard",
            themeColor: "#0284c7",
            components: [
              { type: "header", label: title || "Platform Control" },
              { type: "chart", label: "Real-Time Telemetry & Throughput (99.98% SLA)" },
              { type: "list", label: "Active Project Workspaces & Cloud Deployments" },
              { type: "button", label: "Trigger Execution Workflow" },
            ],
          },
          {
            id: "screen-details",
            name: "Entity Details & Workspace",
            title: "Detailed Inspection View",
            purpose: "Inspect component properties, telemetry charts, and operational controls",
            route: "/inspect",
            themeColor: "#8b5cf6",
            components: [
              { type: "header", label: "Component Inspector" },
              { type: "card", label: "Runtime Status: Active • Memory: 210MB • Latency: 42ms" },
              { type: "button", label: "Export Audit Report" },
            ],
          },
        ];

    const softModel: SoftwarePrototypeModelSpec = {
      type: "software",
      platform: isMedical ? "Mobile (iOS/Android)" : "Web Application",
      screens,
      userFlow: [
        { from: "screen-home", to: "screen-search", trigger: "User selects specialist category" },
        { from: "screen-search", to: "screen-booking", trigger: "User picks available calendar slot" },
      ],
      primaryBrandColor: isMedical ? "#0284c7" : "#00f0ff",
    };

    deliverables = [
      {
        id: "deliv-ui-prototype",
        type: "ui_mockup",
        title: "Interactive Mobile / Web Prototype Simulator",
        purpose: "Simulate live screen navigation, interactive inputs, and design system tokens",
        status: "ready",
        format: "Interactive Prototype Device Frame",
        dependencies: ["modelSpecification"],
      },
    ];

    modelSpecification = softModel;
  }

  const visualPlan: VisualPlan = {
    projectCategory: category,
    categoryLabel,
    subCategory: domain,
    physicalOrDigital,
    primaryVisualType:
      category === "civil_construction"
        ? "3D Parametric Building & Coordinated Floor Plan"
        : category === "iot_hardware"
        ? "3D Hardware Enclosure & Pinout Wiring Map"
        : category === "industrial_mechanical"
        ? "3D Industrial Facility Layout"
        : category === "business_service"
        ? "Storefront Concept & Journey"
        : "Interactive Device Prototype & Screens",
    deliverables,
    missingInformation:
      category === "civil_construction"
        ? [
            "Exact municipality setbacks (front, rear, side clearances)",
            "Soil bearing capacity (SBC) report for foundation depth",
            "Local building height restrictions (FSI / FAR limits)",
          ]
        : [],
    assumptions:
      category === "civil_construction"
        ? [
            "Standard residential soil bearing capacity of 150 kN/m² assumed for conceptual footings.",
            "Standard floor-to-floor height of 10 feet used across all levels.",
            "RCC column-and-beam framed structure assumed for cost estimation.",
          ]
        : [
            "Default standard responsive theme tokens applied.",
            "Standard cloud PaaS tier assumed for runtime costs.",
          ],
  };

  const visualDeliverables: VisualDeliverablesBundle = {
    visualPlan,
    modelSpecification,
  };

  return {
    visualPlan,
    modelSpecification,
    visualDeliverables,
  };
}
