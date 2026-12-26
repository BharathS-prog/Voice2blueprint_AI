"use client";

import React, { useState } from "react";
import { SoftwarePrototypeModelSpec, ScreenSpec } from "@/lib/types/blueprint";
import { Smartphone, ArrowRight, Check, Search, Calendar, User, ArrowLeft, Star, Heart } from "lucide-react";

interface SoftwarePrototypeViewerProps {
  model: SoftwarePrototypeModelSpec;
}

export default function SoftwarePrototypeViewer({ model }: SoftwarePrototypeViewerProps) {
  const [activeScreenIndex, setActiveScreenIndex] = useState(0);
  const currentScreen: ScreenSpec = model.screens[activeScreenIndex] || model.screens[0];
  const vc = model.visualConfig;
  const accent = vc?.accentColor || model.primaryBrandColor || "#06b6d4";
  const bgStyle = vc?.backgroundColor ? { backgroundColor: vc.backgroundColor } : undefined;
  const densityClass =
    vc?.layoutDensity === "compact" ? "space-y-4" : vc?.layoutDensity === "spacious" ? "space-y-10" : "space-y-8";

  return (
    <div className={`${densityClass} rounded-2xl transition-colors`} style={bgStyle}>
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl glass-panel border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accent }} />
            <span className="text-xs font-mono uppercase tracking-widest" style={{ color: accent }}>
              INTERACTIVE DEVICE PROTOTYPE {vc?.themePreset && vc.themePreset !== "default" ? `· ${vc.themePreset.toUpperCase()}` : ""}
            </span>
          </div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            {model.platform} Prototype Simulator
          </h3>
        </div>

        {/* Screen switcher tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
          {model.screens.map((screen, idx) => (
            <button
              key={screen.id}
              type="button"
              onClick={() => setActiveScreenIndex(idx)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeScreenIndex === idx
                  ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {screen.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Mobile Phone Device Frame Simulator */}
        <div className="lg:col-span-5 flex justify-center">
          <div
            className="w-[320px] h-[640px] rounded-[48px] p-4 border-[8px] border-slate-800 shadow-2xl flex flex-col relative overflow-hidden transition-colors"
            style={{ backgroundColor: vc?.surfaceColor || vc?.backgroundColor || "#020617", borderColor: accent + "44" }}
          >
            {/* Phone Speaker Notch */}
            <div className="w-32 h-4 bg-slate-800 rounded-full mx-auto mb-3 shrink-0" />

            {/* In-App Screen Content */}
            <div className="flex-1 flex flex-col justify-between overflow-y-auto space-y-4 px-2 scrollbar-none">
              <div>
                {/* Screen Header Bar */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    {activeScreenIndex > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveScreenIndex((prev) => Math.max(0, prev - 1))}
                        className="p-1 rounded-md text-slate-400 hover:text-white"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                    )}
                    <span className="text-xs font-bold text-white line-clamp-1">{currentScreen.title}</span>
                  </div>
                  <Heart className="w-4 h-4 text-rose-400" />
                </div>

                {/* Simulated Screen Components */}
                <div className="space-y-3 pt-3">
                  {currentScreen.components.map((comp, cIdx) => (
                    <div key={cIdx}>
                      {comp.type === "header" && (
                        <div className="text-sm font-extrabold text-white">{comp.label}</div>
                      )}

                      {comp.type === "input" && (
                        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400">
                          <Search className="w-3.5 h-3.5 text-cyan-400" />
                          <span>{comp.label}</span>
                        </div>
                      )}

                      {comp.type === "card" && (
                        <div className="p-3 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800/80 border border-slate-800 text-xs text-slate-200 space-y-1">
                          <span className="text-[10px] text-cyan-400 font-mono block">HIGHLIGHT</span>
                          <p className="text-[11px] leading-relaxed">{comp.label}</p>
                        </div>
                      )}

                      {comp.type === "list" && (
                        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-300">
                          {comp.label}
                        </div>
                      )}

                      {comp.type === "avatar" && (
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
                          <div className="w-10 h-10 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs shrink-0">
                            Dr
                          </div>
                          <div className="text-[11px] text-slate-300 font-medium">{comp.label}</div>
                        </div>
                      )}

                      {comp.type === "button" && (
                        <button
                          type="button"
                          onClick={() => {
                            if (activeScreenIndex < model.screens.length - 1) {
                              setActiveScreenIndex((prev) => prev + 1);
                            } else {
                              setActiveScreenIndex(0);
                            }
                          }}
                          className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20 hover:brightness-110 transition-all flex items-center justify-center gap-1.5"
                        >
                          {comp.label}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom In-App Tab Bar */}
              <div className="pt-2 pb-1 border-t border-slate-800 flex items-center justify-around text-slate-500 text-[10px]">
                <div className="text-cyan-400 font-bold flex flex-col items-center">
                  <Calendar className="w-4 h-4" />
                  <span>Book</span>
                </div>
                <div className="flex flex-col items-center hover:text-slate-300">
                  <Search className="w-4 h-4" />
                  <span>Explore</span>
                </div>
                <div className="flex flex-col items-center hover:text-slate-300">
                  <User className="w-4 h-4" />
                  <span>Profile</span>
                </div>
              </div>
            </div>

            {/* Phone Home Bar */}
            <div className="w-28 h-1 bg-slate-700 rounded-full mx-auto mt-2 shrink-0" />
          </div>
        </div>

        {/* Right: Screen Flow & Navigation Specification */}
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-cyan-400" />
              Screen Details & Specifications
            </h4>
            <div className="space-y-2 text-xs">
              <div className="text-slate-400">
                Route: <code className="text-cyan-300 font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800">{currentScreen.route}</code>
              </div>
              <div className="text-slate-400">
                Purpose: <span className="text-slate-200">{currentScreen.purpose}</span>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
            <h4 className="text-sm font-bold text-white">Screen Navigation Flow</h4>
            <div className="space-y-3 text-xs">
              {model.userFlow.map((flow, fIdx) => (
                <div key={fIdx} className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-cyan-400">{flow.from}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                    <span className="text-emerald-400">{flow.to}</span>
                  </div>
                  <span className="text-slate-400 text-[11px] italic">Trigger: {flow.trigger}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

