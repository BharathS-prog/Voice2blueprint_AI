"use client";

import React from "react";
import { BusinessConceptModelSpec } from "@/lib/types/blueprint";
import { ShoppingBag, ArrowRight, Sparkles, Star, Check, Globe } from "lucide-react";

interface StorefrontViewerProps {
  model: BusinessConceptModelSpec;
}

export default function StorefrontViewer({ model }: StorefrontViewerProps) {
  const vc = model.visualConfig;
  const accent = vc?.accentColor || "#06b6d4";
  const densityGap = vc?.layoutDensity === "compact" ? "space-y-4" : vc?.layoutDensity === "spacious" ? "space-y-10" : "space-y-8";

  return (
    <div
      className={`${densityGap} rounded-2xl transition-colors`}
      style={vc?.backgroundColor ? { backgroundColor: vc.backgroundColor, padding: "1.5rem" } : undefined}
    >
      {/* 1. Interactive Storefront Concept Mockup */}
      <div
        className="p-8 rounded-2xl glass-panel-glow border border-slate-800 space-y-6"
        style={vc?.surfaceColor ? { backgroundColor: vc.surfaceColor } : undefined}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest block mb-1" style={{ color: accent }}>
              DIGITAL STOREFRONT CONCEPT {vc?.themePreset && vc.themePreset !== "default" ? `· ${vc.themePreset.toUpperCase()}` : ""}
            </span>
            <h3 className="text-2xl font-bold text-white">{model.storefrontConcept.brandName}</h3>
            <p className="text-sm italic mt-0.5" style={{ color: accent }}>"{model.storefrontConcept.tagline}"</p>
          </div>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
            E-Commerce Conversion Optimized
          </span>
        </div>

        <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
          {model.storefrontConcept.heroPitch}
        </p>

        {/* Product Tiers Gallery */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
          {model.storefrontConcept.productTiers.map((tier, idx) => (
            <div key={idx} className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-3">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-white text-base mb-1">{tier.name}</h4>
                <div className="text-xl font-extrabold text-cyan-400 font-mono mb-4">{tier.price}</div>
                <ul className="space-y-2 text-xs text-slate-300">
                  {tier.features.map((feat, fIdx) => (
                    <li key={fIdx} className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                className="w-full py-2.5 rounded-xl text-slate-950 font-bold text-xs hover:brightness-110 transition-all shadow-md"
                style={{ backgroundColor: accent }}
              >
                Add to Cart
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Customer Acquisition & Conversion Journey Funnel */}
      <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
        <h4 className="text-base font-bold text-white flex items-center gap-2">
          <Globe className="w-4 h-4 text-cyan-400" />
          End-to-End Customer Conversion Journey
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {model.customerTouchpoints.map((step, sIdx) => (
            <div key={sIdx} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs space-y-2">
              <span className="font-mono text-cyan-400 text-[10px] font-bold uppercase tracking-wider block">
                Stage {sIdx + 1}: {step.stage}
              </span>
              <div className="font-semibold text-white">{step.channel}</div>
              <p className="text-slate-400 text-[11px]">{step.action}</p>
              <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-emerald-400">
                Target: {step.conversionGoal}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

