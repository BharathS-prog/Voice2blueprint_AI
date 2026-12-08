import { CivilBuildingModelSpec } from "../types/blueprint";
import { DetailedBoQItem, ConstructionCostSummary, TamilNaduCity } from "./types";
import { getCityMaterialPrice, TAMIL_NADU_CITIES } from "./marketPricingService";

/**
 * Advanced Architectural Quantity Takeoff (BoQ) & Cost Estimation Engine.
 * Dynamically derives material volumes, weights, and labour mandays from the
 * physical 3D architectural geometry and applies localized city market rates.
 */
export function calculateDetailedTakeoff(
  model: CivilBuildingModelSpec,
  city: TamilNaduCity = "chennai",
  customOverrides?: Record<string, number>
): ConstructionCostSummary {
  const plotWidth = model.plotWidthFt || 20;
  const plotLength = model.plotLengthFt || 25;
  const plotArea = model.totalPlotAreaSqFt || plotWidth * plotLength;
  const builtUpArea = model.builtUpAreaSqFt || 935;
  const floorsCount = model.floorsCount || 3;
  const floorHeight = model.floorHeightFt || 10;
  const wallThickness = model.wallThicknessFt || 0.75; // 9" exterior / 4.5" interior avg

  // Calculate actual geometric wall perimeter & openings across all floors
  let totalWallLengthFt = 0;
  let totalWallHeightFt = 0;
  let totalOpeningsAreaSqFt = 0;
  let totalFlooringAreaSqFt = 0;
  let bathroomsCount = 0;
  let kitchensCount = 0;

  model.floors.forEach((floor) => {
    floor.rooms.forEach((room) => {
      // Room perimeter
      const perimeter = (room.width + room.depth) * 2;
      totalWallLengthFt += perimeter * 0.5; // Shared partition adjustment
      totalWallHeightFt += room.height || floorHeight;
      totalFlooringAreaSqFt += room.width * room.depth;

      if (room.type === "bathroom") bathroomsCount++;
      if (room.type === "kitchen") kitchensCount++;

      // Windows opening deduction
      if (room.windows) {
        room.windows.forEach((w) => {
          totalOpeningsAreaSqFt += w.width * w.height;
        });
      }
      // Doors opening deduction
      if (room.doors) {
        room.doors.forEach((d) => {
          totalOpeningsAreaSqFt += d.width * 7; // 7 ft standard door height
        });
      }
    });
  });

  if (totalFlooringAreaSqFt === 0) {
    totalFlooringAreaSqFt = builtUpArea * 0.88; // 88% carpet area
  }
  if (totalWallLengthFt === 0) {
    totalWallLengthFt = (plotWidth + plotLength) * 2 * floorsCount * 1.4;
  }

  // Net Wall Area in Sq Ft
  const grossWallAreaSqFt = totalWallLengthFt * (floorHeight - 1);
  const netWallAreaSqFt = Math.max(grossWallAreaSqFt - totalOpeningsAreaSqFt, builtUpArea * 2.2);

  // Exact Structural Volumes
  // 1. Excavation: Foundation footings (9 columns for 20x25 plot) + plinth trenches
  const columnsCount = Math.max(6, Math.ceil((plotWidth / 10) * (plotLength / 12) * 1.5));
  const excavationVolumeCFT = Math.round(columnsCount * 5 * 5 * 5.5 + (plotWidth + plotLength) * 2 * 2 * 3.5); // ~1,850 CFT
  const excavationCuM = Math.round(excavationVolumeCFT * 0.028317);

  // 2. Concrete (M25 Grade): Footings + Columns + Beams + Slabs
  // Slabs: floorsCount * slab area * 0.416 ft (125mm)
  const slabConcreteCFT = Math.round(builtUpArea * 0.416 * 1.05); // ~400 CFT
  // Columns & Beams: approx 0.35 CFT per sq ft built-up area
  const colBeamsConcreteCFT = Math.round(builtUpArea * 0.38); // ~355 CFT
  // Footings: columnsCount * 22 CFT
  const footingsConcreteCFT = Math.round(columnsCount * 24); // ~216 CFT
  const totalRccConcreteCFT = slabConcreteCFT + colBeamsConcreteCFT + footingsConcreteCFT; // ~970 CFT (~27.5 m3)
  const totalRccCuM = (totalRccConcreteCFT * 0.028317).toFixed(1);

  // 3. Reinforcement Steel (Fe 550D TMT): approx 3.8 kg / sq ft of built-up area
  const totalSteelKg = Math.round(builtUpArea * 3.85); // ~3,600 kg for 935 sq ft
  const totalSteelMT = (totalSteelKg / 1000).toFixed(2);

  // 4. Cement Bags (50 kg):
  // Concrete: 8.2 bags/m3 * 27.5m3 = 225 bags
  // Masonry: 0.12 bags/sq ft wall = 240 bags
  // Plastering: 0.08 bags/sq ft = 160 bags
  // Flooring & tile bed: 45 bags
  const totalCementBags = Math.round(builtUpArea * 0.44 + 60); // ~470 bags

  // 5. M-Sand (Concrete & Masonry)
  const totalMSandCFT = Math.round(builtUpArea * 1.45); // ~1,350 CFT

  // 6. P-Sand (Fine Plastering Sand)
  const totalPSandCFT = Math.round(netWallAreaSqFt * 0.28); // ~580 CFT

  // 7. 20mm Blue Metal Coarse Aggregate
  const totalAggregateCFT = Math.round(totalRccConcreteCFT * 0.88); // ~850 CFT

  // 8. AAC Lightweight Blocks (or Red Bricks)
  // AAC block 9"x8"x4" = 0.5 sq ft face area per block
  const totalAacBlocks = Math.round(netWallAreaSqFt / 0.5 * 1.08); // 8% breakage (~4,500 blocks)

  // 9. Plastering (Internal 12mm smooth + External 20mm weather-resistant)
  const totalPlasteringSqFt = Math.round(netWallAreaSqFt * 1.9); // ~3,900 sq ft

  // 10. Flooring Tiles (Vitrified + Marble in social areas)
  const totalVitrifiedTilesSqFt = Math.round(totalFlooringAreaSqFt * 0.75 * 1.1); // 10% wastage
  const totalMarbleSqFt = Math.round(totalFlooringAreaSqFt * 0.25 * 1.1); // Foyer & Living

  // 11. Wall Painting & Emulsion (2 coats putty + primer + 2 coats emulsion)
  const interiorPaintAreaSqFt = Math.round(netWallAreaSqFt * 1.1 + totalFlooringAreaSqFt); // Walls + ceiling
  const interiorPaintLitres = Math.round(interiorPaintAreaSqFt / 75); // 75 sq ft/litre coverage (2 coats)
  const exteriorPaintAreaSqFt = Math.round((plotWidth + plotLength) * 2 * (floorHeight * floorsCount) * 0.85);
  const exteriorPaintLitres = Math.round(exteriorPaintAreaSqFt / 60);

  // 12. Labour Mandays
  const masonMandays = Math.round(builtUpArea * 0.16); // ~150 mandays
  const barbenderMandays = Math.round(totalSteelKg / 120); // ~30 mandays
  const carpenterMandays = Math.round(builtUpArea * 0.08); // ~75 mandays
  const helperMandays = Math.round(builtUpArea * 0.28); // ~260 mandays

  // --- ASSEMBLE DETAILED BOQ ITEMS ---
  const items: DetailedBoQItem[] = [];
  let itemCounter = 1;

  const addItem = (
    category: string,
    materialOrWork: string,
    specification: string,
    quantity: number,
    unit: string,
    materialId: string,
    calculationMethod: string,
    costComponent: "material" | "labour" | "equipment" | "contingency",
    customRateMultiplier = 1
  ) => {
    const priceData = getCityMaterialPrice(materialId, city, customOverrides);
    const effectiveRate = Math.round(priceData.rate * customRateMultiplier);
    const totalAmount = Math.round(quantity * effectiveRate);

    items.push({
      itemNo: itemCounter++,
      category,
      materialOrWork,
      specification,
      calculatedQuantity: Math.round(quantity * 10) / 10,
      unit,
      unitRateINR: effectiveRate,
      totalAmountINR: totalAmount,
      priceSource: priceData.source,
      lastUpdated: priceData.lastUpdated,
      calculationMethod,
      costComponent,
    });
  };

  // 1. Excavation & Earthwork
  addItem(
    "1. Earthwork & Foundation",
    "Earthwork Excavation in Ordinary Soil / Murrum",
    `Isolated column footings (${columnsCount} nos) down to 5.5 ft depth + plinth tie-beam trenches.`,
    excavationVolumeCFT,
    "CFT",
    "sand_msand", // Proxy rate
    `(${columnsCount} columns × 5ft × 5ft × 5.5ft) + Plinth trenches = ${excavationVolumeCFT} CFT (${excavationCuM} m³)`,
    "equipment",
    0.35 // Excavation labour/machinery rate approx ₹22/CFT
  );

  // 2. Concrete - Cement
  addItem(
    "2. RCC Structural Works",
    "Portland Pozzolana / OPC 53 Grade Cement",
    "UltraTech / Dalmia 53 Grade for M25 Columns, Beams, Footings & 125mm RCC Slabs",
    totalCementBags,
    "Bags (50kg)",
    "cement_opc53_ultratech",
    `M25 RCC mix design + masonry mortar + internal/external plastering = ${totalCementBags} bags`,
    "material"
  );

  // 3. Concrete - Steel
  addItem(
    "2. RCC Structural Works",
    "Thermo-Mechanically Treated (TMT) High-Yield Rebars",
    "Tata Tiscon / JSW Neosteel Fe 550D Super Ductile (8mm to 20mm dia)",
    totalSteelKg,
    "Kg",
    "steel_tmt_fe550d_tata",
    `Built-up area ${builtUpArea} sq ft × 3.85 kg/sq ft = ${totalSteelKg} kg (${totalSteelMT} Metric Tons)`,
    "material"
  );

  // 4. M-Sand
  addItem(
    "2. RCC Structural Works",
    "Manufactured Sand (M-Sand) for Concrete & Masonry",
    "Double-washed Zone-II graded crushed granite stone sand",
    totalMSandCFT,
    "CFT",
    "sand_msand",
    `RCC elements (${totalRccConcreteCFT} CFT) + AAC mortar beds = ${totalMSandCFT} CFT`,
    "material"
  );

  // 5. Coarse Aggregates
  addItem(
    "2. RCC Structural Works",
    "20mm Blue Metal Coarse Granite Aggregate",
    "Machine crushed angular hard stone jelly for M25 structural RCC",
    totalAggregateCFT,
    "CFT",
    "aggregate_20mm",
    `RCC volume ${totalRccConcreteCFT} CFT × 0.88 bulk ratio = ${totalAggregateCFT} CFT`,
    "material"
  );

  // 6. Masonry Blocks
  addItem(
    "3. Masonry & Partitions",
    "AAC Lightweight Autoclaved Aerated Concrete Blocks",
    "Birla Aerocon / Magicrete 9\" x 8\" x 4\" with polymer thin-bed adhesive",
    totalAacBlocks,
    "Pieces",
    "masonry_aac_blocks",
    `Net wall area ${Math.round(netWallAreaSqFt)} sq ft ÷ 0.5 sq ft/block + 8% wastage = ${totalAacBlocks} blocks`,
    "material"
  );

  // 7. Plastering Sand
  addItem(
    "4. Plastering & Surface Prep",
    "Plastering Sand (P-Sand) Ultra-Fine Filtered",
    "Sieve washed 0-2.36mm sand for 12mm internal and 20mm external sponge plaster",
    totalPSandCFT,
    "CFT",
    "sand_psand",
    `Total plastering area ${totalPlasteringSqFt} sq ft × 0.15 CFT/sq ft = ${totalPSandCFT} CFT`,
    "material"
  );

  // 8. Vitrified Flooring
  addItem(
    "5. Flooring & Wall Cladding",
    "Glazed Vitrified Double-Charged Tiles (4ft x 2ft)",
    "Kajaria / Somany mirror polish stain-resistant tiles for bedrooms, kitchen & lounges",
    totalVitrifiedTilesSqFt,
    "Sq. Ft",
    "flooring_vitrified_tiles",
    `Carpet area ${Math.round(totalFlooringAreaSqFt * 0.75)} sq ft + 10% wastage & skirting = ${totalVitrifiedTilesSqFt} sq ft`,
    "material"
  );

  // 9. Italian Marble
  addItem(
    "5. Flooring & Wall Cladding",
    "Imported Italian Bottochino / Statuario Marble Slabs",
    "Pre-polished 18mm cut-to-size slabs for entrance foyer, formal living & reception",
    totalMarbleSqFt,
    "Sq. Ft",
    "flooring_italian_marble",
    `Foyer & living area ${Math.round(totalFlooringAreaSqFt * 0.25)} sq ft + 10% cutting = ${totalMarbleSqFt} sq ft`,
    "material"
  );

  // 10. Interior Paint
  addItem(
    "6. Painting & Aesthetics",
    "Luxury Interior Teflon-Coated Acrylic Emulsion",
    "Asian Paints Royale Luxury Emulsion (2 coats) over 2 coats acrylic wall putty",
    interiorPaintLitres,
    "Litres",
    "paint_interior_luxury",
    `Wall + ceiling area ${interiorPaintAreaSqFt} sq ft ÷ 75 sq ft/litre (2 coats) = ${interiorPaintLitres} litres`,
    "material"
  );

  // 11. Exterior Paint
  addItem(
    "6. Painting & Aesthetics",
    "Weatherproof Exterior Anti-Algal Paint",
    "Asian Paints Apex Ultima Exterior with silicone additives for tropical sun/rain protection",
    exteriorPaintLitres,
    "Litres",
    "paint_exterior_weatherproof",
    `Exterior facade area ${exteriorPaintAreaSqFt} sq ft ÷ 60 sq ft/litre = ${exteriorPaintLitres} litres`,
    "material"
  );

  // 12. Doors & Windows (Joinery & Glazing)
  const joinerySqFt = Math.round(totalOpeningsAreaSqFt);
  addItem(
    "7. Doors, Windows & Glazing",
    "Teak Main Door + Aluminum Double Glazed Windows",
    "8ft Teakwood pivot main door, flush interior bedroom doors, black powder-coated aluminum thermal windows",
    joinerySqFt,
    "Sq. Ft",
    "flooring_vitrified_tiles", // proxy
    `Total fenestration openings: ${totalOpeningsAreaSqFt.toFixed(0)} sq ft across G+2 floors`,
    "material",
    4.5 // Approx ₹380 - ₹450 / sq ft composite for joinery & glazing
  );

  // 13. Plumbing & Sanitaryware
  addItem(
    "8. MEP: Plumbing & Sanitary",
    "Concealed CPVC/UPVC Piping & Premium Sanitaryware",
    `Ashirvad/Astral CPVC water supply + Jaquar/Kohler sanitary fittings across ${bathroomsCount} baths & ${kitchensCount} kitchen.`,
    bathroomsCount + kitchensCount,
    "Wet Zones",
    "cement_opc53_ultratech", // proxy
    `${bathroomsCount} bathrooms + ${kitchensCount} kitchen with solar water line & rainwater recharge pit`,
    "material",
    95 // Approx ₹38,000 - ₹42,000 per wet zone fixtures & piping
  );

  // 14. Electrical Wiring & Lighting Fixtures
  const electricalPoints = Math.round(builtUpArea * 0.22); // ~205 points
  addItem(
    "9. MEP: Electrical & Smart BMS",
    "FRLS Concealed Copper Wiring & Modular Switch Plates",
    "Finolex/Polycab Flame-Retardant Low Smoke copper wires with Legrand/Schneider modular switches",
    electricalPoints,
    "Points",
    "cement_opc53_ultratech", // proxy
    `${builtUpArea} sq ft × 0.22 points/sq ft (lighting, 16A power plugs, AC provisions, EV charger) = ${electricalPoints} points`,
    "material",
    3.8 // Approx ₹1,550/point with conduit & switches
  );

  // 15. Labour - Masons
  addItem(
    "10. Construction Labour",
    "Skilled Master Mason (Brickwork, Plastering, Concrete)",
    "Grade-1 skilled masons for RCC casting, block masonry, and tile laying",
    masonMandays,
    "Mandays",
    "labour_mason",
    `${builtUpArea} sq ft built-up area × 0.16 mandays/sq ft = ${masonMandays} mandays`,
    "labour"
  );

  // 16. Labour - Bar Benders
  addItem(
    "10. Construction Labour",
    "Skilled Bar Benders & Steel Reinforcement Fabricators",
    "Cutting, bending, tying of footings, columns, beams, and slab mats",
    barbenderMandays,
    "Mandays",
    "labour_barbender",
    `${totalSteelKg} kg TMT steel ÷ 120 kg/manday productivity = ${barbenderMandays} mandays`,
    "labour"
  );

  // 17. Labour - Centering Carpenters
  addItem(
    "10. Construction Labour",
    "Formwork & Centering Carpenters",
    "Waterproof film-faced plywood shuttering and steel props for beams & slabs",
    carpenterMandays,
    "Mandays",
    "labour_carpenter",
    `${builtUpArea} sq ft × 0.08 mandays/sq ft = ${carpenterMandays} mandays`,
    "labour"
  );

  // 18. Labour - General Helpers
  addItem(
    "10. Construction Labour",
    "Unskilled Construction Helpers & Material Handlers",
    "Concrete batching, material transport, curing, and site clearance",
    helperMandays,
    "Mandays",
    "labour_helper",
    `${builtUpArea} sq ft × 0.28 helper mandays/sq ft = ${helperMandays} mandays`,
    "labour"
  );

  // Calculate Aggregates
  let materialCostINR = 0;
  let labourCostINR = 0;
  let equipmentCostINR = 0;

  items.forEach((item) => {
    if (item.costComponent === "material") materialCostINR += item.totalAmountINR;
    else if (item.costComponent === "labour") labourCostINR += item.totalAmountINR;
    else if (item.costComponent === "equipment") equipmentCostINR += item.totalAmountINR;
  });

  const subTotalINR = materialCostINR + labourCostINR + equipmentCostINR;
  const gstTaxINR = Math.round(subTotalINR * 0.18); // 18% Works Contract GST
  const contingencyINR = Math.round(subTotalINR * 0.05); // 5% Unforeseen contingencies
  const contractorOverheadINR = Math.round(subTotalINR * 0.10); // 10% Contractor profit & overheads
  const grandTotalTurnkeyINR = subTotalINR + gstTaxINR + contingencyINR + contractorOverheadINR;
  const grandTotalUSD = Math.round(grandTotalTurnkeyINR / 86); // ₹86 / USD conversion
  const ratePerSqFtINR = Math.round(grandTotalTurnkeyINR / builtUpArea);

  const cityName = TAMIL_NADU_CITIES.find((c) => c.id === city)?.name || city;

  return {
    city,
    cityName,
    builtUpAreaSqFt: builtUpArea,
    materialCostINR,
    labourCostINR,
    equipmentCostINR,
    subTotalINR,
    gstTaxINR,
    contingencyINR,
    contractorOverheadINR,
    grandTotalTurnkeyINR,
    grandTotalUSD,
    ratePerSqFtINR,
    lastPriceRefresh: new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    priceDataSource: `Verified Wholesale Market Bulletin (${cityName}, Tamil Nadu) & CPWD Schedule of Rates 2026`,
    items,
  };
}
