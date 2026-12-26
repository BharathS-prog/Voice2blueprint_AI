"use client";

import React, { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Activity,
  Box,
  ChevronLeft,
  Cpu,
  Download,
  Droplets,
  Film,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sparkles,
  Thermometer,
  Wifi,
  Wind,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import type { PrototypeComponentSpec, PrototypeSceneSpec, SimulationConfigSpec } from "@/lib/prototype/sceneSpec";
import {
  createInitialSimulationState,
  SimulationState,
  stepSimulation,
  WORKFLOW_STAGES,
} from "@/lib/prototype/simulationEngine";
import type { ComponentAssetStatus } from "@/lib/prototype/tripoService";

const AgricultureFarmScene = dynamic(
  () => import("@/components/prototype/AgricultureFarmScene"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#040915] text-slate-400 gap-2">
        <div className="w-8 h-8 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
        <span className="text-xs font-mono">Loading 3D Prototype Engine...</span>
      </div>
    ),
  }
);

export default function PrototypeStudioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [projectInfo, setProjectInfo] = useState<{ id: string; title: string; domain: string; currentVersion: number } | null>(null);
  const [prototypeId, setPrototypeId] = useState<string | null>(null);
  const [prototypeVersion, setPrototypeVersion] = useState<number>(1);
  const [sceneSpec, setSceneSpec] = useState<PrototypeSceneSpec | null>(null);
  const [componentAssets, setComponentAssets] = useState<Record<string, ComponentAssetStatus>>({});
  const [simulation, setSimulation] = useState<SimulationState | null>(null);
  const [selectedComponent, setSelectedComponent] = useState<PrototypeComponentSpec | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isGeneratingProto, setIsGeneratingProto] = useState(false);
  const [assetStatus, setAssetStatus] = useState<"not_generated" | "generating" | "ready" | "failed">("not_generated");
  const [videoStatus, setVideoStatus] = useState<"not_generated" | "generating" | "ready" | "failed">("not_generated");
  const [videoPath, setVideoPath] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  const [resetCamCount, setResetCamCount] = useState(0);
  const [exportGlbCount, setExportGlbCount] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);

  const loadOrInitializePrototype = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/projects/${id}/prototype`, { cache: "no-store" });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Failed to load prototype");
      setProjectInfo(data.project);

      if (data.prototype) {
        setPrototypeId(data.prototype.id);
        setPrototypeVersion(data.prototype.version);
        setSceneSpec(data.prototype.sceneSpec);
        setComponentAssets(data.prototype.componentAssets || {});
        const hasAssets = Object.keys(data.prototype.componentAssets || {}).length > 0;
        setAssetStatus(hasAssets ? "ready" : "not_generated");
        setVideoStatus(data.prototype.videoStatus || "not_generated");
        setVideoPath(data.prototype.videoPath || null);
        setVideoError(data.prototype.videoError || null);
        setSimulation(createInitialSimulationState(data.prototype.simulationConfig));
        setSelectedComponent(data.prototype.sceneSpec?.components?.[0] || null);
      } else {
        // Initialize PrototypeSceneSpec from saved BlueprintVersion
        const initRes = await fetch(`/api/projects/${id}/prototype`, { method: "POST" });
        const initData = await initRes.json();
        if (!initData.success) throw new Error(initData.error || "Failed to initialize prototype");
        setPrototypeId(initData.prototype.id);
        setPrototypeVersion(initData.prototype.version);
        setSceneSpec(initData.prototype.sceneSpec);
        setComponentAssets(initData.prototype.componentAssets || {});
        setSimulation(createInitialSimulationState(initData.prototype.simulationConfig));
        setSelectedComponent(initData.prototype.sceneSpec?.components?.[0] || null);
      }
    } catch (err: any) {
      setError(err?.message || "Error loading Prototype Studio");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrInitializePrototype();
  }, [loadOrInitializePrototype]);

  // Shared Simulation Tick Loop
  useEffect(() => {
    if (!simulation?.running) return;
    const timer = setInterval(() => {
      setSimulation((prev) => (prev ? stepSimulation(prev) : prev));
    }, 900);
    return () => clearInterval(timer);
  }, [simulation?.running]);

  const handleRegenerateModel = async () => {
    try {
      setIsGeneratingProto(true);
      setError(null);
      const res = await fetch(`/api/projects/${id}/prototype`, { method: "POST" });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Failed to regenerate prototype");
      setPrototypeId(data.prototype.id);
      setPrototypeVersion(data.prototype.version);
      setSceneSpec(data.prototype.sceneSpec);
      setSimulation(createInitialSimulationState(data.prototype.simulationConfig));
      setVideoStatus("not_generated");
      setVideoPath(null);
    } catch (err: any) {
      setError(err?.message || "Regeneration failed");
    } finally {
      setIsGeneratingProto(false);
    }
  };

  const handleGenerateTripoAssets = async () => {
    try {
      setAssetStatus("generating");
      const res = await fetch(`/api/projects/${id}/prototype/assets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: false }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Asset generation failed");
      setComponentAssets(data.componentAssets || {});
      setAssetStatus("ready");
    } catch (err: any) {
      setAssetStatus("failed");
      setError(err?.message || "Tripo asset generation error");
    }
  };

  const handleGenerateVideo = async () => {
    try {
      setVideoStatus("generating");
      setVideoError(null);
      const res = await fetch(`/api/projects/${id}/prototype/video`, { method: "POST" });
      const data = await res.json();
      if (!data.success) {
        setVideoStatus("failed");
        setVideoError(data.error || "Remotion rendering failed");
        return;
      }
      setVideoStatus("ready");
      setVideoPath(data.videoPath);
    } catch (err: any) {
      setVideoStatus("failed");
      setVideoError(err?.message || "Video generation request failed");
    }
  };

  const updateSimParam = (patch: Partial<SimulationConfigSpec>) => {
    setSimulation((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      return next;
    });
  };

  const persistSimConfig = async (cfg: SimulationState) => {
    try {
      await fetch(`/api/projects/${id}/prototype`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          simulationConfig: {
            mode: cfg.mode,
            soilMoisturePct: cfg.soilMoisturePct,
            temperatureC: cfg.temperatureC,
            humidityPct: cfg.humidityPct,
            weather: cfg.weather,
            moistureThresholdPct: cfg.moistureThresholdPct,
            waterTankLevelPct: cfg.waterTankLevelPct,
          },
        }),
      });
    } catch {}
  };

  const handleResetSimulation = () => {
    if (!sceneSpec) return;
    const fresh = createInitialSimulationState(sceneSpec.simulationConfig);
    setSimulation(fresh);
    persistSimConfig(fresh);
  };

  const handleGlbExported = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(projectInfo?.title || "prototype").toLowerCase().replace(/[^a-z0-9]+/g, "_")}_v${prototypeVersion}.glb`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleFullscreen = () => {
    if (!viewportRef.current) return;
    if (!document.fullscreenElement) {
      viewportRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
          <span className="text-xs font-mono text-slate-400">Initializing 3D Prototype Studio...</span>
        </div>
      </div>
    );
  }

  if (!sceneSpec || !simulation) {
    return (
      <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4">
          <p className="text-sm text-rose-400">{error || "Could not load prototype specification."}</p>
          <Link href={`/projects/${id}`} className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-bold">
            Back to Blueprint
          </Link>
        </div>
      </div>
    );
  }

  const tripoReadyCount = Object.values(componentAssets).filter((a) => a.source === "tripo" && a.status === "ready").length;
  const fallbackCount = Object.values(componentAssets).filter((a) => a.source === "procedural_fallback").length;

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col">
      <Navbar />

      {/* Studio Header */}
      <div className="border-b border-slate-800 bg-slate-950/90 px-4 sm:px-6 lg:px-8 py-4 sticky top-16 z-30 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href={`/projects/${id}`}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900"
              title="Back to 7-Section Blueprint"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                  PROTOTYPE STUDIO · {sceneSpec.domain}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Proto v{prototypeVersion} · ID: {prototypeId?.slice(0, 10)}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30">
                  SIMULATED TELEMETRY
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5">{projectInfo?.title || sceneSpec.title}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleGenerateTripoAssets}
              disabled={assetStatus === "generating"}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-300 text-xs font-semibold border border-cyan-500/30 disabled:opacity-50"
            >
              <Sparkles className={`w-3.5 h-3.5 ${assetStatus === "generating" ? "animate-spin" : ""}`} />
              {assetStatus === "generating"
                ? "Generating Tripo GLBs..."
                : `Tripo 3D Assets (${tripoReadyCount} GLB / ${fallbackCount} Fallback)`}
            </button>

            <button
              type="button"
              onClick={handleRegenerateModel}
              disabled={isGeneratingProto}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-medium border border-slate-800"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingProto ? "animate-spin" : ""}`} />
              Regenerate Scene
            </button>

            <button
              type="button"
              onClick={() => setExportGlbCount((c) => c + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-semibold border border-cyan-500/40"
            >
              <Download className="w-3.5 h-3.5" />
              Export GLB
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 flex-1">
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex justify-between items-center">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} className="underline">Dismiss</button>
          </div>
        )}

        {/* Section 1 & 2: 3D Prototype Viewer + Component Explorer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 1. 3D Prototype Viewer */}
          <div
            ref={viewportRef}
            className="lg:col-span-8 rounded-2xl border border-slate-800 bg-[#040915] overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950/90 border-b border-slate-800">
              <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
                <Box className="w-4 h-4" />
                <span>1. 3D PROTOTYPE VIEWER ({sceneSpec.components.length} Components)</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setResetCamCount((c) => c + 1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-[11px] border border-slate-800"
                >
                  <RotateCcw className="w-3 h-3" /> Reset Camera
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
                  title="Fullscreen"
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="h-[460px] w-full relative">
              <AgricultureFarmScene
                sceneSpec={sceneSpec}
                simulation={simulation}
                componentAssets={componentAssets}
                selectedComponentId={selectedComponent?.id || null}
                onSelectComponent={setSelectedComponent}
                resetCameraTrigger={resetCamCount}
                exportGlbTrigger={exportGlbCount}
                onGlbExported={handleGlbExported}
              />

              {/* Workflow Pipeline Overlay */}
              <div className="absolute bottom-3 left-3 right-3 px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-800/90 backdrop-blur-sm flex items-center gap-1.5 overflow-x-auto scrollbar-none pointer-events-none">
                {WORKFLOW_STAGES.map((stage, idx) => {
                  const isActive = simulation.activeWorkflowStage === idx;
                  return (
                    <span
                      key={stage}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded whitespace-nowrap ${
                        isActive
                          ? "bg-cyan-500 text-slate-950 font-bold"
                          : "bg-slate-900 text-slate-400"
                      }`}
                    >
                      {stage}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Component Explorer */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-4 flex flex-col gap-3 max-h-[515px]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                <Cpu className="w-4 h-4" /> 2. Component Explorer
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {assetStatus.toUpperCase()}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {sceneSpec.components.map((comp) => {
                const asset = componentAssets[comp.id];
                const isSel = selectedComponent?.id === comp.id;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => setSelectedComponent(comp)}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs transition-all ${
                      isSel
                        ? "bg-cyan-500/15 border-cyan-400/60 text-white"
                        : "bg-slate-900/60 border-slate-800/80 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold truncate">{comp.name}</span>
                      <span
                        className={`text-[9px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                          asset?.source === "tripo"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {asset?.source === "tripo" ? "TRIPO GLB" : "PROCEDURAL"}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                      ID: {comp.id} · Ref: {comp.blueprintComponentRef}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedComponent && (
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-xs space-y-1">
                <div className="font-bold text-cyan-300">{selectedComponent.name}</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">{selectedComponent.description}</p>
                {componentAssets[selectedComponent.id]?.error && (
                  <p className="text-[10px] text-amber-300 font-mono">
                    {componentAssets[selectedComponent.id].error}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Section 3 & 4: Simulation Controls + Live Monitoring Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 3. Simulation Controls */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-950/70 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sliders className="w-4 h-4" /> 3. Simulation Controls
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateSimParam({ mode: "auto" })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                    simulation.mode === "auto" ? "bg-cyan-500 text-slate-950" : "bg-slate-900 text-slate-400"
                  }`}
                >
                  Auto
                </button>
                <button
                  type="button"
                  onClick={() => updateSimParam({ mode: "manual" })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                    simulation.mode === "manual" ? "bg-cyan-500 text-slate-950" : "bg-slate-900 text-slate-400"
                  }`}
                >
                  Manual
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSimulation((p) => (p ? { ...p, running: true } : p))}
                disabled={simulation.running}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs disabled:opacity-40"
              >
                <Play className="w-3.5 h-3.5" /> Start
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimulation((p) => {
                    if (!p) return p;
                    const next = { ...p, running: false };
                    persistSimConfig(next);
                    return next;
                  });
                }}
                disabled={!simulation.running}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs disabled:opacity-40"
              >
                <Pause className="w-3.5 h-3.5" /> Pause
              </button>
              <button
                type="button"
                onClick={handleResetSimulation}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs border border-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Soil Moisture</span>
                  <span className="font-mono text-cyan-300">{simulation.soilMoisturePct.toFixed(1)}%</span>
                </div>
                <input
                  aria-label="Soil Moisture Percentage"
                  type="range"
                  min={5}
                  max={95}
                  value={simulation.soilMoisturePct}
                  onChange={(e) => updateSimParam({ soilMoisturePct: Number(e.target.value) })}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Moisture Threshold</span>
                  <span className="font-mono text-amber-300">{simulation.moistureThresholdPct}%</span>
                </div>
                <input
                  aria-label="Moisture Threshold Percentage"
                  type="range"
                  min={15}
                  max={70}
                  value={simulation.moistureThresholdPct}
                  onChange={(e) => updateSimParam({ moistureThresholdPct: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-400">Temperature</span>
                    <span className="font-mono text-slate-200">{simulation.temperatureC}°C</span>
                  </div>
                  <input
                    aria-label="Temperature Celsius"
                    type="range"
                    min={5}
                    max={48}
                    value={simulation.temperatureC}
                    onChange={(e) => updateSimParam({ temperatureC: Number(e.target.value) })}
                    className="w-full accent-cyan-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-400">Humidity</span>
                    <span className="font-mono text-slate-200">{simulation.humidityPct}%</span>
                  </div>
                  <input
                    aria-label="Humidity Percentage"
                    type="range"
                    min={10}
                    max={95}
                    value={simulation.humidityPct}
                    onChange={(e) => updateSimParam({ humidityPct: Number(e.target.value) })}
                    className="w-full accent-cyan-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-400">Tank Level</span>
                    <span className="font-mono text-sky-300">{simulation.waterTankLevelPct.toFixed(0)}%</span>
                  </div>
                  <input
                    aria-label="Water Tank Level"
                    type="range"
                    min={0}
                    max={100}
                    value={simulation.waterTankLevelPct}
                    onChange={(e) => updateSimParam({ waterTankLevelPct: Number(e.target.value) })}
                    className="w-full accent-sky-400"
                  />
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">Weather</span>
                  <select
                    aria-label="Weather Condition"
                    value={simulation.weather}
                    onChange={(e) => updateSimParam({ weather: e.target.value as any })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="sunny">Sunny</option>
                    <option value="cloudy">Cloudy</option>
                    <option value="rainy">Rainy (Override)</option>
                  </select>
                </div>
              </div>

              {simulation.mode === "manual" && (
                <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSimulation((p) => {
                        if (!p) return p;
                        const valveOpen = !p.valveOpen;
                        return { ...p, valveOpen, waterFlowActive: valveOpen && p.pumpActive };
                      })
                    }
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      simulation.valveOpen
                        ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                        : "bg-slate-900 border-slate-800 text-slate-300"
                    }`}
                  >
                    Valve: {simulation.valveOpen ? "OPEN" : "CLOSED"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSimulation((p) => {
                        if (!p) return p;
                        const pumpActive = !p.pumpActive;
                        return {
                          ...p,
                          pumpActive,
                          waterFlowActive: pumpActive && p.valveOpen,
                          flowRateLpm: pumpActive && p.valveOpen ? 28.5 : 0,
                        };
                      })
                    }
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      simulation.pumpActive
                        ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                        : "bg-slate-900 border-slate-800 text-slate-300"
                    }`}
                  >
                    Pump: {simulation.pumpActive ? "ON" : "OFF"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 4. Live Monitoring Dashboard */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-950/70 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-4 h-4" /> 4. Live Monitoring Dashboard
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                Tick #{simulation.tick} · Simulated Telemetry
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-slate-400 flex items-center gap-1"><Droplets className="w-3 h-3 text-cyan-400" /> Soil Moisture</span>
                <div className="text-xl font-extrabold font-mono text-white mt-1">{simulation.soilMoisturePct.toFixed(1)}%</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-slate-400 flex items-center gap-1"><Thermometer className="w-3 h-3 text-amber-400" /> Temp / Hum</span>
                <div className="text-xl font-extrabold font-mono text-white mt-1">{simulation.temperatureC}°C / {simulation.humidityPct.toFixed(0)}%</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-slate-400 flex items-center gap-1"><Wind className="w-3 h-3 text-sky-400" /> Tank / Flow</span>
                <div className="text-xl font-extrabold font-mono text-white mt-1">{simulation.waterTankLevelPct.toFixed(0)}% · {simulation.flowRateLpm} L/m</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-slate-400 flex items-center gap-1"><Wifi className="w-3 h-3 text-emerald-400" /> Pump / Valve</span>
                <div className="text-sm font-bold font-mono mt-1.5 text-cyan-300">
                  {simulation.pumpActive ? "PUMP ON" : "PUMP OFF"} · {simulation.valveOpen ? "OPEN" : "CLOSED"}
                </div>
              </div>
            </div>

            {/* Telemetry History SVG Chart */}
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <div className="text-[11px] font-mono text-slate-400 mb-2">Soil Moisture % vs Tank Level % History</div>
              <svg viewBox="0 0 400 90" className="w-full h-24 overflow-visible">
                <line x1="0" y1={90 - (simulation.moistureThresholdPct * 0.85)} x2="400" y2={90 - (simulation.moistureThresholdPct * 0.85)} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth="1" />
                {simulation.history.length > 1 && (
                  <>
                    <polyline
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="2"
                      points={simulation.history
                        .map((pt, i) => `${(i / Math.max(1, simulation.history.length - 1)) * 400},${90 - pt.soilMoisturePct * 0.85}`)
                        .join(" ")}
                    />
                    <polyline
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                      strokeOpacity="0.6"
                      points={simulation.history
                        .map((pt, i) => `${(i / Math.max(1, simulation.history.length - 1)) * 400},${90 - pt.waterTankLevelPct * 0.85}`)
                        .join(" ")}
                    />
                  </>
                )}
              </svg>
            </div>

            {/* Recent System Events */}
            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {simulation.events.slice(0, 6).map((evt) => (
                <div key={evt.id} className="px-2.5 py-1.5 rounded-lg bg-slate-900/70 border border-slate-800/80 text-[11px] flex items-center justify-between gap-2">
                  <span className="text-slate-300">
                    <strong className="text-cyan-400 font-mono">[{evt.stage}]</strong> {evt.message}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">{evt.timeLabel}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Section 5 & 6: Demo Video Studio (Remotion) + Export & Download */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 5. Demo Video Studio */}
          <div className="lg:col-span-8 rounded-2xl border border-slate-800 bg-slate-950/70 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Film className="w-4 h-4" /> 5. Demo Video Studio (Remotion 1080p MP4)
                </span>
                <p className="text-xs text-slate-400 mt-0.5">
                  Status: <strong className="text-white uppercase">{videoStatus.replace("_", " ")}</strong> · 7-scene technical walkthrough ({sceneSpec.videoConfig.durationSec}s)
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateVideo}
                disabled={videoStatus === "generating"}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs disabled:opacity-50"
              >
                <Film className={`w-3.5 h-3.5 ${videoStatus === "generating" ? "animate-spin" : ""}`} />
                {videoStatus === "generating" ? "Rendering MP4..." : videoStatus === "ready" ? "Regenerate Video" : "Generate Demo MP4"}
              </button>
            </div>

            {videoError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {videoError}
              </div>
            )}

            {videoStatus === "ready" && videoPath ? (
              <video
                controls
                src={videoPath}
                className="w-full rounded-xl border border-slate-800 bg-black aspect-video"
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {sceneSpec.videoConfig.scenes.map((sc) => (
                  <div key={sc.id} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs">
                    <div className="font-semibold text-cyan-300">{sc.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{sc.caption}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 6. Export and Download */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-3">
                <Download className="w-4 h-4" /> 6. Export &amp; Download
              </span>
              <p className="text-xs text-slate-400 leading-relaxed">
                Download the assembled 3D farm prototype as a standard binary <code className="text-cyan-300">.glb</code> model or download the Remotion-rendered <code className="text-cyan-300">.mp4</code> demonstration video.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setExportGlbCount((c) => c + 1)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-300 font-semibold text-xs border border-cyan-500/40"
              >
                <Download className="w-4 h-4" /> Download Prototype 3D (.glb)
              </button>

              {videoStatus === "ready" && videoPath ? (
                <a
                  href={videoPath}
                  download={`agriflow_demo_v${prototypeVersion}.mp4`}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                >
                  <Download className="w-4 h-4" /> Download Demo Video (.mp4)
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900/50 text-slate-500 font-semibold text-xs border border-slate-800 cursor-not-allowed"
                >
                  <Download className="w-4 h-4" /> Generate Video to Enable MP4
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
