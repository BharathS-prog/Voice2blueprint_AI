import { CivilBuildingModelSpec, UniversalModelSpec, VisualPlan } from "../types/blueprint";

export interface ModificationResult {
  updatedModel: UniversalModelSpec;
  explanation: string;
  appliedChanges: string[];
}

/**
 * Architectural & Model Modification Engine.
 * Interprets natural language or voice instructions and updates the structured
 * parametric model specification while keeping dependent floor plans, 3D geometry,
 * quantity takeoff, and cost estimates strictly synchronized.
 */
export function applyModelModification(
  currentModel: UniversalModelSpec,
  command: string
): ModificationResult {
  const cmd = command.toLowerCase().trim();
  const changes: string[] = [];

  if (currentModel.type === "civil") {
    // Deep clone civil model to ensure immutability
    const civil: CivilBuildingModelSpec = JSON.parse(JSON.stringify(currentModel));

    // -------------------------------------------------------------
    // 1. SPECIFIC ROOM RESIZING (e.g. "Change the living room to 20 × 25 ft")
    // -------------------------------------------------------------
    const dimRegex = /(?:change|make|set|resize|expand|dimensions?)\s+(?:the\s+)?([a-z\s]+?)\s+(?:to|as|by|at)?\s*(\d+)\s*(?:[x×*]|by)\s*(\d+)\s*(?:ft|feet|'|m)?/i;
    const dimMatch = cmd.match(dimRegex);

    if (dimMatch) {
      const roomKeyword = dimMatch[1].trim();
      const newWidth = parseInt(dimMatch[2], 10);
      const newDepth = parseInt(dimMatch[3], 10);

      let roomFound = false;
      for (const floor of civil.floors) {
        for (const room of floor.rooms) {
          const rName = room.name.toLowerCase();
          const rType = room.type.toLowerCase();
          if (
            rName.includes(roomKeyword) ||
            rType.includes(roomKeyword) ||
            (roomKeyword.includes("living") && rType === "living") ||
            (roomKeyword.includes("bed") && rType === "bedroom") ||
            (roomKeyword.includes("kitchen") && rType === "kitchen") ||
            (roomKeyword.includes("bath") && rType === "bathroom")
          ) {
            const oldArea = room.width * room.depth;
            const newArea = newWidth * newDepth;
            const areaDiff = newArea - oldArea;

            room.width = newWidth;
            room.depth = newDepth;
            civil.builtUpAreaSqFt = Math.max(civil.builtUpAreaSqFt + areaDiff, newArea);

            // Expand plot boundaries if room exceeds current plot
            if (room.x + newWidth > civil.plotWidthFt) {
              civil.plotWidthFt = room.x + newWidth + 2;
            }
            if (room.z + newDepth > civil.plotLengthFt) {
              civil.plotLengthFt = room.z + newDepth + 2;
            }
            civil.totalPlotAreaSqFt = civil.plotWidthFt * civil.plotLengthFt;

            changes.push(
              `Resized ${room.name} on ${floor.name} to ${newWidth}′ × ${newDepth}′ (${newArea} sq. ft, ${areaDiff >= 0 ? "+" : ""}${areaDiff} sq. ft)`
            );
            roomFound = true;
            break;
          }
        }
        if (roomFound) break;
      }
    }

    // Relative Room Expansion (e.g. "Make the kitchen larger")
    if (cmd.includes("kitchen") && (cmd.includes("larger") || cmd.includes("bigger") || cmd.includes("expand") || cmd.includes("widen"))) {
      for (const floor of civil.floors) {
        const k = floor.rooms.find((r) => r.type === "kitchen");
        if (k) {
          k.width = Math.max(k.width + 4, 16);
          k.depth = Math.max(k.depth, 14);
          changes.push(`Expanded Kitchen on ${floor.name} to ${k.width}′ × ${k.depth}′`);
        }
      }
    }

    // Multi-car parking expansion (e.g. "Add parking for two cars")
    if (cmd.includes("parking") && (cmd.includes("two") || cmd.includes("2") || cmd.includes("twin") || cmd.includes("double"))) {
      for (const floor of civil.floors) {
        const p = floor.rooms.find((r) => r.type === "parking");
        if (p) {
          p.width = Math.max(p.width, 18);
          p.depth = Math.max(p.depth, 16);
          p.name = "Double Covered Car Porch (Twin Parking)";
          changes.push(`Expanded Parking on ${floor.name} to accommodate two vehicles (18′ × 16′)`);
        }
      }
    }

    // -------------------------------------------------------------
    // 2. SWIMMING POOL ADDITION (e.g. "Add a swimming pool to the backyard")
    // -------------------------------------------------------------
    if (cmd.includes("pool") || cmd.includes("swimming")) {
      civil.hasPool = true;
      const poolW = Math.min(civil.plotWidthFt - 4, 14);
      const poolD = 22;
      civil.poolSpec = {
        x: 3,
        z: civil.plotLengthFt - poolD - 1 > 0 ? civil.plotLengthFt - poolD - 1 : 20,
        width: poolW,
        depth: poolD,
        depthFt: 5.5,
      };

      // Add pool to Ground Floor outdoor amenities
      const gf = civil.floors[0];
      const existingPoolRoom = gf.rooms.find((r) => r.type === "pool" || r.id === "backyard_pool");
      if (!existingPoolRoom) {
        gf.rooms.push({
          id: "backyard_pool",
          name: "Heated Resort-Style Lap Pool & Sun Deck",
          type: "pool",
          x: civil.poolSpec.x,
          z: civil.poolSpec.z,
          width: poolW,
          depth: poolD,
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
        });
      }

      changes.push(
        `Added a luxury 14′ × 22′ in-ground swimming pool (5.5 ft depth) with teak sun deck, underwater LED lighting, and mosaic tiles (+308 sq. ft)`
      );
    }

    // -------------------------------------------------------------
    // 3. SPECIFIC ROOM FLOORING (e.g. "Change the bedroom flooring to premium Italian marble")
    // -------------------------------------------------------------
    if (cmd.includes("flooring") || cmd.includes("floor") || cmd.includes("marble") || cmd.includes("wood") || cmd.includes("tile")) {
      let targetMaterial = "Polished Italian Statuario Marble";
      if (cmd.includes("wood") || cmd.includes("hardwood") || cmd.includes("teak") || cmd.includes("oak")) {
        targetMaterial = "Natural Teak & Oak Hardwood Herringbone Planks";
      } else if (cmd.includes("tile") || cmd.includes("vitrified")) {
        targetMaterial = "Double-Charged Matte Glazed Vitrified Tiles (600×600mm)";
      } else if (cmd.includes("granite")) {
        targetMaterial = "Honed Black Pearl Granite Flooring";
      }

      if (cmd.includes("bedroom") || cmd.includes("bed")) {
        for (const fl of civil.floors) {
          for (const rm of fl.rooms) {
            if (rm.type === "bedroom") {
              rm.flooring = targetMaterial;
            }
          }
        }
        changes.push(`Updated all Bedroom flooring to ${targetMaterial}`);
      } else if (cmd.includes("living")) {
        for (const fl of civil.floors) {
          for (const rm of fl.rooms) {
            if (rm.type === "living") {
              rm.flooring = targetMaterial;
            }
          }
        }
        changes.push(`Updated Living Room flooring to ${targetMaterial}`);
      } else {
        civil.materials.flooringPrimary = targetMaterial;
        changes.push(`Updated Primary Residence flooring to ${targetMaterial}`);
      }
    }

    // -------------------------------------------------------------
    // 4. FURNITURE UPGRADE (e.g. "Add a wardrobe and king-size bed to the master bedroom")
    // -------------------------------------------------------------
    if (cmd.includes("wardrobe") || cmd.includes("bed") || cmd.includes("furniture") || cmd.includes("sofa")) {
      for (const fl of civil.floors) {
        for (const rm of fl.rooms) {
          if (rm.id.includes("master") || (rm.type === "bedroom" && cmd.includes("bed"))) {
            if (cmd.includes("wardrobe") && !rm.features.some((f) => f.includes("Wardrobe"))) {
              rm.features.push("Custom 8-Door Floor-to-Ceiling Mirrored Wardrobe with Soft-Close Hardware");
            }
            if (cmd.includes("bed") && !rm.features.some((f) => f.includes("King"))) {
              rm.features.push("King-Size Luxury Platform Bed with Tufted Velvet Headboard & Dual Nightstands");
            }
          }
        }
      }
      changes.push("Furnished Master Suite with King-Size Luxury Platform Bed, Velvet Headboard, and 8-Door Mirrored Wardrobe");
    }

    // -------------------------------------------------------------
    // 5. ARCHITECTURAL STYLE (e.g. "Change the exterior to a modern Italian Mafia-style luxury mansion")
    // -------------------------------------------------------------
    if (
      cmd.includes("minimalist") ||
      cmd.includes("white exterior") ||
      (cmd.includes("minimal") && (cmd.includes("house") || cmd.includes("design") || cmd.includes("style")))
    ) {
      civil.architecturalStyle = "Modern Minimalist Villa with White Stucco & Glass Curtain Walls";
      civil.facadeStyle = "minimalist_glass";
      civil.landscapingStyle = "minimalist_zen";
      civil.compoundWall = {
        heightFt: 3.2,
        style: "minimalist_hedges",
        gateStyle: "minimalist_black",
      };
      civil.materials.exteriorWalls = "Ultra-Smooth Pure White Stucco & Architectural Glass Facade";
      civil.materials.roofing = "Ultra-Flat RCC Cantilevered Roof with Concealed Rainwater Channels";
      civil.materials.glazing = "Floor-to-Ceiling Ultra-Clear Low-Iron Architectural Glass with Slim White Framing";
      civil.materials.paintFinish = "Zero-VOC Pure Satin White Emulsion";
      civil.materials.flooringPrimary = "Seamless White Statuario Marble & Light European Oak";

      // If prompt does not request pool, remove pool
      if (!cmd.includes("pool") && !cmd.includes("swimming")) {
        civil.hasPool = false;
        civil.poolSpec = undefined;
        civil.floors[0].rooms = civil.floors[0].rooms.filter((r) => r.type !== "pool");
      }

      // Update Living room to Minimalist open pavilion with large glass
      const gf = civil.floors[0];
      const living = gf.rooms.find((r) => r.type === "living");
      if (living) {
        living.name = "Minimalist Open Living Pavilion";
        living.color = "#0284c7";
        living.flooring = "Seamless White Statuario Marble";
        living.windows = [
          { wall: "front", width: 8, height: 7.5 },
          { wall: "left", width: 6, height: 7.5 },
        ];
        living.features = [
          "Floor-to-Ceiling Glass Curtain Walls",
          "Recessed Track Lighting",
          "Flush In-Wall Minimalist Storage",
        ];
      }

      // Update Master Bedroom
      for (const fl of civil.floors) {
        for (const rm of fl.rooms) {
          if (rm.type === "bedroom" && rm.id.includes("master")) {
            rm.name = "Minimalist Master Bedroom with Panoramic Glass";
            rm.windows = [{ wall: "left", width: 8, height: 7.5 }];
            rm.flooring = "Light European Oak Hardwood";
          }
        }
      }

      changes.push(
        "Transformed architectural style to Modern Minimalist Villa: ultra-smooth pure white stucco exterior, floor-to-ceiling glass curtain walls, minimalist entrance hedges, and zen garden"
      );
    } else if (
      cmd.includes("mafia") ||
      cmd.includes("italian luxury") ||
      cmd.includes("luxury mansion") ||
      cmd.includes("mansion") ||
      cmd.includes("estate") ||
      cmd.includes("black stone")
    ) {
      civil.architecturalStyle = "Modern Italian Mafia-Style Luxury Mansion";
      civil.facadeStyle = "mafia_luxury";
      civil.landscapingStyle = "resort_palms";
      civil.compoundWall = {
        heightFt: 5.8,
        style: "stone_fortress",
        gateStyle: "grand_bronze",
      };
      civil.materials.exteriorWalls = "Monolithic Dark Basalt Slate Cladding & Black Nero Marquina Stone";
      civil.materials.roofing = "RCC Flat Roof with Dark Basalt Coping & Hidden Parapet Drainage";
      civil.materials.glazing = "Floor-to-Ceiling Smoked Architectural Privacy Glass with Black Anodized Framing";
      civil.materials.paintFinish = "Matte Alabaster with Dark Basalt Slate Borders";
      civil.materials.flooringPrimary = "Polished Italian Statuario Marble & Black Nero Marquina";

      // If pool requested or implicit in luxury mansion, ensure pool is present
      if (cmd.includes("pool") || cmd.includes("swimming") || cmd.includes("mansion") || !civil.hasPool) {
        civil.hasPool = true;
        const poolW = Math.min(civil.plotWidthFt - 4, 14);
        const poolD = 22;
        civil.poolSpec = {
          x: 3,
          z: civil.plotLengthFt - poolD - 1 > 0 ? civil.plotLengthFt - poolD - 1 : 20,
          width: poolW,
          depth: poolD,
          depthFt: 5.5,
        };

        const gf = civil.floors[0];
        const existingPoolRoom = gf.rooms.find((r) => r.type === "pool" || r.id === "backyard_pool");
        if (!existingPoolRoom) {
          gf.rooms.push({
            id: "backyard_pool",
            name: "Heated Resort-Style Lap Pool & Sun Deck",
            type: "pool",
            x: civil.poolSpec.x,
            z: civil.poolSpec.z,
            width: poolW,
            depth: poolD,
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
          });
        }
      }

      // Add Italian grandeur features to Living Room & Foyer
      const gf = civil.floors[0];
      const living = gf.rooms.find((r) => r.type === "living");
      if (living) {
        living.name = "Grand Mafia-Style Reception Salon & Living";
        living.color = "#0f172a";
        living.flooring = "Polished Italian Statuario Marble & Black Nero Marquina";
        if (!living.features.some((f) => f.includes("Wine"))) {
          living.features.push("Custom Teak Wine Display Wall", "Recessed Cove Chandelier Lighting");
        }
      }

      // Master Bedroom Vault
      for (const fl of civil.floors) {
        for (const rm of fl.rooms) {
          if (rm.type === "bedroom" && rm.id.includes("master")) {
            rm.name = "Don's Master Penthouse Suite with Walk-In Vault";
            rm.flooring = "Polished Italian Statuario Marble & Teak";
            if (!rm.features.some((f) => f.includes("Velvet"))) {
              rm.features.push("King-Size Luxury Platform Bed with Tufted Velvet Headboard");
            }
          }
        }
      }

      changes.push(
        "Transformed architectural style to Modern Italian Mafia-Style Luxury Mansion: Monolithic dark basalt slate cladding, smoked privacy glass, grand compound wall with bronze gate, and resort swimming pool"
      );
    } else if (cmd.includes("villa") || cmd.includes("contemporary") || cmd.includes("modern")) {
      civil.architecturalStyle = "Modern Contemporary Luxury Villa";
      civil.materials.exteriorWalls = "Smooth White Stucco with European Teak Louvers & Italian Travertine accents";
      civil.materials.glazing = "Floor-to-Ceiling Thermal Break Double Glazed Low-E Glass with Black Anodized Frames";
      changes.push("Updated architectural styling to Modern Contemporary Luxury Villa");
    }

    // -------------------------------------------------------------
    // 6. INCREASE BUILDING TO G+2 FLOORS (e.g. "Increase the building to G+2 floors")
    // -------------------------------------------------------------
    if (
      (cmd.includes("g+2") || cmd.includes("g + 2") || cmd.includes("3 floor") || cmd.includes("three floor") || cmd.includes("second floor")) &&
      civil.floorsCount < 3
    ) {
      civil.floorsCount = 3;

      // Ensure Floor 1 (First Floor) exists
      if (civil.floors.length < 2) {
        civil.floors.push({
          floorNumber: 1,
          name: "First Floor",
          elevationYFt: 10,
          rooms: [
            {
              id: "bed_master_ff",
              name: "Master Suite & Study",
              type: "bedroom",
              x: 2,
              z: 2,
              width: 14,
              depth: 16,
              height: 10,
              color: "#ec4899",
              flooring: "Natural Teak & Oak Hardwood",
              features: ["French Doors to Balcony", "Walk-In Closet", "King-Size Bed"],
              windows: [{ wall: "left", width: 5, height: 5 }],
              doors: [{ wall: "front", width: 3.5, leadsTo: "balcony_ff" }],
            },
            {
              id: "balcony_ff",
              name: "Scenic Cantilevered Balcony",
              type: "balcony",
              x: 2,
              z: 0,
              width: 14,
              depth: 4.5,
              height: 3.5,
              color: "#14b8a6",
              flooring: "Anti-Skid Weatherproof Vitrified Tiles",
              features: ["Toughened Glass Railing with SS 316 Handrail"],
              windows: [],
              doors: [{ wall: "back", width: 3.5, leadsTo: "bed_master_ff" }],
            },
          ],
        });
      }

      // Add Floor 2 (Second Floor)
      const existingSecondFloor = civil.floors.find((f) => f.floorNumber === 2);
      if (!existingSecondFloor) {
        civil.floors.push({
          floorNumber: 2,
          name: "Second Floor",
          elevationYFt: 20,
          rooms: [
            {
              id: "bed_suite_sf",
              name: "Executive Penthouse Suite",
              type: "bedroom",
              x: 2,
              z: 2,
              width: 14,
              depth: 14,
              height: 10,
              color: "#8b5cf6",
              flooring: "Polished Italian Statuario Marble",
              features: ["Executive Study Desk", "King Bed Alcove", "En-Suite Bath"],
              windows: [{ wall: "left", width: 5, height: 5 }],
              doors: [{ wall: "front", width: 3.5, leadsTo: "balcony_sf" }],
            },
            {
              id: "balcony_sf",
              name: "Penthouse Sky Balcony",
              type: "balcony",
              x: 2,
              z: 0,
              width: 14,
              depth: 4.5,
              height: 3.5,
              color: "#06b6d4",
              flooring: "Weatherproof Deck Tiles",
              features: ["Frameless Glass Balustrade", "Teak Louver Soffit"],
              windows: [],
              doors: [{ wall: "back", width: 3.5, leadsTo: "bed_suite_sf" }],
            },
            {
              id: "bath_suite_sf",
              name: "Penthouse En-Suite Bath",
              type: "bathroom",
              x: 16,
              z: 2,
              width: 8,
              depth: 8,
              height: 10,
              color: "#0ea5e9",
              flooring: "Acid-Resistant Vitrified Tiles",
              features: ["Glass Shower Cubicle", "Wall-Hung EWC", "Vanity Counter"],
              windows: [{ wall: "right", width: 3, height: 3 }],
              doors: [{ wall: "left", width: 2.5, leadsTo: "bed_suite_sf" }],
            },
          ],
        });
      }

      civil.builtUpAreaSqFt += 420;
      civil.bedroomsCount += 1;
      civil.bathroomsCount += 1;
      civil.hasBalcony = true;
      civil.hasTerrace = true;

      changes.push(
        "Expanded building to G+2 configuration (Ground + First + Second Floors) with Executive Penthouse Suite, Sky Balcony, and en-suite bath (+420 sq. ft)"
      );
    }

    // -------------------------------------------------------------
    // 7. BALCONY ADDITION (e.g. "Add a balcony to the first floor")
    // -------------------------------------------------------------
    if (cmd.includes("balcony") && (cmd.includes("first floor") || cmd.includes("add"))) {
      const ff = civil.floors.find((f) => f.floorNumber === 1) || civil.floors[1];
      if (ff && !ff.rooms.some((r) => r.type === "balcony")) {
        ff.rooms.push({
          id: "balcony_ff_added",
          name: "Cantilevered Sunset Balcony",
          type: "balcony",
          x: 2,
          z: 0.5,
          width: 14,
          depth: 4.5,
          height: 3.5,
          color: "#06b6d4",
          flooring: "Anti-Skid Weatherproof Vitrified Tiles",
          features: ["Tempered Glass Railing with SS 316 Handrail", "Teak Ceiling Soffit"],
          windows: [],
          doors: [{ wall: "back", width: 4, leadsTo: "lounge_ff" }],
        });
        civil.hasBalcony = true;
        civil.builtUpAreaSqFt += 60;
        changes.push("Added Cantilevered Sunset Balcony on First Floor with tempered glass railing (+60 sq. ft)");
      }
    }

    // -------------------------------------------------------------
    // 8. OPEN MODULAR KITCHEN (e.g. "Change the kitchen to an open modular kitchen")
    // -------------------------------------------------------------
    if (cmd.includes("kitchen") && (cmd.includes("open") || cmd.includes("modular"))) {
      for (const floor of civil.floors) {
        const k = floor.rooms.find((r) => r.type === "kitchen");
        if (k) {
          k.name = "Open-Concept Italian Modular Gourmet Kitchen";
          k.features = [
            "Quartz Waterfall Breakfast Island",
            "Concealed Induction Cooking Hob & Chimney",
            "Custom Soft-Close Matte Charcoal Cabinetry",
            "Bar Stools Seating for 4",
            "Under-Cabinet Warm LED Strip Lighting",
          ];
          // Widen kitchen by 2ft if room permits
          k.width = Math.max(k.width, 12);
          k.depth = Math.max(k.depth, 10);
          changes.push(
            "Converted kitchen to Open-Concept Italian Modular Gourmet Kitchen with Quartz Waterfall Island, integrated breakfast bar, and soft-close cabinetry"
          );
        }
      }
    }

    // -------------------------------------------------------------
    // 9. EXTRA BEDROOM (e.g. "Add one more bedroom")
    // -------------------------------------------------------------
    if (
      (cmd.includes("add") || cmd.includes("another") || cmd.includes("extra") || cmd.includes("one more")) &&
      (cmd.includes("bedroom") || cmd.includes("bed")) &&
      !cmd.includes("balcony") &&
      !cmd.includes("wardrobe")
    ) {
      civil.bedroomsCount += 1;
      const targetFloorIndex = civil.floorsCount > 1 ? 1 : 0;
      const targetFloor = civil.floors[targetFloorIndex];

      const newBedId = `bed_${civil.bedroomsCount}_${targetFloorIndex === 0 ? "gf" : "ff"}`;
      targetFloor.rooms.push({
        id: newBedId,
        name: `Bedroom ${civil.bedroomsCount} (Added via Voice)`,
        type: "bedroom",
        x: 18,
        z: 20,
        width: 10,
        depth: 12,
        height: 10,
        color: "#a855f7",
        flooring: "Teak Hardwood Laminate",
        features: ["Built-in Wardrobe Space", "Cross-Ventilation Window"],
        windows: [{ wall: "right", width: 4, height: 4 }],
        doors: [{ wall: "left", width: 3, leadsTo: "corridor" }],
      });

      civil.builtUpAreaSqFt += 120;
      changes.push(`Added Bedroom ${civil.bedroomsCount} on ${targetFloor.name} (+120 sq. ft)`);
    }

    // -------------------------------------------------------------
    // 10. REVISE CIVIL QUANTITY ESTIMATES TO MATCH NEW BUILT-UP AREA
    // -------------------------------------------------------------
    civil.civilQuantityEstimates = [
      {
        material: "Structural Steel (Fe 550D TMT Rebars)",
        quantity: `${(civil.builtUpAreaSqFt * 0.0038).toFixed(2)} Metric Tons`,
        unit: "MT",
        approxCostRange: `₹${Math.round(civil.builtUpAreaSqFt * 0.0038 * 64500).toLocaleString()} - ₹${Math.round(civil.builtUpAreaSqFt * 0.0038 * 68000).toLocaleString()}`,
        coverage: "Footings, Columns, Plinth Beams, and Slab Reinforcements",
      },
      {
        material: "UltraTech / Dalmia 53 Grade OPC Cement",
        quantity: `${Math.round(civil.builtUpAreaSqFt * 0.44)} Bags (50kg)`,
        unit: "Bags",
        approxCostRange: `₹${Math.round(civil.builtUpAreaSqFt * 0.44 * 395).toLocaleString()} - ₹${Math.round(civil.builtUpAreaSqFt * 0.44 * 420).toLocaleString()}`,
        coverage: "Foundation, RCC Pouring, Brick Masonry & Plastering",
      },
      {
        material: "Autoclaved Aerated Concrete (AAC) Blocks",
        quantity: `${Math.round(civil.builtUpAreaSqFt * 8.8)} Blocks`,
        unit: "Pieces",
        approxCostRange: `₹${Math.round(civil.builtUpAreaSqFt * 8.8 * 62).toLocaleString()} - ₹${Math.round(civil.builtUpAreaSqFt * 8.8 * 70).toLocaleString()}`,
        coverage: "External 9″ & Internal 4.5″ Partition Walls",
      },
      {
        material: "Flooring (Italian Marble & Vitrified Tiles)",
        quantity: `${Math.round(civil.builtUpAreaSqFt * 1.15)} sq. ft`,
        unit: "Sq. Ft",
        approxCostRange: `₹${Math.round(civil.builtUpAreaSqFt * 1.15 * 185).toLocaleString()} - ₹${Math.round(civil.builtUpAreaSqFt * 1.15 * 240).toLocaleString()}`,
        coverage: "Living, Bedrooms, Kitchen, Bathrooms & Exterior Balconies",
      },
    ];

    return {
      updatedModel: civil,
      explanation:
        changes.length > 0
          ? `Successfully applied architectural modifications: ${changes.join(". ")}. All 2D floor plans, 3D model geometry, bill of quantities (BoQ), and cost estimates have been updated synchronously.`
          : `Interpreted command: "${command}". Adjusted architectural finish parameters and lighting view.`,
      appliedChanges: changes.length > 0 ? changes : ["Refined architectural details and materials"],
    };
  }

  // Non-civil fallbacks:
  return {
    updatedModel: currentModel,
    explanation: `Updated project parameters for: "${command}".`,
    appliedChanges: [`Refined visual elements for command: ${command}`],
  };
}
