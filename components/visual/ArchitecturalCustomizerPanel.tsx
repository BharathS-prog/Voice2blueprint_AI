"use client";

import React, { useState } from "react";
import {
  Palette,
  Layers,
  Sparkles,
  Save,
  RotateCcw,
  Check,
  ChevronDown,
  ChevronUp,
  Sliders,
  Box,
  Eye,
  Tv,
  Coffee,
  Bed,
  Utensils,
  Bath,
  CheckCircle2,
} from "lucide-react";
import {
  ProjectCustomizationState,
  ExteriorPaletteId,
  InteriorThemeId,
  FurnitureStyleId,
  PREDEFINED_EXTERIOR_PALETTES,
  PREDEFINED_INTERIOR_THEMES,
  PREDEFINED_FURNITURE_STYLES,
} from "@/lib/architecture/customizationTypes";

interface ArchitecturalCustomizerPanelProps {
  customizations: ProjectCustomizationState;
  floorsCount: number;
  activeFloorNumber: number | null;
  onFloorSelect: (floorNum: number | null) => void;
  onExteriorPaletteChange: (paletteId: ExteriorPaletteId) => void;
  onExteriorColorChange: (key: keyof ProjectCustomizationState["exterior"], color: string) => void;
  onInteriorThemeChange: (themeId: InteriorThemeId) => void;
  onInteriorColorChange: (key: keyof ProjectCustomizationState["interior"], value: string) => void;
  onFurnitureStyleChange: (style: FurnitureStyleId) => void;
  onFurnitureColorChange: (key: keyof ProjectCustomizationState["furniture"], value: string) => void;
  onResetDefaults: () => void;
  onSaveCustomizations: () => Promise<void>;
  isSaving?: boolean;
}

export default function ArchitecturalCustomizerPanel({
  customizations,
  floorsCount,
  activeFloorNumber,
  onFloorSelect,
  onExteriorPaletteChange,
  onExteriorColorChange,
  onInteriorThemeChange,
  onInteriorColorChange,
  onFurnitureStyleChange,
  onFurnitureColorChange,
  onResetDefaults,
  onSaveCustomizations,
  isSaving = false,
}: ArchitecturalCustomizerPanelProps) {
  const [activeTab, setActiveTab] = useState<"exterior" | "interior" | "furniture">("exterior");
  const [isExpanded, setIsExpanded] = useState(true);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSave = async () => {
    await onSaveCustomizations();
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const floorLabels = [
    { num: 0, label: "Ground Floor", short: "G" },
    { num: 1, label: "First Floor", short: "1st" },
    { num: 2, label: "Second Floor", short: "2nd" },
    { num: 3, label: "Third Floor", short: "3rd" },
  ];

  return (
    <div className="w-full bg-slate-950/95 border-t border-slate-800 text-slate-200 backdrop-blur-xl z-20 transition-all">
      {/* 1. TOP FLOOR SELECTOR BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-900/90 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-white">Floor Selector:</span>
        </div>

        {/* Floor Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
          <button
            type="button"
            onClick={() => onFloorSelect(null)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeFloorNumber === null
                ? "bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/25 ring-2 ring-cyan-400"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            All Floors
          </button>

          {floorLabels.map((f) => {
            const isAvailable = f.num < floorsCount;
            const isSelected = activeFloorNumber === f.num;

            return (
              <button
                key={f.num}
                type="button"
                disabled={!isAvailable}
                onClick={() => onFloorSelect(f.num)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  !isAvailable
                    ? "opacity-35 cursor-not-allowed bg-slate-950 text-slate-600 border border-slate-900"
                    : isSelected
                    ? "bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/25 ring-2 ring-cyan-400"
                    : "bg-slate-900 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700"
                }`}
                title={isAvailable ? `View only ${f.label}` : `${f.label} not present in this building`}
              >
                <span className="font-mono text-[10px] px-1 py-0.2 rounded bg-slate-800/80 text-cyan-300">
                  {f.short}
                </span>
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Toggle Expand / Collapse Drawer */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono text-slate-400 hover:text-white bg-slate-900 border border-slate-800"
          >
            <Palette className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Design Studio</span>
            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 2. CUSTOMIZATION DESIGN STUDIO DRAWER */}
      {isExpanded && (
        <div className="p-4 sm:p-5 space-y-4">
          {/* Studio Navigation Tabs & Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("exterior")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === "exterior"
                    ? "bg-cyan-500 text-slate-950 shadow-sm"
                    : "bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800"
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                Exterior Design
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("interior")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === "interior"
                    ? "bg-cyan-500 text-slate-950 shadow-sm"
                    : "bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800"
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                Interior Design
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("furniture")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === "furniture"
                    ? "bg-cyan-500 text-slate-950 shadow-sm"
                    : "bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Furniture Design
              </button>
            </div>

            {/* Save & Reset Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onResetDefaults}
                className="px-2.5 py-1.5 rounded-xl text-xs font-mono text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-all flex items-center gap-1"
                title="Reset to default design"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Defaults
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md ${
                  saveSuccess
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/20"
                }`}
              >
                {saveSuccess ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Saved!
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    {isSaving ? "Saving..." : "Save Customization"}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* TAB 1: EXTERIOR DESIGN */}
          {activeTab === "exterior" && (
            <div className="space-y-4">
              {/* Predefined Palettes */}
              <div>
                <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest mb-2">
                  Select Architectural Exterior Palette:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {(Object.keys(PREDEFINED_EXTERIOR_PALETTES) as ExteriorPaletteId[]).map((pid) => {
                    const pal = PREDEFINED_EXTERIOR_PALETTES[pid];
                    const isSelected = customizations.exterior.paletteId === pid;

                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => onExteriorPaletteChange(pid)}
                        className={`p-2.5 rounded-xl text-left border transition-all ${
                          isSelected
                            ? "bg-cyan-950/40 border-cyan-400 shadow-md shadow-cyan-500/15"
                            : "bg-slate-900/70 border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center gap-1 mb-1.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/30 shadow-inner"
                            style={{ backgroundColor: pal.colors.mainWallColor }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/30 shadow-inner"
                            style={{ backgroundColor: pal.colors.secondaryWallColor }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/30 shadow-inner"
                            style={{ backgroundColor: pal.colors.trimAccentColor }}
                          />
                        </div>
                        <div className="text-xs font-bold text-white line-clamp-1">{pal.label}</div>
                        <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5 leading-tight">
                          {pal.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Individual Exterior Element Color Pickers */}
              <div>
                <div className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-2">
                  Fine-Tune Individual Exterior Colors:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                  {[
                    { key: "mainWallColor" as const, label: "Main Wall" },
                    { key: "secondaryWallColor" as const, label: "Accent Wall" },
                    { key: "boundaryWallColor" as const, label: "Boundary Wall" },
                    { key: "roofColor" as const, label: "Roof Slab" },
                    { key: "windowFrameColor" as const, label: "Window Frame" },
                    { key: "doorColor" as const, label: "Exterior Door" },
                    { key: "balconyRailingColor" as const, label: "Balcony Glass" },
                    { key: "trimAccentColor" as const, label: "Trim / Fascia" },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between"
                    >
                      <span className="text-[11px] font-semibold text-slate-300">{item.label}</span>
                      <div className="flex items-center gap-2 mt-1.5">
                        <input
                          type="color"
                          value={customizations.exterior[item.key] || "#ffffff"}
                          onChange={(e) => onExteriorColorChange(item.key, e.target.value)}
                          className="w-6 h-6 rounded cursor-pointer border border-slate-700 bg-transparent"
                        />
                        <span className="text-[10px] font-mono text-slate-400 uppercase">
                          {customizations.exterior[item.key]}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INTERIOR DESIGN */}
          {activeTab === "interior" && (
            <div className="space-y-4">
              {/* Scope Selector */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">
                  Customization Scope:
                </span>
                <div className="flex items-center rounded-lg bg-slate-900 p-0.5 border border-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => onInteriorColorChange("scope", "current_floor")}
                    className={`px-3 py-1 rounded-md font-semibold transition-all ${
                      customizations.interior.scope === "current_floor"
                        ? "bg-cyan-500 text-slate-950 font-bold"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Current Floor Only ({activeFloorNumber !== null ? `Floor ${activeFloorNumber}` : "All"})
                  </button>
                  <button
                    type="button"
                    onClick={() => onInteriorColorChange("scope", "all_floors")}
                    className={`px-3 py-1 rounded-md font-semibold transition-all ${
                      customizations.interior.scope === "all_floors"
                        ? "bg-cyan-500 text-slate-950 font-bold"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    All Floors
                  </button>
                </div>
              </div>

              {/* Predefined Interior Themes */}
              <div>
                <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest mb-2">
                  Select Interior Design Theme:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {(Object.keys(PREDEFINED_INTERIOR_THEMES) as InteriorThemeId[]).map((tid) => {
                    const theme = PREDEFINED_INTERIOR_THEMES[tid];
                    const isSelected = customizations.interior.themeId === tid;

                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => onInteriorThemeChange(tid)}
                        className={`p-2.5 rounded-xl text-left border transition-all ${
                          isSelected
                            ? "bg-cyan-950/40 border-cyan-400 shadow-md shadow-cyan-500/15"
                            : "bg-slate-900/70 border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center gap-1 mb-1.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/30 shadow-inner"
                            style={{ backgroundColor: theme.colors.wallColor }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/30 shadow-inner"
                            style={{ backgroundColor: theme.colors.flooringColor }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/30 shadow-inner"
                            style={{ backgroundColor: theme.colors.furnitureColor }}
                          />
                        </div>
                        <div className="text-xs font-bold text-white line-clamp-1">{theme.label}</div>
                        <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5 leading-tight">
                          {theme.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Individual Interior Element Color Pickers */}
              <div>
                <div className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-2">
                  Fine-Tune Interior Materials & Finishes:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                  {[
                    { key: "wallColor" as const, label: "Room Walls" },
                    { key: "flooringColor" as const, label: "Flooring" },
                    { key: "ceilingColor" as const, label: "Ceiling" },
                    { key: "doorColor" as const, label: "Interior Door" },
                    { key: "windowFrameColor" as const, label: "Window Frame" },
                    { key: "kitchenCabinetColor" as const, label: "Kitchen Cabinets" },
                    { key: "bathroomTileColor" as const, label: "Bathroom Tiles" },
                    { key: "furnitureColor" as const, label: "Furniture Base" },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between"
                    >
                      <span className="text-[11px] font-semibold text-slate-300">{item.label}</span>
                      <div className="flex items-center gap-2 mt-1.5">
                        <input
                          type="color"
                          value={customizations.interior[item.key] || "#ffffff"}
                          onChange={(e) => onInteriorColorChange(item.key, e.target.value)}
                          className="w-6 h-6 rounded cursor-pointer border border-slate-700 bg-transparent"
                        />
                        <span className="text-[10px] font-mono text-slate-400 uppercase">
                          {customizations.interior[item.key]}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FURNITURE DESIGN */}
          {activeTab === "furniture" && (
            <div className="space-y-4">
              {/* Scope Selector */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">
                  Furniture Scope:
                </span>
                <div className="flex items-center rounded-lg bg-slate-900 p-0.5 border border-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => onFurnitureColorChange("scope", "current_floor")}
                    className={`px-3 py-1 rounded-md font-semibold transition-all ${
                      customizations.furniture.scope === "current_floor"
                        ? "bg-cyan-500 text-slate-950 font-bold"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Current Floor Only ({activeFloorNumber !== null ? `Floor ${activeFloorNumber}` : "All"})
                  </button>
                  <button
                    type="button"
                    onClick={() => onFurnitureColorChange("scope", "all_floors")}
                    className={`px-3 py-1 rounded-md font-semibold transition-all ${
                      customizations.furniture.scope === "all_floors"
                        ? "bg-cyan-500 text-slate-950 font-bold"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    All Floors
                  </button>
                </div>
              </div>

              {/* Furniture Styles Cards */}
              <div>
                <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest mb-2">
                  Select Architectural Furniture Style:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {(Object.keys(PREDEFINED_FURNITURE_STYLES) as FurnitureStyleId[]).map((sid) => {
                    const fStyle = PREDEFINED_FURNITURE_STYLES[sid];
                    const isSelected = customizations.furniture.style === sid;

                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => onFurnitureStyleChange(sid)}
                        className={`p-3 rounded-xl text-left border transition-all ${
                          isSelected
                            ? "bg-cyan-950/40 border-cyan-400 shadow-md shadow-cyan-500/15"
                            : "bg-slate-900/70 border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-bold text-white">{fStyle.label}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">
                            {fStyle.defaults.material}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-snug line-clamp-3">
                          {fStyle.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Furniture Material & Colors Customizer */}
              <div>
                <div className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-2">
                  Customize Furniture Upholstery & Finishes:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-200">Upholstery / Main Color</span>
                      <div className="text-[10px] text-slate-400">Sectional Sofas, Headboards, Chairs</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={customizations.furniture.primaryColor}
                        onChange={(e) => onFurnitureColorChange("primaryColor", e.target.value)}
                        className="w-7 h-7 rounded cursor-pointer border border-slate-700 bg-transparent"
                      />
                      <span className="text-xs font-mono text-slate-300 uppercase">
                        {customizations.furniture.primaryColor}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-200">Accent Trim Color</span>
                      <div className="text-[10px] text-slate-400">Cushions, Hardware, Headboard Accents</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={customizations.furniture.accentColor}
                        onChange={(e) => onFurnitureColorChange("accentColor", e.target.value)}
                        className="w-7 h-7 rounded cursor-pointer border border-slate-700 bg-transparent"
                      />
                      <span className="text-xs font-mono text-slate-300 uppercase">
                        {customizations.furniture.accentColor}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-200">Timber & Wood Tone</span>
                      <div className="text-[10px] text-slate-400">Coffee Tables, Wardrobes, TV Consoles</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={customizations.furniture.woodTone}
                        onChange={(e) => onFurnitureColorChange("woodTone", e.target.value)}
                        className="w-7 h-7 rounded cursor-pointer border border-slate-700 bg-transparent"
                      />
                      <span className="text-xs font-mono text-slate-300 uppercase">
                        {customizations.furniture.woodTone}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

