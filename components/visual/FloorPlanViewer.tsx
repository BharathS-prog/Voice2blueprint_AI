"use client";

import React, { useState, useEffect } from "react";
import { Download, Layers, Maximize2, CheckCircle2, Compass, Ruler, Eye, Table } from "lucide-react";
import { CivilBuildingModelSpec, RoomSpec } from "@/lib/types/blueprint";

interface FloorPlanViewerProps {
  model: CivilBuildingModelSpec;
  className?: string;
  selectedFloorNumber?: number | null;
  onRoomSelect?: (room: RoomSpec | null) => void;
}

export default function FloorPlanViewer({
  model,
  className = "",
  selectedFloorNumber = null,
  onRoomSelect,
}: FloorPlanViewerProps) {
  const [selectedFloorIndex, setSelectedFloorIndex] = useState(
    selectedFloorNumber !== null && selectedFloorNumber !== undefined ? selectedFloorNumber : 0
  );
  const [hoveredRoom, setHoveredRoom] = useState<RoomSpec | null>(null);
  const [showDimensionsOverlay, setShowDimensionsOverlay] = useState(true);

  // Synchronize with external floor selector
  useEffect(() => {
    if (selectedFloorNumber !== null && selectedFloorNumber !== undefined) {
      if (selectedFloorNumber >= 0 && selectedFloorNumber < model.floors.length) {
        setSelectedFloorIndex(selectedFloorNumber);
      }
    }
  }, [selectedFloorNumber, model.floors.length]);

  const plotWidth = model.plotWidthFt || 20;
  const plotLength = model.plotLengthFt || 25;

  const currentFloor = model.floors[selectedFloorIndex] || model.floors[0];

  // Scale factor: 1 foot = 18 SVG units
  const scale = 18;
  const svgWidth = (plotWidth + 8) * scale;
  const svgHeight = (plotLength + 10) * scale;
  const offsetX = 4 * scale;
  const offsetY = 5 * scale;

  const handleDownloadSvg = () => {
    const svgElement = document.getElementById("civil-floor-plan-svg");
    if (!svgElement) return;
    const svgData = new XMLSerializer().serializeToString(svgElement);
    const blob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${model.architecturalStyle.toLowerCase().replace(/[^a-z0-9]/g, "_")}_floor_plan_${currentFloor.name.toLowerCase().replace(/\s+/g, "_")}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasPoolOnGf = (model.hasPool || !!model.poolSpec) && selectedFloorIndex === 0;

  return (
    <div className={`glass-panel rounded-2xl p-6 border border-slate-800 space-y-6 ${className}`}>
      {/* Floor Plan Header & Level Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
              COORDINATED 2D ARCHITECTURAL CAD BLUEPRINT
            </span>
          </div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            {currentFloor.name} Architectural Plan
            <span className="text-xs font-normal text-slate-400 font-mono">
              (Elevation: +{currentFloor.elevationYFt}′ • Plot: {plotWidth}′ × {plotLength}′)
            </span>
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {/* Level selector buttons */}
          <div className="flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
            {model.floors.map((floor, idx) => (
              <button
                key={floor.floorNumber}
                type="button"
                onClick={() => {
                  setSelectedFloorIndex(idx);
                  setHoveredRoom(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  selectedFloorIndex === idx
                    ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {floor.name}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowDimensionsOverlay(!showDimensionsOverlay)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
              showDimensionsOverlay
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
                : "bg-slate-900 text-slate-400 border-slate-800"
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            Dimensions
          </button>

          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs border border-slate-800 transition-all"
            title="Download Floor Plan as SVG"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            SVG
          </button>
        </div>
      </div>

      {/* SVG CAD Canvas */}
      <div className="w-full overflow-x-auto flex items-center justify-center p-4 bg-slate-950/70 rounded-2xl border border-slate-900 min-h-[480px]">
        <svg
          id="civil-floor-plan-svg"
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full max-w-2xl h-auto select-none"
        >
          {/* Background Grid Pattern */}
          <defs>
            <pattern id="cadGrid" width={scale * 2} height={scale * 2} patternUnits="userSpaceOnUse">
              <path d={`M ${scale * 2} 0 L 0 0 0 ${scale * 2}`} fill="none" stroke="rgba(0, 240, 255, 0.05)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width={svgWidth} height={svgHeight} fill="url(#cadGrid)" />

          {/* Plot Boundary Outer Outline */}
          <rect
            x={offsetX}
            y={offsetY}
            width={plotWidth * scale}
            height={plotLength * scale}
            fill="#091124"
            stroke="#38bdf8"
            strokeWidth="3"
            strokeDasharray="6 3"
          />

          {/* North Direction Compass */}
          <g transform={`translate(${offsetX + plotWidth * scale - 45}, ${offsetY - 30})`}>
            <circle cx="16" cy="16" r="15" fill="#0f172a" stroke="#00f0ff" strokeWidth="1.5" />
            <polygon points="16,4 21,17 16,14 11,17" fill="#00f0ff" />
            <polygon points="16,28 21,17 16,14 11,17" fill="#475569" />
            <text x="13" y="10" fill="#ffffff" fontSize="9" fontFamily="sans-serif" fontWeight="bold">N</text>
          </g>

          {/* Plot Width Dimension Line */}
          {showDimensionsOverlay && (
            <>
              <line
                x1={offsetX}
                y1={offsetY - 14}
                x2={offsetX + plotWidth * scale}
                y2={offsetY - 14}
                stroke="#38bdf8"
                strokeWidth="1.5"
              />
              <line x1={offsetX} y1={offsetY - 20} x2={offsetX} y2={offsetY - 8} stroke="#38bdf8" strokeWidth="1.5" />
              <line x1={offsetX + plotWidth * scale} y1={offsetY - 20} x2={offsetX + plotWidth * scale} y2={offsetY - 8} stroke="#38bdf8" strokeWidth="1.5" />
              <text
                x={offsetX + (plotWidth * scale) / 2}
                y={offsetY - 18}
                textAnchor="middle"
                fill="#38bdf8"
                fontSize="12"
                fontFamily="monospace"
                fontWeight="bold"
              >
                {plotWidth}′-0″ (PLOT FRONTAGE)
              </text>

              {/* Plot Length Dimension Line */}
              <line
                x1={offsetX - 14}
                y1={offsetY}
                x2={offsetX - 14}
                y2={offsetY + plotLength * scale}
                stroke="#38bdf8"
                strokeWidth="1.5"
              />
              <line x1={offsetX - 20} y1={offsetY} x2={offsetX - 8} y2={offsetY} stroke="#38bdf8" strokeWidth="1.5" />
              <line x1={offsetX - 20} y1={offsetY + plotLength * scale} x2={offsetX - 8} y2={offsetY + plotLength * scale} stroke="#38bdf8" strokeWidth="1.5" />
              <text
                x={offsetX - 20}
                y={offsetY + (plotLength * scale) / 2}
                textAnchor="middle"
                transform={`rotate(-90 ${offsetX - 20} ${offsetY + (plotLength * scale) / 2})`}
                fill="#38bdf8"
                fontSize="12"
                fontFamily="monospace"
                fontWeight="bold"
              >
                {plotLength}′-0″ (PLOT DEPTH)
              </text>
            </>
          )}

          {/* Render Rooms for Selected Floor */}
          {currentFloor.rooms.map((room) => {
            const rx = offsetX + room.x * scale;
            const ry = offsetY + room.z * scale;
            const rw = room.width * scale;
            const rh = room.depth * scale;
            const isHovered = hoveredRoom?.id === room.id;

            return (
              <g
                key={room.id}
                className="cursor-pointer transition-all"
                onMouseEnter={() => {
                  setHoveredRoom(room);
                  onRoomSelect?.(room);
                }}
                onClick={() => {
                  setHoveredRoom(room);
                  onRoomSelect?.(room);
                }}
              >
                {/* Room Floor Fill */}
                <rect
                  x={rx}
                  y={ry}
                  width={rw}
                  height={rh}
                  fill={
                    isHovered
                      ? "#0284c7"
                      : room.type === "balcony"
                      ? "#0d3b66"
                      : room.type === "terrace"
                      ? "#1e293b"
                      : room.type === "pool"
                      ? "#0369a1"
                      : "#0f172a"
                  }
                  stroke={isHovered ? "#00f0ff" : "#38bdf8"}
                  strokeWidth="2.5"
                  fillOpacity={isHovered ? 0.45 : room.type === "pool" ? 0.75 : 0.85}
                />

                {/* Interior Wall Thickness Offset */}
                <rect
                  x={rx + 4}
                  y={ry + 4}
                  width={Math.max(0, rw - 8)}
                  height={Math.max(0, rh - 8)}
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="1"
                />

                {/* Room Name Label */}
                <text
                  x={rx + rw / 2}
                  y={ry + rh / 2 - 8}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="12"
                  fontFamily="sans-serif"
                  fontWeight="bold"
                >
                  {room.name}
                </text>

                {/* Clear Internal Room Dimensions */}
                <text
                  x={rx + rw / 2}
                  y={ry + rh / 2 + 10}
                  textAnchor="middle"
                  fill="#38bdf8"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {room.width}′-0″ × {room.depth}′-0″ ({room.width * room.depth} sq. ft)
                </text>

                {/* Individual Room Dimension Witness Lines if Overlay Active */}
                {showDimensionsOverlay && isHovered && (
                  <g>
                    {/* Top dimension */}
                    <line x1={rx} y1={ry - 4} x2={rx + rw} y2={ry - 4} stroke="#00f0ff" strokeWidth="1" />
                    <text x={rx + rw / 2} y={ry - 7} textAnchor="middle" fill="#00f0ff" fontSize="9" fontFamily="monospace">
                      {room.width}′
                    </text>
                    {/* Left dimension */}
                    <line x1={rx - 4} y1={ry} x2={rx - 4} y2={ry + rh} stroke="#00f0ff" strokeWidth="1" />
                    <text x={rx - 7} y={ry + rh / 2} textAnchor="middle" fill="#00f0ff" fontSize="9" fontFamily="monospace" transform={`rotate(-90 ${rx - 7} ${ry + rh / 2})`}>
                      {room.depth}′
                    </text>
                  </g>
                )}

                {/* Door Opening Arcs */}
                {room.doors &&
                  room.doors.map((door, dIdx) => (
                    <g key={dIdx}>
                      <path
                        d={`M ${rx + 15} ${ry} A 20 20 0 0 1 ${rx + 35} ${ry + 20}`}
                        fill="none"
                        stroke="#22c55e"
                        strokeWidth="2"
                        strokeDasharray="2 2"
                      />
                      <text x={rx + 22} y={ry + 10} fill="#22c55e" fontSize="8" fontFamily="monospace">
                        D1
                      </text>
                    </g>
                  ))}

                {/* Window Marks */}
                {room.windows &&
                  room.windows.map((win, wIdx) => (
                    <g key={wIdx}>
                      <rect x={rx + rw / 2 - 15} y={ry - 2} width={30} height={4} fill="#38dbfd" />
                      <text x={rx + rw / 2} y={ry - 4} textAnchor="middle" fill="#38dbfd" fontSize="8" fontFamily="monospace">
                        W1
                      </text>
                    </g>
                  ))}
              </g>
            );
          })}

          {/* Swimming Pool if on Ground Floor */}
          {hasPoolOnGf && (
            <g transform={`translate(${offsetX + 40}, ${offsetY + plotLength * scale + 15})`}>
              <rect x="0" y="0" width={14 * scale} height={8 * scale} fill="#0284c7" stroke="#38bdf8" strokeWidth="2" fillOpacity="0.85" />
              <text x={(14 * scale) / 2} y={(8 * scale) / 2} textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">
                In-Ground Lap Pool (14′ × 22′ • 5.5′ Deep)
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Room Details & Dimensions Schedule Table */}
      <div className="space-y-4 pt-2">
        <h4 className="text-sm font-bold text-white flex items-center gap-2">
          <Table className="w-4 h-4 text-cyan-400" />
          {currentFloor.name} Architectural Dimensional Schedule
        </h4>
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 font-mono text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Room Name</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Clear Dimensions (W × D)</th>
                <th className="py-2.5 px-3">Carpet Area</th>
                <th className="py-2.5 px-3">Wall Thickness</th>
                <th className="py-2.5 px-3">Flooring Specification</th>
                <th className="py-2.5 px-3">Openings (D / W)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 bg-slate-950/50">
              {currentFloor.rooms.map((room) => (
                <tr key={room.id} className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-2.5 px-3 font-semibold text-white">{room.name}</td>
                  <td className="py-2.5 px-3 text-cyan-400 capitalize">{room.type}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-200">
                    {room.width}′-0″ × {room.depth}′-0″
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-emerald-400">
                    {room.width * room.depth} sq. ft.
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-400">
                    {room.type === "balcony" ? "3.5″ Railing" : "9″ Ext / 4.5″ Int"}
                  </td>
                  <td className="py-2.5 px-3 text-slate-300">{room.flooring}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-400">
                    {room.doors?.length || 0} Doors / {room.windows?.length || 0} Windows
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
