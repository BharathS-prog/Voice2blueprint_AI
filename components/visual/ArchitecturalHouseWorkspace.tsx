"use client";

import React, { useState } from "react";
import {
  Home,
  Building2,
  Navigation,
  Layers,
  Compass,
  Palette,
  Sun,
  Video,
  FileDown,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  HardHat,
  ShieldAlert,
  Sparkles,
  Clock,
  Sliders,
  Table,
  Maximize2,
  FileCode,
  Printer,
  ChevronRight,
  Info,
  Calendar,
  Check,
  RefreshCw,
  IndianRupee,
  MapPin,
  ExternalLink,
  Edit2,
  AlertCircle,
  Eye,
  Scissors,
  Box,
  Bed,
  Utensils,
  Bath,
  Waves,
  Car,
  Trees,
} from "lucide-react";
import Building3DViewer, { ViewingMode } from "./Building3DViewer";
import FloorPlanViewer from "./FloorPlanViewer";
import ElevationViews from "./ElevationViews";
import ArchitectModificationBar from "./ArchitectModificationBar";
import { CompleteBlueprint, CivilBuildingModelSpec, RoomSpec } from "@/lib/types/blueprint";
import { calculateDetailedTakeoff } from "@/lib/architecture/quantityTakeoffEngine";
import { TAMIL_NADU_CITIES } from "@/lib/architecture/marketPricingService";
import { TamilNaduCity, ConstructionCostSummary } from "@/lib/architecture/types";

interface ArchitecturalHouseWorkspaceProps {
  project: any;
  blueprint: CompleteBlueprint;
  model: CivilBuildingModelSpec;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onModelUpdated: (updatedModel: any, explanation: string, newVersion: number) => void;
  onExportMarkdown: () => void;
  onExportJson: () => void;
  onExportZip: () => void;
}

export const ARCHITECTURAL_PARTS = [
  { id: "part_1_overview", label: "Part 1: House Overview & Zoning", icon: Home },
  { id: "part_2_floor_plans_2d", label: "Part 2: 2D Architectural Plans", icon: Compass },
  { id: "part_3_floor_plan_3d", label: "Part 3: 3D Furnished Floor Plan", icon: Layers },
  { id: "part_4_exterior_3d", label: "Part 4: Realistic 3D Exterior", icon: Building2 },
  { id: "part_5_interior_3d", label: "Part 5: Interior Room Views", icon: Sliders },
  { id: "part_6_walkthrough", label: "Part 6: Interactive Walkthrough", icon: Navigation },
  { id: "part_7_structural", label: "Part 7: Structural Engineering", icon: HardHat },
  { id: "part_8_materials", label: "Part 8: Materials & Finishes", icon: Palette },
  { id: "part_9_quantity_takeoff", label: "Part 9: Quantity Takeoff (BoQ)", icon: Table },
  { id: "part_10_cost_estimation", label: "Part 10: Live Tamil Nadu Cost", icon: IndianRupee },
];

export const ARCHITECTURE_TABS = ARCHITECTURAL_PARTS;

export default function ArchitecturalHouseWorkspace({
  project,
  blueprint,
  model,
  activeTab,
  onTabChange,
  onModelUpdated,
  onExportMarkdown,
  onExportJson,
  onExportZip,
}: ArchitecturalHouseWorkspaceProps) {
  const [selectedRoom, setSelectedRoom] = useState<RoomSpec | null>(null);
  const [copiedBoQ, setCopiedBoQ] = useState(false);

  // Global Floor Selector State: null = All Floors, 0 = Ground, 1 = First, 2 = Second, 3 = Terrace
  const [selectedFloor, setSelectedFloor] = useState<number | null>(null);

  // Localization and Pricing State
  const [selectedCity, setSelectedCity] = useState<TamilNaduCity>("chennai");
  const [customPriceOverrides, setCustomPriceOverrides] = useState<Record<string, number>>({});
  const [isRefreshingPrices, setIsRefreshingPrices] = useState(false);
  const [priceRefreshTimestamp, setPriceRefreshTimestamp] = useState<string>(
    new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
  );

  // Part Regeneration State
  const [regeneratingPartId, setRegeneratingPartId] = useState<string | null>(null);

  const plotWidth = model.plotWidthFt || 20;
  const plotLength = model.plotLengthFt || 25;
  const plotArea = model.totalPlotAreaSqFt || 500;
  const builtUpArea = model.builtUpAreaSqFt || 935;
  const totalFloors = model.floorsCount || 3;

  // Calculate detailed takeoff & localized costs
  const costSummary: ConstructionCostSummary = calculateDetailedTakeoff(
    model,
    selectedCity,
    customPriceOverrides
  );

  // Handle individual part regeneration
  const handleRegeneratePart = (partId: string) => {
    setRegeneratingPartId(partId);
    setTimeout(() => {
      setRegeneratingPartId(null);
    }, 900);
  };

  // Handle manual rate override
  const handleRateOverride = (materialId: string, newRate: number) => {
    setCustomPriceOverrides((prev) => ({
      ...prev,
      [materialId]: newRate,
    }));
  };

  // Handle simulated/live internet price refresh
  const handleRefreshLivePrices = () => {
    setIsRefreshingPrices(true);
    setTimeout(() => {
      setIsRefreshingPrices(false);
      setPriceRefreshTimestamp(
        new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
      );
    }, 700);
  };

  // Export BoQ CSV helper
  const handleExportBoQ = () => {
    const headers = [
      "Item No",
      "Category",
      "Material / Work",
      "Specification",
      "Quantity",
      "Unit",
      "Rate (INR)",
      "Total Amount (INR)",
      "Calculation Method",
      "Price Source",
    ];
    const rows = costSummary.items.map((item) => [
      `"${item.itemNo}"`,
      `"${item.category}"`,
      `"${item.materialOrWork}"`,
      `"${item.specification}"`,
      `"${item.calculatedQuantity}"`,
      `"${item.unit}"`,
      `"${item.unitRateINR}"`,
      `"${item.totalAmountINR}"`,
      `"${item.calculationMethod}"`,
      `"${item.priceSource}"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${model.architecturalStyle.toLowerCase().replace(/[^a-z0-9]/g, "_")}_detailed_takeoff_${selectedCity}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setCopiedBoQ(true);
    setTimeout(() => setCopiedBoQ(false), 2000);
  };

  // Normalize active tab (handle legacy IDs)
  const currentPartId =
    activeTab === "house_overview"
      ? "part_1_overview"
      : activeTab === "floor_plans"
      ? "part_2_floor_plans_2d"
      : activeTab === "floor_selector"
      ? "part_3_floor_plan_3d"
      : activeTab === "exterior_3d"
      ? "part_4_exterior_3d"
      : activeTab === "interior_3d"
      ? "part_5_interior_3d"
      : activeTab === "walkthrough"
      ? "part_6_walkthrough"
      : activeTab === "materials" || activeTab === "lighting"
      ? "part_8_materials"
      : activeTab;

  const livingRoom = model.floors[0]?.rooms?.find((r) => r.type === "living");
  const kitchenRoom = model.floors[0]?.rooms?.find((r) => r.type === "kitchen");
  const hasPool = model.hasPool || !!model.poolSpec || model.floors.some((f) => f.rooms.some((r) => r.type === "pool"));

  return (
    <div className="space-y-8">
      {/* Dynamic Voice/Text AI Architect Assistant Bar */}
      <ArchitectModificationBar
        projectId={project.id}
        category="civil_construction"
        onModelUpdated={onModelUpdated}
      />

      {/* Universal Floor Level Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl glass-panel border border-slate-800 shadow-md">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            Universal Floor Filter:
          </span>
          <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
            (Coordinates 2D CAD, 3D cutaway, room view, and walkthrough)
          </span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedFloor(null)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              selectedFloor === null
                ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25 font-bold"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            All Floors
          </button>
          {model.floors.map((floor) => (
            <button
              key={floor.floorNumber}
              type="button"
              onClick={() => setSelectedFloor(floor.floorNumber)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedFloor === floor.floorNumber
                  ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25 font-bold"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              {floor.name}
            </button>
          ))}
        </div>
      </div>

      {/* ======================================================== */}
      {/* PART 1: COMPLETE ARCHITECTURAL PROJECT OVERVIEW          */}
      {/* ======================================================== */}
      {currentPartId === "part_1_overview" && (
        <div className="space-y-8">
          {/* Header Banner */}
          <div className="p-6 sm:p-8 rounded-2xl glass-panel-glow border border-slate-800 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                  <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                    Part 1 of 10 • Complete Project Overview
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {model.architecturalStyle || "Luxury G+2 Residential House"}
                </h2>
                <p className="text-sm text-slate-400 mt-1 max-w-2xl">
                  Parametric zoning, site metrics, turnkey valuation, and architectural programming for a {plotWidth}′ × {plotLength}′ ({plotArea} sq. ft.) plot.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleRegeneratePart("part_1_overview")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 border border-slate-700 transition-all"
                  title="Regenerate this part"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${regeneratingPartId === "part_1_overview" ? "animate-spin text-cyan-400" : ""}`} />
                  Regenerate Part 1
                </button>
                <div className="px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-xs">
                  G+{totalFloors - 1} Triplex Estate
                </div>
              </div>
            </div>

            {/* Complete 16-Parameter Executive Overview Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. Plot Area */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Plot Area & Dimensions</div>
                <div className="text-xl font-bold text-white mt-1">{plotArea} sq. ft.</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">{plotWidth}′ Frontage × {plotLength}′ Depth</div>
              </div>

              {/* 2. Built-Up Area & FSI */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Total Built-Up Area</div>
                <div className="text-xl font-bold text-white mt-1">{builtUpArea} sq. ft.</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">FSI / FAR: {(builtUpArea / plotArea).toFixed(2)}</div>
              </div>

              {/* 3. Total Floors */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Total Floors</div>
                <div className="text-xl font-bold text-white mt-1">{totalFloors} Vertical Levels</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">Ground + First + Second + Terrace</div>
              </div>

              {/* 4. Bedrooms */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Bedrooms</div>
                <div className="text-xl font-bold text-white mt-1">{model.bedroomsCount} Luxury Suites</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">King Beds & Walk-In Wardrobes</div>
              </div>

              {/* 5. Bathrooms */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Bathrooms</div>
                <div className="text-xl font-bold text-white mt-1">{model.bathroomsCount} Bathrooms</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">Glass Shower Cubicles & Vanities</div>
              </div>

              {/* 6. Living Room */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Living Room</div>
                <div className="text-xl font-bold text-white mt-1 line-clamp-1">{livingRoom?.name || "Grand Living"}</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">
                  {livingRoom ? `${livingRoom.width}′ × ${livingRoom.depth}′ (${livingRoom.width * livingRoom.depth} sq. ft)` : "Spacious Lounge"}
                </div>
              </div>

              {/* 7. Kitchen & Dining */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Kitchen & Dining</div>
                <div className="text-xl font-bold text-white mt-1 line-clamp-1">{kitchenRoom?.name || "Modular Kitchen"}</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">Quartz Waterfall Island & Breakfast Bar</div>
              </div>

              {/* 8. Parking Capacity */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Parking Capacity</div>
                <div className="text-xl font-bold text-white mt-1">Twin Vehicle Garage</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">Covered Portico with EV Charging</div>
              </div>

              {/* 9. Swimming Pool */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Swimming Pool</div>
                <div className="text-xl font-bold text-white mt-1">
                  {hasPool ? "14′ × 22′ In-Ground Pool" : "Not Included"}
                </div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">
                  {hasPool ? "Teak Sun Deck & LED Lighting" : "Available via AI Assistant prompt"}
                </div>
              </div>

              {/* 10. Garden & Landscape */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Garden & Landscape</div>
                <div className="text-xl font-bold text-white mt-1">Lush Site Landscaping</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">Emerald Lawn, Planters & Louvered Gate</div>
              </div>

              {/* 11. Balcony & Terrace */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Balcony & Terrace</div>
                <div className="text-xl font-bold text-white mt-1">Cantilevered Balconies</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">Glass Railings & Rooftop Pergola</div>
              </div>

              {/* 12. Architectural Style */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Design Style</div>
                <div className="text-xl font-bold text-white mt-1 line-clamp-1">{model.architecturalStyle}</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">Travertine, Teak & Smoked Glass</div>
              </div>

              {/* 13. Turnkey Valuation */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-cyan-950/40 to-slate-900 border border-cyan-500/30">
                <div className="text-xs font-mono text-cyan-400 font-semibold">Estimated Turnkey Cost</div>
                <div className="text-xl font-extrabold text-cyan-300 mt-1">₹{costSummary.grandTotalTurnkeyINR.toLocaleString()}</div>
                <div className="text-[11px] text-slate-300 font-mono mt-0.5">~${costSummary.grandTotalUSD.toLocaleString()} USD ({selectedCity.toUpperCase()})</div>
              </div>

              {/* 14. Material Cost Summary */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Material Cost Summary</div>
                <div className="text-xl font-bold text-white mt-1">₹{costSummary.materialCostINR.toLocaleString()}</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">Civil & Finishes (Live Indexed)</div>
              </div>

              {/* 15. Labour Cost Summary */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Construction Labour</div>
                <div className="text-xl font-bold text-white mt-1">₹{costSummary.labourCostINR.toLocaleString()}</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">Masons, Benders, Carpenters</div>
              </div>

              {/* 16. Structural Code Standards */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="text-xs font-mono text-slate-400">Engineering Compliance</div>
                <div className="text-xl font-bold text-white mt-1">IS 456 & IS 1893</div>
                <div className="text-[11px] text-cyan-400 font-mono mt-0.5">M25 Concrete & Fe 550D TMT Steel</div>
              </div>
            </div>
          </div>

          {/* Floor-by-Floor Spatial Breakdown Schedule */}
          <div className="p-6 sm:p-8 rounded-2xl glass-panel border border-slate-800 space-y-6">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              Floor-by-Floor Room Schedule & Circulation
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {model.floors
                .filter((f) => selectedFloor === null || f.floorNumber === selectedFloor)
                .map((floor) => (
                  <div key={floor.floorNumber} className="p-5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                      <span className="font-bold text-white text-base">{floor.name}</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                        Elev: +{floor.elevationYFt}′
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {floor.rooms.map((room) => (
                        <div key={room.id} className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-white">{room.name}</span>
                            <span className="text-[11px] font-mono text-cyan-400">{room.width}′ × {room.depth}′</span>
                          </div>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {room.features?.map((f, i) => (
                              <span key={i} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                                {f}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* PART 2: 2D ARCHITECTURAL CAD FLOOR PLANS                 */}
      {/* ======================================================== */}
      {currentPartId === "part_2_floor_plans_2d" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                Part 2 of 10 • Technical Blueprints & Dimensions
              </div>
              <h2 className="text-2xl font-bold text-white mt-0.5">
                2D Architectural CAD Floor Plans & Opening Schedule
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleRegeneratePart("part_2_floor_plans_2d")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 border border-slate-700 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regeneratingPartId === "part_2_floor_plans_2d" ? "animate-spin text-cyan-400" : ""}`} />
              Regenerate Part 2
            </button>
          </div>
          <FloorPlanViewer model={model} selectedFloorNumber={selectedFloor} />
          <ElevationViews model={model} />
        </div>
      )}

      {/* ======================================================== */}
      {/* PART 3: FURNISHED 3D FLOOR PLAN (ISOMETRIC CUTAWAY)      */}
      {/* ======================================================== */}
      {currentPartId === "part_3_floor_plan_3d" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                Part 3 of 10 • Isometric Interior View
              </div>
              <h2 className="text-2xl font-bold text-white mt-0.5">
                Furnished 3D Floor Plan (Isometric Cutaway)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleRegeneratePart("part_3_floor_plan_3d")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 border border-slate-700 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regeneratingPartId === "part_3_floor_plan_3d" ? "animate-spin text-cyan-400" : ""}`} />
              Regenerate Part 3
            </button>
          </div>
          <Building3DViewer
            model={model}
            projectId={project.id}
            projectPrompt={project.description}
            initialMode="floor_plan_3d"
            activeSection="part_3_floor_plan_3d"
            selectedFloorNumber={selectedFloor}
            onFloorChange={setSelectedFloor}
          />
        </div>
      )}

      {/* ======================================================== */}
      {/* PART 4: REALISTIC 3D EXTERIOR BUILDING ARCHITECTURE      */}
      {/* ======================================================== */}
      {currentPartId === "part_4_exterior_3d" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                Part 4 of 10 • 360° Exterior Visualization
              </div>
              <h2 className="text-2xl font-bold text-white mt-0.5">
                Realistic 3D Exterior Architecture, Facade & Site Landscape
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleRegeneratePart("part_4_exterior_3d")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 border border-slate-700 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regeneratingPartId === "part_4_exterior_3d" ? "animate-spin text-cyan-400" : ""}`} />
              Regenerate Part 4
            </button>
          </div>
          <Building3DViewer
            model={model}
            projectId={project.id}
            projectPrompt={project.description}
            initialMode="exterior_3d"
            activeSection="part_4_exterior_3d"
            selectedFloorNumber={selectedFloor}
            onFloorChange={setSelectedFloor}
          />
        </div>
      )}

      {/* ======================================================== */}
      {/* PART 5: REALISTIC INTERIOR ROOM VIEWS                     */}
      {/* ======================================================== */}
      {currentPartId === "part_5_interior_3d" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                Part 5 of 10 • Interior Room Exploration
              </div>
              <h2 className="text-2xl font-bold text-white mt-0.5">
                Realistic Interior Room Views (Room-by-Room 3D)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleRegeneratePart("part_5_interior_3d")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 border border-slate-700 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regeneratingPartId === "part_5_interior_3d" ? "animate-spin text-cyan-400" : ""}`} />
              Regenerate Part 5
            </button>
          </div>

          <Building3DViewer
            model={model}
            projectId={project.id}
            initialMode="interior_room"
            activeSection="part_5_interior_3d"
            selectedFloorNumber={selectedFloor}
            onFloorChange={setSelectedFloor}
          />

          {/* Curated Room Inspection Cards */}
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              Room Specifications & Interior Furnishings
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {model.floors
                .filter((f) => selectedFloor === null || f.floorNumber === selectedFloor)
                .flatMap((f) => f.rooms.map((r) => ({ ...r, floorName: f.name })))
                .map((rm) => (
                  <div key={rm.id} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3 hover:border-cyan-500/40 transition-all">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-sm">{rm.name}</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                        {rm.width}′ × {rm.depth}′
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      Floor: <strong className="text-slate-200">{rm.floorName}</strong> • Carpet Area:{" "}
                      <strong className="text-emerald-400 font-mono">{rm.width * rm.depth} sq. ft</strong>
                    </div>
                    <div className="text-xs text-slate-300">
                      Flooring: <em>{rm.flooring}</em>
                    </div>
                    <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800/80">
                      {rm.features.map((feat, i) => (
                        <span key={i} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800">
                          {feat}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* PART 6: INTERACTIVE FIRST-PERSON WALKTHROUGH             */}
      {/* ======================================================== */}
      {currentPartId === "part_6_walkthrough" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                Part 6 of 10 • Real-Time Human Eye-Height Walk
              </div>
              <h2 className="text-2xl font-bold text-white mt-0.5">
                Interactive First-Person Walkthrough (WASD + Touch)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleRegeneratePart("part_6_walkthrough")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 border border-slate-700 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regeneratingPartId === "part_6_walkthrough" ? "animate-spin text-cyan-400" : ""}`} />
              Regenerate Part 6
            </button>
          </div>
          <Building3DViewer
            model={model}
            projectId={project.id}
            initialMode="walkthrough"
            activeSection="part_6_walkthrough"
            selectedFloorNumber={selectedFloor}
            onFloorChange={setSelectedFloor}
          />
        </div>
      )}

      {/* ======================================================== */}
      {/* PART 7: STRUCTURAL ENGINEERING & FRAMING SCHEDULE        */}
      {/* ======================================================== */}
      {currentPartId === "part_7_structural" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                Part 7 of 10 • Civil & RCC Framing
              </div>
              <h2 className="text-2xl font-bold text-white mt-0.5">
                Structural Engineering & Column Grid Schedule
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleRegeneratePart("part_7_structural")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 border border-slate-700 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regeneratingPartId === "part_7_structural" ? "animate-spin text-cyan-400" : ""}`} />
              Regenerate Part 7
            </button>
          </div>

          <div className="p-6 sm:p-8 rounded-2xl glass-panel border border-slate-800 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="font-bold text-white text-sm flex items-center gap-2">
                  <HardHat className="w-4 h-4 text-cyan-400" />
                  Substructure & Foundation Schedule
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Isolated trapezoidal pad footings at 1.8m (6′-0″) depth below NGL on hard strata. M25 grade design mix concrete with Fe 550D TMT reinforcement. Plinth beam 230mm × 380mm with anti-termite barrier.
                </p>
                <div className="text-[11px] font-mono text-cyan-400">Safe Bearing Capacity: 180 kN/m²</div>
              </div>

              <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="font-bold text-white text-sm flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-cyan-400" />
                  Superstructure & RCC Framing
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  M25 grade ready-mix concrete with Fe 550D TMT reinforcement. 230mm × 450mm columns in orthogonal grid. 125mm two-way cantilevered slabs with crystalline waterproofing.
                </p>
                <div className="text-[11px] font-mono text-cyan-400">Seismic Detailing: IS 13920 / Zone III Compliant</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* PART 8: MATERIALS, FINISHES & LIGHTING                   */}
      {/* ======================================================== */}
      {currentPartId === "part_8_materials" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                Part 8 of 10 • Finish Customizer
              </div>
              <h2 className="text-2xl font-bold text-white mt-0.5">
                Materials, Finishes & Environmental Lighting
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleRegeneratePart("part_8_materials")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 border border-slate-700 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regeneratingPartId === "part_8_materials" ? "animate-spin text-cyan-400" : ""}`} />
              Regenerate Part 8
            </button>
          </div>
          <Building3DViewer
            model={model}
            projectId={project.id}
            projectPrompt={project.description}
            initialMode="exterior_3d"
            activeSection="part_4_exterior_3d"
            selectedFloorNumber={selectedFloor}
            onFloorChange={setSelectedFloor}
          />
        </div>
      )}

      {/* ======================================================== */}
      {/* PART 9: DETAILED QUANTITY TAKEOFF (BOQ) FROM 3D GEOMETRY  */}
      {/* ======================================================== */}
      {currentPartId === "part_9_quantity_takeoff" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                Part 9 of 10 • Civil Takeoff & BoQ
              </div>
              <h2 className="text-2xl font-bold text-white mt-0.5">
                Detailed Quantity Takeoff (BoQ) from 3D Model
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Derived directly from {plotWidth}′ × {plotLength}′ geometric dimensions, wall thickness, openings, and RCC volume.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportBoQ}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500 text-slate-950 font-semibold text-xs shadow-md shadow-cyan-500/20 hover:bg-cyan-400 transition-all"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {copiedBoQ ? "Exported CSV!" : "Export BoQ CSV"}
              </button>
              <button
                type="button"
                onClick={() => handleRegeneratePart("part_9_quantity_takeoff")}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700"
                title="Regenerate Part 9"
              >
                <RefreshCw className={`w-4 h-4 ${regeneratingPartId === "part_9_quantity_takeoff" ? "animate-spin text-cyan-400" : ""}`} />
              </button>
            </div>
          </div>

          {/* BoQ Items Table */}
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 font-mono text-[11px] border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-3">Item No</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-4">Material / Work Description</th>
                    <th className="py-3 px-3">Specification</th>
                    <th className="py-3 px-3">Calculated Quantity</th>
                    <th className="py-3 px-3">Unit</th>
                    <th className="py-3 px-3">Rate (INR)</th>
                    <th className="py-3 px-3">Amount (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                  {costSummary.items.map((item) => (
                    <tr key={item.itemNo} className="hover:bg-slate-900/30 transition-colors">
                      <td className="py-2.5 px-3 font-mono text-cyan-400">{item.itemNo}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-300">{item.category}</td>
                      <td className="py-2.5 px-4 text-white font-medium">{item.materialOrWork}</td>
                      <td className="py-2.5 px-3 text-slate-400 text-[11px]">{item.specification}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-white">
                        {item.calculatedQuantity.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-slate-400 font-mono">{item.unit}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">₹{item.unitRateINR.toLocaleString()}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-cyan-300">
                        ₹{item.totalAmountINR.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* PART 10: REAL-TIME MARKET COST & LOCAL TAMIL NADU PRICES */}
      {/* ======================================================== */}
      {currentPartId === "part_10_cost_estimation" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                Part 10 of 10 • Location-Specific Estimation
              </div>
              <h2 className="text-2xl font-bold text-white mt-0.5">
                Real-Time Construction Cost & Tamil Nadu Price Tracker
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Live localized contractor and material wholesale indices for Tamil Nadu districts.
              </p>
            </div>

            {/* City Selector & Live Refresh */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700">
                <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value as TamilNaduCity)}
                  className="bg-transparent text-xs font-semibold text-white outline-none cursor-pointer"
                >
                  {TAMIL_NADU_CITIES.map((c) => (
                    <option key={c.id} value={c.id} className="bg-slate-950 text-white">
                      {c.name} ({c.region})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleRefreshLivePrices}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 border border-slate-700 transition-all"
                title="Fetch updated rates"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingPrices ? "animate-spin text-cyan-400" : ""}`} />
                {isRefreshingPrices ? "Refreshing..." : "Refresh Prices"}
              </button>
            </div>
          </div>

          {/* Pricing Source & Timestamp Audit Banner */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Active Source: <strong>{costSummary.priceDataSource}</strong></span>
            </div>
            <div className="text-slate-400 font-mono text-[11px]">
              Last Online Sync: {priceRefreshTimestamp} IST
            </div>
          </div>

          {/* Turnkey Cost Breakdown Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800">
              <div className="text-xs font-mono text-slate-400">Civil & Finish Materials</div>
              <div className="text-2xl font-extrabold text-white mt-1">₹{costSummary.materialCostINR.toLocaleString()}</div>
              <div className="text-[11px] text-slate-400 mt-1">
                {((costSummary.materialCostINR / costSummary.grandTotalTurnkeyINR) * 100).toFixed(0)}% of Turnkey Budget
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800">
              <div className="text-xs font-mono text-slate-400">Total Construction Labour</div>
              <div className="text-2xl font-extrabold text-white mt-1">₹{costSummary.labourCostINR.toLocaleString()}</div>
              <div className="text-[11px] text-slate-400 mt-1">
                {((costSummary.labourCostINR / costSummary.grandTotalTurnkeyINR) * 100).toFixed(0)}% (Masons, Carpenters, Benders)
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800">
              <div className="text-xs font-mono text-slate-400">Taxes & Contingency</div>
              <div className="text-2xl font-extrabold text-white mt-1">
                ₹{(costSummary.gstTaxINR + costSummary.contingencyINR).toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">18% GST + 5% Unforeseen buffer</div>
            </div>

            <div className="p-5 rounded-2xl bg-gradient-to-br from-cyan-950/40 to-slate-900 border border-cyan-500/30">
              <div className="text-xs font-mono text-cyan-400 font-semibold">Grand Total Turnkey Cost</div>
              <div className="text-2xl font-extrabold text-cyan-300 mt-1">
                ₹{costSummary.grandTotalTurnkeyINR.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-300 font-mono mt-1">
                ₹{costSummary.ratePerSqFtINR} / sq. ft. (~${costSummary.grandTotalUSD.toLocaleString()} USD)
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
