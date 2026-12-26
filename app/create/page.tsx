"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mic,
  PenTool,
  Sparkles,
  ArrowRight,
  Cpu,
  Layers,
  Database,
  Code2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sliders,
  Shield,
  HelpCircle,
  Home,
  Compass,
  Building2,
  Navigation,
  HardHat,
  Palette,
  Table,
  IndianRupee,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import VoiceInputWidget from "@/components/voice/VoiceInputWidget";

function CreatePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeMode, setActiveMode] = useState<"voice" | "text">("voice");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [domain, setDomain] = useState("Web & Cloud Applications");
  const [complexity, setComplexity] = useState("Production / Balanced");
  const [timelineWeeks, setTimelineWeeks] = useState(12);
  const [modeSetting, setModeSetting] = useState<"ai" | "demo">("ai");

  // Multi-stage generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStage, setGenerationStage] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isCivilDomain =
    domain.toLowerCase().includes("construction") ||
    domain.toLowerCase().includes("architect") ||
    domain.toLowerCase().includes("civil") ||
    description.toLowerCase().includes("house") ||
    description.toLowerCase().includes("villa") ||
    description.toLowerCase().includes("residential") ||
    description.toLowerCase().includes("apartment") ||
    description.toLowerCase().includes("building") ||
    description.toLowerCase().includes("sq ft") ||
    description.toLowerCase().includes("g+2");

  const STAGES = isCivilDomain
    ? [
        { title: "Part 1: Generating House Overview & Spatial Zoning", icon: Home },
        { title: "Part 2: Drafting 2D CAD Architectural Floor Plans", icon: Compass },
        { title: "Part 3: Synthesizing Furnished 3D Floor Plan (Isometric)", icon: Layers },
        { title: "Part 4: Constructing Realistic 3D Exterior Facade & Landscaping", icon: Building2 },
        { title: "Part 5: Designing Realistic Interior Rooms & 3D Furnishings", icon: Sliders },
        { title: "Part 6: Baking First-Person Walkthrough & Collision Boundaries", icon: Navigation },
        { title: "Part 7: Engineering Structural Foundation & RCC Column Grid", icon: HardHat },
        { title: "Part 8: Calibrating Physical Materials, Finishes & Lighting", icon: Palette },
        { title: "Part 9: Computing Accurate Quantity Takeoff (BoQ) from 3D Geometry", icon: Table },
        { title: "Part 10: Syncing Live Tamil Nadu Material Rates & Local City Estimator", icon: IndianRupee },
      ]
    : [
        { title: "Analyzing Problem & Extracting Requirements", icon: Layers },
        { title: "Designing System Architecture & Components", icon: Cpu },
        { title: "Modeling Database Entities, Relations & SQL DDL", icon: Database },
        { title: "Specifying REST APIs & Interactive Flowcharts", icon: Sliders },
        { title: "Evaluating Feasibility, Cloud Costs & Roadmaps", icon: Shield },
        { title: "Synthesizing Starter Code & Scaffolding ZIP", icon: Code2 },
      ];

  useEffect(() => {
    const queryIdea = searchParams.get("idea");
    if (queryIdea) {
      setDescription(queryIdea);
      setActiveMode("text");
      // Auto infer a starter title
      const words = queryIdea.trim().split(/\s+/).slice(0, 5).join(" ");
      setTitle(`${words}...`);
    }
  }, [searchParams]);

  const handleVoiceTranscriptReady = (transcript: string) => {
    setDescription(transcript);
    if (!title) {
      const words = transcript.trim().split(/\s+/).slice(0, 5).join(" ");
      setTitle(`${words}...`);
    }
    setActiveMode("text");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!description.trim() || description.trim().length < 15) {
      setErrorMessage("Please describe your idea with at least 15 characters so Voice2Blueprint AI can design a meaningful architecture.");
      return;
    }

    const finalTitle = title.trim() || description.trim().split(/\s+/).slice(0, 5).join(" ");

    try {
      setIsGenerating(true);
      setGenerationStage(0);

      // Staged progress ticker for visual feedback
      const timer = setInterval(() => {
        setGenerationStage((prev) => {
          if (prev < STAGES.length - 1) return prev + 1;
          return prev;
        });
      }, 900);

      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: finalTitle,
          description: description.trim(),
          domain,
          complexity,
          timelineWeeks,
          mode: modeSetting,
        }),
      });

      clearInterval(timer);

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Blueprint synthesis encountered an issue.");
      }

      // Finish stage
      setGenerationStage(STAGES.length);

      // Brief transition delay before routing to interactive workspace
      setTimeout(() => {
        router.push(`/projects/${data.project.id}`);
      }, 600);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Failed to generate blueprint. Please try again.");
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="text-center max-w-xl mx-auto mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-medium mb-3">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            IDEA WORKSPACE
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Design Your Next Project
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">
            Speak your concept into the microphone or enter details below. Voice2Blueprint AI will architect the complete technical foundation.
          </p>
        </div>

        {/* Input Mode Selector Tabs */}
        <div className="flex items-center justify-center p-1 bg-slate-900/90 rounded-2xl border border-slate-800 max-w-xs mx-auto mb-8">
          <button
            type="button"
            onClick={() => setActiveMode("voice")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeMode === "voice"
                ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Mic className="w-4 h-4" />
            Voice Input
          </button>
          <button
            type="button"
            onClick={() => setActiveMode("text")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeMode === "text"
                ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <PenTool className="w-4 h-4" />
            Detailed Form
          </button>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Active Mode Form Container */}
        {activeMode === "voice" ? (
          <div className="space-y-6">
            <VoiceInputWidget
              initialText={description}
              onTranscriptReady={handleVoiceTranscriptReady}
            />

            <div className="text-center text-xs text-slate-500">
              Prefer typing? Switch to the{" "}
              <button
                type="button"
                onClick={() => setActiveMode("text")}
                className="text-cyan-400 underline hover:text-cyan-300"
              >
                Detailed Form
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="glass-panel-glow rounded-2xl p-6 sm:p-8 space-y-6">
            {/* Project Title Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Project Title (Optional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., AgriSense: Autonomous Solar Irrigation Network"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/60 transition-all"
              />
            </div>

            {/* Idea Description Field */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Describe Your Idea <span className="text-cyan-400">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setActiveMode("voice")}
                  className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium"
                >
                  <Mic className="w-3.5 h-3.5" /> Switch to Voice
                </button>
              </div>
              <textarea
                rows={5}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what problem your project solves, who the target users are, what key features you envision, and any hardware or compliance requirements..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/60 transition-all resize-y"
              />
              <div className="text-[11px] text-slate-500 mt-1">
                Tip: The more context you provide, the richer and more tailored your architecture and schema will be.
              </div>
            </div>

            {/* Domain & Complexity Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Target Domain
                </label>
                <select
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-cyan-500/60"
                >
                  <option value="Web & Cloud Applications">Web &amp; Cloud Applications</option>
                  <option value="Artificial Intelligence & ML">Artificial Intelligence &amp; ML</option>
                  <option value="IoT & Embedded Hardware">IoT &amp; Embedded Hardware</option>
                  <option value="Smart Agriculture">Smart Agriculture &amp; Environmental</option>
                  <option value="Healthcare & Biotech">Healthcare &amp; Biotech</option>
                  <option value="FinTech & Blockchain">FinTech &amp; Blockchain</option>
                  <option value="Mobile & Cross-Platform">Mobile &amp; Cross-Platform</option>
                  <option value="Industrial & Manufacturing">Industrial &amp; Manufacturing</option>
                  <option value="E-Commerce & Digital Business">E-Commerce &amp; Digital Business</option>
                  <option value="Enterprise & SaaS">Enterprise &amp; SaaS</option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Looking for Civil Engineering &amp; 3D House Design?{" "}
                  <a
                    href={process.env.NEXT_PUBLIC_CIVIL_STUDIO_URL || "http://localhost:3002"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-400 hover:underline"
                  >
                    Open Civil Studio →
                  </a>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Target Complexity Tier
                </label>
                <select
                  value={complexity}
                  onChange={(e) => setComplexity(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-cyan-500/60"
                >
                  <option value="MVP / Prototype">MVP / Fast Hackathon Prototype (Solo Dev)</option>
                  <option value="Production / Balanced">Production / Balanced (Modular Monolith)</option>
                  <option value="Enterprise / High-Scale">Enterprise / High-Scale (Distributed Microservices)</option>
                </select>
              </div>
            </div>

            {/* Timeline Slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-slate-300 uppercase tracking-wider">
                  Target Roadmap Horizon
                </span>
                <span className="font-mono text-cyan-400 font-bold">{timelineWeeks} Weeks</span>
              </div>
              <input
                type="range"
                min={4}
                max={24}
                step={2}
                value={timelineWeeks}
                onChange={(e) => setTimelineWeeks(Number(e.target.value))}
                className="w-full accent-cyan-400 bg-slate-800 rounded-lg h-2 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                <span>4 Weeks (Rapid MVP)</span>
                <span>12 Weeks (Standard Quarter)</span>
                <span>24 Weeks (Full Product)</span>
              </div>
            </div>

            {/* Submit Action */}
            <div className="pt-4 border-t border-slate-800/80 flex items-center justify-end">
              <button
                type="submit"
                disabled={isGenerating || !description.trim()}
                className={`inline-flex items-center gap-2 px-8 py-3.5 rounded-xl font-semibold text-sm transition-all shadow-xl ${
                  isGenerating || !description.trim()
                    ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50"
                    : "bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white shadow-cyan-500/25 hover:shadow-cyan-500/40"
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Synthesize Complete Blueprint
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* Live Multi-Stage Synthesis Modal */}
        {isGenerating && (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
            <div className="max-w-md w-full glass-panel-glow rounded-2xl p-6 sm:p-8 space-y-6 text-center border border-cyan-500/30">
              <div className="w-16 h-16 rounded-2xl bg-cyan-500/20 border border-cyan-500/50 flex items-center justify-center text-cyan-400 mx-auto animate-pulse">
                <Cpu className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-xl font-bold text-white mb-1">
                  Architecting Your Project
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  Synthesizing 12 engineering stages in parallel...
                </p>
              </div>

              {/* Stage Progress Checklist */}
              <div className="space-y-3 text-left">
                {STAGES.map((stage, idx) => {
                  const Icon = stage.icon;
                  const isDone = generationStage > idx;
                  const isCurrent = generationStage === idx;

                  return (
                    <div
                      key={idx}
                      className={`flex items-center gap-3 text-xs p-2.5 rounded-xl transition-all ${
                        isCurrent
                          ? "bg-cyan-500/10 border border-cyan-500/30 text-cyan-300"
                          : isDone
                          ? "text-slate-300 opacity-80"
                          : "text-slate-600"
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : isCurrent ? (
                        <div className="w-4 h-4 border-2 border-cyan-400/40 border-t-cyan-400 rounded-full animate-spin shrink-0" />
                      ) : (
                        <Icon className="w-4 h-4 text-slate-600 shrink-0" />
                      )}
                      <span className="font-medium line-clamp-1">{stage.title}</span>
                    </div>
                  );
                })}
              </div>

              <div className="text-[11px] text-slate-500">
                Please wait a moment while Voice2Blueprint generates the complete architecture.
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function CreatePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050811] text-slate-100 flex items-center justify-center">Loading Idea Workspace...</div>}>
      <CreatePageContent />
    </Suspense>
  );
}
