"use client";

import React, { useState } from "react";
import { CivilBuildingModelSpec } from "@/lib/types/blueprint";
import { Building2, ShieldAlert, Layers, DollarSign, Check, HardHat, FileSpreadsheet } from "lucide-react";

interface ElevationViewsProps {
  model: CivilBuildingModelSpec;
}

export default function ElevationViews({ model }: ElevationViewsProps) {
  const [activeElevation, setActiveElevation] = useState<"front" | "side">("front");

  const totalFloors = model.floorsCount;
  const buildingHeight = totalFloors * 10 + 3.5; // floors + parapet

  return (
    <div className="space-y-8">
      {/* 1. Coordinated 2D Architectural Elevations View */}
      <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                ARCHITECTURAL ELEVATIONS
              </span>
            </div>
            <h3 className="text-lg font-bold text-white capitalize">
              {activeElevation} Elevation View (Height: {buildingHeight}′-0″)
            </h3>
          </div>

          <div className="flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setActiveElevation("front")}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeElevation === "front" ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20" : "text-slate-400 hover:text-white"
              }`}
            >
              Front Facade Elevation
            </button>
            <button
              type="button"
              onClick={() => setActiveElevation("side")}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeElevation === "side" ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20" : "text-slate-400 hover:text-white"
              }`}
            >
              Side Profile Elevation
            </button>
          </div>
        </div>

        {/* SVG Architectural Elevation Rendering */}
        <div className="w-full flex items-center justify-center p-6 bg-slate-950/80 rounded-2xl border border-slate-900">
          <svg viewBox="0 0 600 380" className="w-full max-w-xl h-auto select-none">
            {/* Ground Line */}
            <line x1="20" y1="320" x2="580" y2="320" stroke="#64748b" strokeWidth="3" />
            <text x="30" y="340" fill="#64748b" fontSize="11" fontFamily="monospace">±0.00 NATURAL GROUND LEVEL (NGL)</text>

            {/* Plinth Level Line */}
            <line x1="50" y1="290" x2="550" y2="290" stroke="#00f0ff" strokeWidth="1.5" strokeDasharray="4 2" />
            <text x="60" y="285" fill="#00f0ff" fontSize="10" fontFamily="monospace">+2.50′ PLINTH FINISH LEVEL</text>

            {/* Ground Floor Massing */}
            <rect x="120" y="160" width="360" height="130" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.5" />
            <text x="300" y="235" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="sans-serif">GROUND FLOOR (Clear Ht: 10′-0″)</text>

            {/* Ground Floor Main Door & Windows */}
            <rect x="150" y="195" width="45" height="95" fill="#0f172a" stroke="#22c55e" strokeWidth="2" />
            <text x="172" y="250" textAnchor="middle" fill="#22c55e" fontSize="9" fontFamily="sans-serif">DOOR</text>

            <rect x="230" y="200" width="70" height="60" fill="#0284c7" stroke="#38dbfd" strokeWidth="2" fillOpacity="0.4" />
            <rect x="340" y="200" width="100" height="60" fill="#0284c7" stroke="#38dbfd" strokeWidth="2" fillOpacity="0.4" />

            {/* First Floor Massing (if 2 floors) */}
            {totalFloors >= 2 && (
              <>
                <line x1="50" y1="160" x2="550" y2="160" stroke="#00f0ff" strokeWidth="1.5" strokeDasharray="4 2" />
                <text x="60" y="155" fill="#00f0ff" fontSize="10" fontFamily="monospace">+12.50′ FIRST FLOOR LEVEL</text>

                <rect x="120" y="45" width="360" height="115" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
                <text x="300" y="110" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="sans-serif">FIRST FLOOR (Master Suite & Balcony)</text>

                {/* Balcony Projection with Glass Railing */}
                <rect x="100" y="125" width="90" height="35" fill="#0369a1" fillOpacity="0.3" stroke="#00f0ff" strokeWidth="1.5" />
                <line x1="100" y1="125" x2="190" y2="125" stroke="#00f0ff" strokeWidth="2" />
                <text x="145" y="145" textAnchor="middle" fill="#00f0ff" fontSize="9" fontFamily="sans-serif">BALCONY</text>

                {/* First floor windows */}
                <rect x="240" y="70" width="80" height="60" fill="#0284c7" stroke="#38dbfd" strokeWidth="2" fillOpacity="0.4" />
                <rect x="360" y="70" width="80" height="60" fill="#0284c7" stroke="#38dbfd" strokeWidth="2" fillOpacity="0.4" />

                {/* Roof Slab & Parapet */}
                <line x1="50" y1="45" x2="550" y2="45" stroke="#00f0ff" strokeWidth="1.5" strokeDasharray="4 2" />
                <text x="60" y="40" fill="#00f0ff" fontSize="10" fontFamily="monospace">+22.50′ ROOF TERRACE LEVEL</text>

                <rect x="110" y="15" width="380" height="30" fill="none" stroke="#64748b" strokeWidth="2" />
                <text x="300" y="32" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="sans-serif">TERRACE SAFETY PARAPET (3′-6″)</text>
              </>
            )}
          </svg>
        </div>
      </div>

      {/* 2. Materials, Finishes & Quantity Estimates Board */}
      <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <HardHat className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-mono text-amber-400 uppercase tracking-widest">
                PRELIMINARY CIVIL QUANTITY SURVEY & BUDGET
              </span>
            </div>
            <h3 className="text-lg font-bold text-white">Materials & Structural Estimates</h3>
          </div>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
            Built-Up Area: {model.builtUpAreaSqFt} sq. ft
          </span>
        </div>

        {/* Quantity Survey Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800 font-mono">
              <tr>
                <th className="py-2.5 px-3">Structural Material</th>
                <th className="py-2.5 px-3">Estimated Quantity</th>
                <th className="py-2.5 px-3">Application / Structural Coverage</th>
                <th className="py-2.5 px-3 text-right">Approx Budget Range</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {model.civilQuantityEstimates.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-900/40">
                  <td className="py-3 px-3 font-semibold text-white">{item.material}</td>
                  <td className="py-3 px-3 font-mono text-cyan-400">{item.quantity}</td>
                  <td className="py-3 px-3 text-slate-400 max-w-sm">{item.coverage}</td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-400 font-bold">{item.approxCostRange}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Materials & Finishes Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-800 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
            <span className="text-slate-500 block mb-1">Exterior Finish</span>
            <span className="text-slate-200 font-medium">{model.materials.exteriorWalls}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
            <span className="text-slate-500 block mb-1">Architectural Glazing</span>
            <span className="text-slate-200 font-medium">{model.materials.glazing}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
            <span className="text-slate-500 block mb-1">Primary Flooring</span>
            <span className="text-slate-200 font-medium">{model.materials.flooringPrimary}</span>
          </div>
        </div>
      </div>

      {/* 3. Mandatory Safety & Professional Disclaimer Alert */}
      <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <strong className="font-bold text-amber-300 block">Engineering & Regulatory Disclaimer</strong>
          <p className="leading-relaxed text-slate-300">
            {model.regulatoryDisclaimer}
          </p>
        </div>
      </div>
    </div>
  );
}

