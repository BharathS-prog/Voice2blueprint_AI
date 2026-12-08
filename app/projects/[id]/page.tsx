"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Cpu,
  Layers,
  Database,
  GitBranch,
  Workflow,
  Radio,
  Activity,
  Calendar,
  Code2,
  FileDown,
  Sparkles,
  Bot,
  AlertTriangle,
  Send,
  Copy,
  Check,
  Edit3,
  Save,
  Printer,
  ChevronLeft,
  ArrowRight,
  ShieldAlert,
  Server,
  Cloud,
  ExternalLink,
  PackageCheck,
  AlertCircle,
  FileCode,
  Building2,
  Home,
  Compass,
  HardHat,
  Smartphone,
  Factory,
  ShoppingBag,
  Video,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import MermaidViewer from "@/components/diagrams/MermaidViewer";
import Building3DViewer from "@/components/visual/Building3DViewer";
import FloorPlanViewer from "@/components/visual/FloorPlanViewer";
import ElevationViews from "@/components/visual/ElevationViews";
import IoT3DViewer from "@/components/visual/IoT3DViewer";
import SoftwarePrototypeViewer from "@/components/visual/SoftwarePrototypeViewer";
import Industrial3DViewer from "@/components/visual/Industrial3DViewer";
import StorefrontViewer from "@/components/visual/StorefrontViewer";
import ArchitectModificationBar from "@/components/visual/ArchitectModificationBar";
import ArchitecturalHouseWorkspace, { ARCHITECTURE_TABS } from "@/components/visual/ArchitecturalHouseWorkspace";
import {
  CompleteBlueprint,
  CivilBuildingModelSpec,
  IoTPrototypeModelSpec,
  SoftwarePrototypeModelSpec,
  IndustrialLayoutModelSpec,
  BusinessConceptModelSpec,
} from "@/lib/types/blueprint";
import { generateMarkdownDocumentation, generateProjectZip } from "@/lib/export/exporter";

export default function ProjectWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);

  const [project, setProject] = useState<any>(null);
  const [blueprint, setBlueprint] = useState<CompleteBlueprint | null>(null);
  const [activeTab, setActiveTab] = useState<string>("part_1_overview");

  const [loading, setLoading] = useState(true);
  const [copiedSql, setCopiedSql] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);

  // Chat Assistant State
  const [chatMessages, setChatMessages] = useState<{ role: string; content: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // Section Editing Modal
  const [isEditingSummary, setIsEditingSummary] = useState(false);
  const [editSummaryText, setEditSummaryText] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/projects/${id}`);
      const data = await res.json();
      if (data.success) {
        setProject(data.project);
        setBlueprint(data.project.parsedBlueprint);
        if (data.project.parsedBlueprint?.summary) {
          setEditSummaryText(data.project.parsedBlueprint.summary.executiveSummary);
        }
        if (data.project.chats) {
          setChatMessages(data.project.chats);
        }

        const isCivil =
          data.project.parsedBlueprint?.visualPlan?.projectCategory === "civil_construction" ||
          data.project.parsedBlueprint?.modelSpecification?.type === "civil" ||
          data.project.domain?.toLowerCase().includes("construction") ||
          data.project.domain?.toLowerCase().includes("architect") ||
          data.project.domain?.toLowerCase().includes("civil");

        if (isCivil) {
          setActiveTab("part_1_overview");
        } else {
          const cat = data.project.parsedBlueprint?.visualPlan?.projectCategory;
          if (cat === "iot_hardware" || cat === "software_mobile" || cat === "industrial_mechanical" || cat === "business_service") {
            setActiveTab("visual_3d");
          } else {
            setActiveTab("overview");
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleModelUpdated = (updatedModel: any, explanation: string, newVersion: number) => {
    setBlueprint((prev) => (prev ? { ...prev, modelSpecification: updatedModel, version: newVersion } : null));
    setProject((prev: any) => (prev ? { ...prev, currentVersion: newVersion } : null));
  };

  useEffect(() => {
    fetchProjectDetails();
  }, [id]);

  // Export handlers
  const handleExportMarkdown = () => {
    if (!blueprint) return;
    const md = generateMarkdownDocumentation(blueprint);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${blueprint.summary.title.toLowerCase().replace(/[^a-z0-9]/g, "_")}_blueprint.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    if (!blueprint) return;
    const jsonStr = JSON.stringify(blueprint, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${blueprint.summary.title.toLowerCase().replace(/[^a-z0-9]/g, "_")}_blueprint.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportZip = async () => {
    if (!blueprint) return;
    try {
      setIsExportingZip(true);
      const zipBlob = await generateProjectZip(blueprint);
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${blueprint.summary.title.toLowerCase().replace(/[^a-z0-9]/g, "_")}_scaffold.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Zip export error", err);
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleCopySql = () => {
    if (!blueprint) return;
    navigator.clipboard.writeText(blueprint.databaseDesign.sqlSchema);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  // Chat submit
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMsg = chatInput.trim();
    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setChatLoading(true);

    try {
      const res = await fetch(`/api/projects/${id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg }),
      });
      const data = await res.json();
      if (data.success && data.message) {
        setChatMessages((prev) => [...prev, { role: "assistant", content: data.message.content }]);
        if (data.updatedModel) {
          setBlueprint((prev) => (prev ? { ...prev, modelSpecification: data.updatedModel } : null));
        }
      }
    } catch (err) {
      console.error("Chat error", err);
    } finally {
      setChatLoading(false);
    }
  };

  // Save summary edit
  const handleSaveSummary = async () => {
    if (!blueprint) return;
    try {
      setIsSavingEdit(true);
      const updatedSummary = {
        ...blueprint.summary,
        executiveSummary: editSummaryText,
      };

      const res = await fetch(`/api/projects/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ summary: updatedSummary }),
      });

      if (res.ok) {
        setBlueprint((prev) => prev ? { ...prev, summary: updatedSummary } : null);
        setIsEditingSummary(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingEdit(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center">
          <div className="w-10 h-10 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin mb-4" />
          <p className="text-xs text-slate-400 font-mono">Loading project blueprint...</p>
        </div>
      </div>
    );
  }

  if (!project || !blueprint) {
    return (
      <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <h2 className="text-xl font-bold text-white mb-2">Blueprint Not Found</h2>
          <p className="text-xs text-slate-400 mb-4">The requested project blueprint does not exist or has been deleted.</p>
          <Link href="/dashboard" className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-semibold">
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col print:bg-white print:text-black">
      <div className="print:hidden">
        <Navbar />
      </div>

      {/* Workspace Subheader & Export Toolbar */}
      <div className="border-b border-slate-800 bg-slate-950/90 px-4 sm:px-6 lg:px-8 py-4 sticky top-16 z-30 backdrop-blur-md print:hidden">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition-colors"
              title="Back to Dashboard"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 font-medium">
                  {project.domain}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  Version {blueprint.version}
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight line-clamp-1">
                {blueprint.summary.title}
              </h1>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-medium border border-slate-800 transition-all"
              title="Download Markdown Documentation"
            >
              <FileDown className="w-3.5 h-3.5 text-cyan-400" />
              Markdown
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-medium border border-slate-800 transition-all"
              title="Download JSON Blueprint"
            >
              <FileCode className="w-3.5 h-3.5 text-violet-400" />
              JSON
            </button>

            <button
              type="button"
              disabled={isExportingZip}
              onClick={handleExportZip}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-semibold border border-cyan-500/40 transition-all shadow-sm"
              title="Download Starter Code Scaffold ZIP"
            >
              <PackageCheck className="w-3.5 h-3.5" />
              {isExportingZip ? "Packaging ZIP..." : "Starter Code (ZIP)"}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white text-xs border border-slate-800 transition-all"
              title="Print to PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              PDF Print
            </button>
          </div>
        </div>
      </div>

      {/* Main Workspace Layout */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-8 border-b border-slate-800 scrollbar-none print:hidden">
          {(() => {
            const isCivil =
              blueprint.visualPlan?.projectCategory === "civil_construction" ||
              blueprint.modelSpecification?.type === "civil" ||
              project.domain?.toLowerCase().includes("construction") ||
              project.domain?.toLowerCase().includes("architect") ||
              project.domain?.toLowerCase().includes("civil");

            if (isCivil) {
              return ARCHITECTURE_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                      isActive
                        ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20"
                        : "text-slate-400 hover:text-white hover:bg-slate-900"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              });
            }

            const category = blueprint.visualPlan?.projectCategory || "software_mobile";
            const dynamicTabs = [
              // IoT Hardware Tabs
              ...(category === "iot_hardware"
                ? [{ id: "visual_3d", label: "3D Hardware & Sensors", icon: Radio }]
                : []),
              // Software & Mobile Prototype Tabs
              ...(category === "software_mobile"
                ? [{ id: "visual_3d", label: "Interactive Prototype", icon: Smartphone }]
                : []),
              // Industrial Facility Tabs
              ...(category === "industrial_mechanical"
                ? [{ id: "visual_3d", label: "3D Plant Layout", icon: Factory }]
                : []),
              // Business Concept Tabs
              ...(category === "business_service"
                ? [{ id: "visual_3d", label: "Storefront & Journey", icon: ShoppingBag }]
                : []),
              // Custom / Other
              ...(category === "custom_other"
                ? [{ id: "visual_3d", label: "3D System Concept", icon: Cpu }]
                : []),
              // Standard Architecture & Blueprint Tabs
              { id: "overview", label: "Executive Summary", icon: Sparkles },
              { id: "requirements", label: "Requirements", icon: Layers },
              { id: "architecture", label: "Architecture", icon: Cpu },
              { id: "database", label: "Database & SQL", icon: Database },
              { id: "apis", label: "API Specs", icon: GitBranch },
              { id: "workflows", label: "Workflows", icon: Workflow },
              ...(blueprint.aiMlPipeline ? [{ id: "aiml", label: "AI / ML Pipeline", icon: Radio }] : []),
              { id: "feasibility", label: "Feasibility & Cost", icon: Activity },
              { id: "roadmap", label: "Roadmap", icon: Calendar },
              { id: "code", label: "Starter Code", icon: Code2 },
              { id: "alternatives", label: "Trade-offs & Gaps", icon: AlertTriangle },
              { id: "chat", label: "AI Architect Chat", icon: Bot },
            ];

            return dynamicTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20"
                      : "text-slate-400 hover:text-white hover:bg-slate-900"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            });
          })()}
        </div>

        {/* IF ARCHITECTURAL / CIVIL PROJECT: RENDER THE 11 ARCHITECTURE SECTIONS */}
        {(blueprint.visualPlan?.projectCategory === "civil_construction" ||
          blueprint.modelSpecification?.type === "civil" ||
          project.domain?.toLowerCase().includes("construction") ||
          project.domain?.toLowerCase().includes("architect") ||
          project.domain?.toLowerCase().includes("civil")) &&
        blueprint.modelSpecification?.type === "civil" ? (
          <ArchitecturalHouseWorkspace
            project={project}
            blueprint={blueprint}
            model={blueprint.modelSpecification as CivilBuildingModelSpec}
            activeTab={activeTab}
            onTabChange={(tab) => setActiveTab(tab)}
            onModelUpdated={handleModelUpdated}
            onExportMarkdown={handleExportMarkdown}
            onExportJson={handleExportJson}
            onExportZip={handleExportZip}
          />
        ) : (
          <>
            {/* DYNAMIC VISUAL TAB: 3D MODEL & PROTOTYPE */}
            {activeTab === "visual_3d" && blueprint.modelSpecification && (
              <div className="space-y-8">
                {blueprint.modelSpecification.type === "iot" && (
                  <>
                    <IoT3DViewer model={blueprint.modelSpecification as IoTPrototypeModelSpec} />
                    <ArchitectModificationBar
                      projectId={project.id}
                      onModelUpdated={handleModelUpdated}
                      category={blueprint.visualPlan?.projectCategory || "iot_hardware"}
                    />
                  </>
                )}

                {blueprint.modelSpecification.type === "software" && (
                  <>
                    <SoftwarePrototypeViewer model={blueprint.modelSpecification as SoftwarePrototypeModelSpec} />
                    <ArchitectModificationBar
                      projectId={project.id}
                      onModelUpdated={handleModelUpdated}
                      category={blueprint.visualPlan?.projectCategory || "software_mobile"}
                    />
                  </>
                )}

                {blueprint.modelSpecification.type === "industrial" && (
                  <>
                    <Industrial3DViewer model={blueprint.modelSpecification as IndustrialLayoutModelSpec} />
                    <ArchitectModificationBar
                      projectId={project.id}
                      onModelUpdated={handleModelUpdated}
                      category={blueprint.visualPlan?.projectCategory || "industrial_mechanical"}
                    />
                  </>
                )}

                {blueprint.modelSpecification.type === "business" && (
                  <>
                    <StorefrontViewer model={blueprint.modelSpecification as BusinessConceptModelSpec} />
                    <ArchitectModificationBar
                      projectId={project.id}
                      onModelUpdated={handleModelUpdated}
                      category={blueprint.visualPlan?.projectCategory || "business_service"}
                    />
                  </>
                )}
              </div>
            )}

        {/* TAB 1: EXECUTIVE SUMMARY */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            <div className="p-6 sm:p-8 rounded-2xl glass-panel-glow border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest block mb-1">
                    PROJECT ARCHITECTURE SUMMARY
                  </span>
                  <h2 className="text-2xl font-bold text-white">{blueprint.summary.title}</h2>
                  <p className="text-sm text-cyan-300/90 font-medium italic mt-1">
                    "{blueprint.summary.tagline}"
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingSummary(!isEditingSummary)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white text-xs border border-slate-800 transition-all"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit Summary
                </button>
              </div>

              {isEditingSummary ? (
                <div className="space-y-3 pt-2">
                  <textarea
                    rows={5}
                    value={editSummaryText}
                    onChange={(e) => setEditSummaryText(e.target.value)}
                    className="w-full bg-slate-950 border border-cyan-500/50 rounded-xl p-4 text-sm text-slate-100 focus:outline-none"
                  />
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setIsEditingSummary(false)}
                      className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSavingEdit}
                      onClick={handleSaveSummary}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {isSavingEdit ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-300 leading-relaxed pt-2">
                  {blueprint.summary.executiveSummary}
                </p>
              )}
            </div>

            {/* Problem & Solution Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-red-400 font-semibold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-400" />
                  Problem Statement
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {blueprint.summary.problemStatement}
                </p>
              </div>

              <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
                  Proposed Architectural Solution
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {blueprint.summary.proposedSolution}
                </p>
              </div>
            </div>

            {/* Target Users & Objectives */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-violet-400 font-semibold">
                  Intended Users & Stakeholders
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                  {blueprint.summary.targetUsers.map((user, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
                      {user}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                  Core Architectural Objectives
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                  {blueprint.summary.coreObjectives.map((obj, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Scope In/Out */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold mb-4">
                Implementation Scope Boundaries
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm">
                <div>
                  <span className="text-xs font-semibold text-emerald-400 block mb-2">
                    In Scope for Release 1.0:
                  </span>
                  <ul className="space-y-2 text-slate-300">
                    {blueprint.summary.scope.inScope.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <span className="text-xs font-semibold text-amber-400 block mb-2">
                    Out of Scope (Deferred to v2.0):
                  </span>
                  <ul className="space-y-2 text-slate-400">
                    {blueprint.summary.scope.outOfScope.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-amber-400 font-bold">―</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REQUIREMENTS */}
        {activeTab === "requirements" && (
          <div className="space-y-8">
            {/* Functional Requirements */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Functional Requirements</h3>
                  <p className="text-xs text-slate-400">Core operational capabilities demanded by the user specification.</p>
                </div>
                <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                  {blueprint.requirements.functional.length} Items
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3 font-mono">ID</th>
                      <th className="py-2.5 px-3">Title</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Priority</th>
                      <th className="py-2.5 px-3">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {blueprint.requirements.functional.map((fr) => (
                      <tr key={fr.id} className="hover:bg-slate-900/40">
                        <td className="py-3 px-3 font-mono text-cyan-400 font-semibold">{fr.id}</td>
                        <td className="py-3 px-3 font-medium text-white">{fr.title}</td>
                        <td className="py-3 px-3 text-slate-400">{fr.category}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              fr.priority === "High"
                                ? "bg-red-500/20 text-red-300 border border-red-500/40"
                                : "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                            }`}
                          >
                            {fr.priority}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-400 max-w-md">{fr.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Non-Functional Requirements */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Non-Functional Requirements</h3>
                  <p className="text-xs text-slate-400">Architectural quality attributes, performance SLAs, and security standards.</p>
                </div>
                <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/30">
                  {blueprint.requirements.nonFunctional.length} SLAs
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {blueprint.requirements.nonFunctional.map((nfr) => (
                  <div key={nfr.id} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs text-violet-400 font-semibold">{nfr.id}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {nfr.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mb-3">{nfr.description}</p>
                    <div className="text-[11px] font-mono text-cyan-300 bg-cyan-950/40 border border-cyan-800/40 px-2.5 py-1 rounded">
                      Metric: {nfr.metric}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* User Roles */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-white">User Roles & Permissions (RBAC)</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {blueprint.requirements.userRoles.map((role, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                    <h4 className="text-sm font-semibold text-white mb-1">{role.role}</h4>
                    <p className="text-xs text-slate-400 mb-3">{role.description}</p>
                    <div className="flex flex-wrap gap-1">
                      {role.permissions.map((p, pIdx) => (
                        <span key={pIdx} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ARCHITECTURE */}
        {activeTab === "architecture" && (
          <div className="space-y-8">
            {/* Mermaid Architecture Visualizer */}
            <MermaidViewer
              chart={blueprint.architecture.diagramMermaid}
              title="System Architecture Diagram"
            />

            {/* Architecture Overview */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
              <h3 className="text-sm font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                Architecture Blueprint & Style: {blueprint.techStack.architectureStyle}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {blueprint.architecture.overview}
              </p>
            </div>

            {/* Architecture Components Deep Dive */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-white">System Component Catalog</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {blueprint.architecture.components.map((comp) => (
                  <div key={comp.id} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-sm text-white">{comp.name}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                        {comp.type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mb-3">{comp.description}</p>
                    <div className="text-[11px] text-slate-500">
                      Technologies: <span className="text-slate-300">{comp.technologies.join(", ")}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Protocols & Security */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-violet-400 font-semibold">
                  Communication Protocols
                </h3>
                <ul className="space-y-2 text-xs text-slate-300">
                  {blueprint.architecture.communicationProtocols.map((proto, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
                      {proto}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                  Defense-in-Depth Security Controls
                </h3>
                <ul className="space-y-2 text-xs text-slate-300">
                  {blueprint.architecture.securityMeasures.map((sec, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{sec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: DATABASE & SQL */}
        {activeTab === "database" && (
          <div className="space-y-8">
            {/* ER Diagram */}
            <MermaidViewer
              chart={blueprint.databaseDesign.diagramMermaid}
              title="Entity-Relationship Diagram (ERD)"
            />

            {/* SQL DDL Code Viewer */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Recommended SQL DDL Schema</h3>
                  <p className="text-xs text-slate-400">
                    Engine: <span className="text-cyan-300 font-medium">{blueprint.databaseDesign.databaseType}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs border border-slate-800 transition-all"
                >
                  {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedSql ? "Copied DDL" : "Copy SQL"}
                </button>
              </div>

              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-900 text-xs text-cyan-300 font-mono overflow-x-auto leading-relaxed max-h-96">
                {blueprint.databaseDesign.sqlSchema}
              </pre>
            </div>

            {/* Index Recommendations */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-wider text-amber-400 font-semibold">
                Index Recommendations for Query Acceleration
              </h3>
              <ul className="space-y-2 text-xs font-mono text-slate-300">
                {blueprint.databaseDesign.indexRecommendations.map((idx, i) => (
                  <li key={i} className="p-2 rounded-lg bg-slate-950 border border-slate-900">
                    {idx}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* TAB 5: REST APIS */}
        {activeTab === "apis" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between p-4 rounded-xl glass-panel">
              <div className="text-xs text-slate-400 font-mono">
                Base URL: <span className="text-cyan-400">{blueprint.apiSpecs.baseUrl}</span>
              </div>
              <div className="text-xs text-slate-400 font-mono">
                Auth: <span className="text-violet-400">{blueprint.apiSpecs.authType}</span>
              </div>
            </div>

            <div className="space-y-4">
              {blueprint.apiSpecs.endpoints.map((ep, idx) => (
                <div key={idx} className="p-5 rounded-2xl glass-panel border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono text-xs px-2.5 py-1 rounded-md font-bold ${
                          ep.method === "GET"
                            ? "bg-blue-500/20 text-blue-400 border border-blue-500/40"
                            : ep.method === "POST"
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                            : ep.method === "DELETE"
                            ? "bg-red-500/20 text-red-400 border border-red-500/40"
                            : "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                        }`}
                      >
                        {ep.method}
                      </span>
                      <span className="font-mono text-xs sm:text-sm font-semibold text-white">
                        {ep.path}
                      </span>
                    </div>
                    {ep.authRequired && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                        Auth Required
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-300">{ep.summary}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {ep.requestBodySchema && (
                      <div>
                        <span className="text-[10px] font-mono text-slate-400 block mb-1">Request Payload</span>
                        <pre className="p-3 rounded-lg bg-slate-950 border border-slate-900 text-[11px] font-mono text-slate-300 overflow-x-auto">
                          {ep.requestBodySchema}
                        </pre>
                      </div>
                    )}
                    <div>
                      <span className="text-[10px] font-mono text-slate-400 block mb-1">Response Payload</span>
                      <pre className="p-3 rounded-lg bg-slate-950 border border-slate-900 text-[11px] font-mono text-cyan-300 overflow-x-auto">
                        {ep.responseBodySchema}
                      </pre>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: WORKFLOWS */}
        {activeTab === "workflows" && (
          <div className="space-y-8">
            <MermaidViewer
              chart={blueprint.workflows.diagramMermaid}
              title="Execution Lifecycle Flowchart"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {blueprint.workflows.workflows.map((wf) => (
                <div key={wf.id} className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span className="font-mono text-xs text-cyan-400">{wf.id}</span>
                    {wf.title}
                  </h3>
                  <p className="text-xs text-slate-400">{wf.description}</p>
                  <ol className="space-y-2 text-xs text-slate-300 list-decimal list-inside pt-2">
                    {wf.steps.map((s, idx) => (
                      <li key={idx} className="leading-relaxed">{s}</li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>

            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-wider text-amber-400 font-semibold">
                Error Recovery Protocols
              </h3>
              <ul className="space-y-2 text-xs text-slate-300">
                {blueprint.workflows.errorRecoveryPaths.map((erp, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-amber-400 font-bold shrink-0">!</span>
                    <span>{erp}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* TAB 7: AI/ML PIPELINE (IF RELEVANT) */}
        {activeTab === "aiml" && blueprint.aiMlPipeline && (
          <div className="space-y-8">
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
              <span className="text-xs font-mono text-pink-400 uppercase tracking-widest block">
                MACHINE LEARNING PROBLEM FORMULATION
              </span>
              <p className="text-sm text-slate-300 leading-relaxed">
                {blueprint.aiMlPipeline.problemFormulation}
              </p>
            </div>

            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-white">Recommended Model Architectures</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {blueprint.aiMlPipeline.recommendedModels.map((m, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                    <h4 className="text-sm font-semibold text-white mb-1">{m.modelName}</h4>
                    <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-800/40 inline-block mb-3">
                      {m.type}
                    </span>
                    <div className="space-y-2 text-xs">
                      <div className="text-emerald-400"><strong>Pros:</strong> {m.pros}</div>
                      <div className="text-rose-400"><strong>Cons:</strong> {m.cons}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-violet-400 font-semibold">
                  Evaluation Metrics
                </h3>
                <ul className="space-y-2 text-xs text-slate-300">
                  {blueprint.aiMlPipeline.evaluationMetrics.map((em, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-violet-400" />
                      {em}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                  Inference Serving & Drift Monitoring
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed mb-2">
                  {blueprint.aiMlPipeline.deploymentAndServing}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {blueprint.aiMlPipeline.monitoringAndDrift}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: FEASIBILITY & COST */}
        {activeTab === "feasibility" && (
          <div className="space-y-8">
            {/* Score Gauges */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl glass-panel border border-slate-800 text-center">
                <span className="text-xs text-slate-400 block mb-1">Overall Feasibility</span>
                <span className="text-3xl font-extrabold text-cyan-400 font-mono">
                  {blueprint.feasibility.overallScore} / 100
                </span>
              </div>
              <div className="p-5 rounded-2xl glass-panel border border-slate-800 text-center">
                <span className="text-xs text-slate-400 block mb-1">Technical Score</span>
                <span className="text-2xl font-bold text-emerald-400 font-mono">
                  {blueprint.feasibility.technicalFeasibility.score}%
                </span>
              </div>
              <div className="p-5 rounded-2xl glass-panel border border-slate-800 text-center">
                <span className="text-xs text-slate-400 block mb-1">Financial Score</span>
                <span className="text-2xl font-bold text-blue-400 font-mono">
                  {blueprint.feasibility.financialFeasibility.score}%
                </span>
              </div>
              <div className="p-5 rounded-2xl glass-panel border border-slate-800 text-center">
                <span className="text-xs text-slate-400 block mb-1">Operational Score</span>
                <span className="text-2xl font-bold text-violet-400 font-mono">
                  {blueprint.feasibility.operationalFeasibility.score}%
                </span>
              </div>
            </div>

            {/* Major Risks & Mitigations */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-white">Identified Technical Risks & Mitigations</h3>
              <div className="space-y-3">
                {blueprint.feasibility.majorRisks.map((risk, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{risk.risk}</span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                          risk.severity === "High"
                            ? "bg-red-500/20 text-red-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {risk.severity} Severity
                      </span>
                    </div>
                    <div className="text-slate-400">
                      <strong>Mitigation Strategy:</strong> {risk.mitigation}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cloud Cost Estimation */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Monthly Cloud Infrastructure Estimation</h3>
                  <p className="text-xs text-slate-400">Estimated resource footprint across managed cloud services.</p>
                </div>
                <div className="text-xs font-mono font-bold text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/30">
                  {blueprint.costEstimation.totalEstimatedMonthlyCloud}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Service</th>
                      <th className="py-2.5 px-3">Target Tier</th>
                      <th className="py-2.5 px-3 text-right">Estimated Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {blueprint.costEstimation.infrastructureCostMonthly.map((cost, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-3 font-medium text-white">{cost.service}</td>
                        <td className="py-2.5 px-3 text-slate-400">{cost.tier}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-cyan-400">{cost.estimatedCostUsd}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 9: ROADMAP */}
        {activeTab === "roadmap" && (
          <div className="space-y-6">
            <div className="p-4 rounded-xl glass-panel flex items-center justify-between">
              <span className="text-xs text-slate-400 font-mono">
                Total Execution Horizon: <strong className="text-cyan-400">{blueprint.roadmap.totalWeeks} Weeks</strong>
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {blueprint.roadmap.phases.length} Continuous Delivery Phases
              </span>
            </div>

            <div className="space-y-6">
              {blueprint.roadmap.phases.map((phase) => (
                <div key={phase.phase} className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-mono font-bold text-xs">
                        P{phase.phase}
                      </div>
                      <h4 className="font-bold text-white text-base">{phase.name}</h4>
                    </div>
                    <span className="text-xs font-mono text-cyan-400 bg-cyan-950/40 px-3 py-1 rounded-full border border-cyan-800/40 self-start sm:self-center">
                      Duration: {phase.durationWeeks} Weeks
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                    <div>
                      <span className="text-slate-400 font-semibold block mb-2 uppercase tracking-wider text-[11px]">
                        Implementation Tasks
                      </span>
                      <ul className="space-y-2">
                        {phase.tasks.map((task, tIdx) => (
                          <li key={tIdx} className="flex items-start gap-2 text-slate-300">
                            <span className="text-cyan-400 font-bold">✓</span>
                            <span>{task}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <span className="text-slate-400 font-semibold block mb-2 uppercase tracking-wider text-[11px]">
                        Phase Deliverables & Milestones
                      </span>
                      <div className="space-y-2">
                        {phase.deliverables.map((del, dIdx) => (
                          <div key={dIdx} className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800 text-slate-200">
                            📦 {del}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 10: STARTER CODE */}
        {activeTab === "code" && (
          <div className="space-y-8">
            <div className="flex items-center justify-between p-4 rounded-xl glass-panel">
              <span className="text-xs text-slate-300">
                Generated runnable starter scaffolding tailored to the recommended stack.
              </span>
              <button
                type="button"
                onClick={handleExportZip}
                disabled={isExportingZip}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 transition-all shadow-md shadow-cyan-500/20"
              >
                <PackageCheck className="w-4 h-4" />
                {isExportingZip ? "Packaging..." : "Download Complete Project ZIP"}
              </button>
            </div>

            {/* File Tree */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                Project Directory Structure
              </h3>
              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-900 font-mono text-xs text-cyan-300 overflow-x-auto leading-relaxed">
                {blueprint.codeScaffold.fileTree}
              </pre>
            </div>

            {/* Key Starter Files */}
            <div className="space-y-6">
              <h3 className="text-base font-bold text-white">Starter Code Implementations</h3>
              {blueprint.codeScaffold.starterFiles.map((sf, idx) => (
                <div key={idx} className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-cyan-400 font-semibold">{sf.path}</span>
                    <span className="text-[11px] text-slate-500">{sf.purpose}</span>
                  </div>
                  <pre className="p-4 rounded-xl bg-slate-950 border border-slate-900 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed max-h-80">
                    {sf.content}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 11: TRADE-OFFS & GAP DETECTOR */}
        {activeTab === "alternatives" && (
          <div className="space-y-8">
            {/* Architecture Comparison Cards */}
            <div className="space-y-4">
              <h3 className="text-base font-bold text-white">Alternative Architectural Approaches</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {blueprint.alternativeArchitectures?.map((alt, idx) => (
                  <div key={idx} className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-white text-base">{alt.name}</span>
                        <span className="text-xs font-mono text-cyan-400">{alt.estimatedCost}</span>
                      </div>
                      <p className="text-xs text-slate-400 italic mb-4">{alt.tagline}</p>

                      <div className="space-y-3 text-xs">
                        <div>
                          <strong className="text-emerald-400 block mb-1">Advantages:</strong>
                          <ul className="space-y-1 text-slate-300">
                            {alt.pros.map((p, pIdx) => (
                              <li key={pIdx}>+ {p}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <strong className="text-amber-400 block mb-1">Trade-offs:</strong>
                          <ul className="space-y-1 text-slate-400">
                            {alt.cons.map((c, cIdx) => (
                              <li key={cIdx}>- {c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-500">
                      <strong>Stack:</strong> {alt.stackSummary}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Gap Detector Warnings */}
            <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-400" />
                Blueprint Gap Detector & Vulnerability Analysis
              </h3>
              <div className="space-y-3">
                {blueprint.gapsAndRisks?.map((gap, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{gap.issue}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                        {gap.category}
                      </span>
                    </div>
                    <div className="text-slate-400">
                      <strong>Recommendation:</strong> {gap.recommendation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 12: AI ARCHITECT CHAT */}
        {activeTab === "chat" && (
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col h-[600px]">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">Conversational Project Architect</h3>
                <p className="text-xs text-slate-400">
                  Ask questions about technology choices, scaling strategies, or how to implement specific components.
                </p>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatMessages.length === 0 ? (
                <div className="text-center py-16 text-slate-500 text-xs space-y-2">
                  <Bot className="w-8 h-8 mx-auto text-slate-600 opacity-50" />
                  <p>Ask anything about this project's blueprint!</p>
                  <div className="flex flex-wrap justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setChatInput("Why did you choose PostgreSQL over MongoDB?")}
                      className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                    >
                      "Why PostgreSQL?"
                    </button>
                    <button
                      type="button"
                      onClick={() => setChatInput("How can I reduce the monthly cloud cost?")}
                      className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                    >
                      "How to reduce cloud cost?"
                    </button>
                    <button
                      type="button"
                      onClick={() => setChatInput("How do we scale this to 100,000 requests/sec?")}
                      className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                    >
                      "How to scale to 100k RPS?"
                    </button>
                  </div>
                </div>
              ) : (
                chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-xl p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-cyan-500 text-slate-950 font-medium rounded-tr-none"
                          : "bg-slate-900 text-slate-200 border border-slate-800 rounded-tl-none whitespace-pre-wrap"
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))
              )}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="p-3 rounded-2xl bg-slate-900 text-slate-400 text-xs border border-slate-800 flex items-center gap-2">
                    <div className="w-3 h-3 border-2 border-cyan-400/40 border-t-cyan-400 rounded-full animate-spin" />
                    <span>Architect is analyzing system blueprint...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSendChat} className="pt-4 border-t border-slate-800 flex items-center gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask your Project Architect (e.g. 'How do I handle database migrations in production?')..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50"
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || chatLoading}
                className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-all disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
        </>
      )}
      </div>

      <div className="print:hidden">
        <Footer />
      </div>
    </div>
  );
}
