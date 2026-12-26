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
import dynamic from "next/dynamic";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import MermaidViewer from "@/components/diagrams/MermaidViewer";
import SoftwarePrototypeViewer from "@/components/visual/SoftwarePrototypeViewer";
import StorefrontViewer from "@/components/visual/StorefrontViewer";
import ArchitectModificationBar from "@/components/visual/ArchitectModificationBar";

const IoT3DViewer = dynamic(() => import("@/components/visual/IoT3DViewer"), { ssr: false });
const Industrial3DViewer = dynamic(() => import("@/components/visual/Industrial3DViewer"), { ssr: false });
import {
  CompleteBlueprint,
  CivilBuildingModelSpec,
  IoTPrototypeModelSpec,
  SoftwarePrototypeModelSpec,
  IndustrialLayoutModelSpec,
  BusinessConceptModelSpec,
} from "@/lib/types/blueprint";
import { generateMarkdownDocumentation, generateProjectZip } from "@/lib/export/exporter";
import { UNIVERSAL_BLUEPRINT_SECTIONS, UniversalSectionId } from "@/lib/blueprint/universalSchema";

const SECTION_ICONS: Record<UniversalSectionId, React.ComponentType<{ className?: string }>> = {
  architecture: Cpu,
  database: Database,
  apis: GitBranch,
  workflows: Workflow,
  feasibility: Activity,
  roadmap: Calendar,
  code: Code2,
};

export default function ProjectWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);

  const [project, setProject] = useState<any>(null);
  const [blueprint, setBlueprint] = useState<CompleteBlueprint | null>(null);
  const [activeTab, setActiveTab] = useState<UniversalSectionId>("architecture");

  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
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
      const res = await fetch(`/api/projects/${id}`, { cache: "no-store" });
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
        setActiveTab("architecture");
        setErrorBanner(null);
      } else {
        setErrorBanner(data.error || "Failed to load blueprint.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorBanner(err?.message || "Network error loading blueprint.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateBlueprint = async () => {
    if (!project || isRegenerating) return;
    try {
      setIsRegenerating(true);
      setErrorBanner(null);
      const res = await fetch(`/api/projects/${id}/regenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "ai" }),
      });
      const data = await res.json();
      if (data.success && data.blueprint) {
        setBlueprint(data.blueprint);
        setProject((prev: any) =>
          prev
            ? {
                ...prev,
                currentVersion: data.version || prev.currentVersion,
                isLegacy: false,
                isFallback: Boolean(data.metadata?.isFallback || data.metadata?.isDemo),
                latestNotes: data.metadata?.note || null,
              }
            : prev
        );
      } else {
        setErrorBanner(data.error || "Regeneration failed.");
      }
    } catch (err: any) {
      setErrorBanner(err?.message || "Failed to regenerate blueprint.");
    } finally {
      setIsRegenerating(false);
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
        if (data.modified && data.updatedBlueprint) {
          setBlueprint(data.updatedBlueprint);
          setProject((prev: any) =>
            prev
              ? {
                  ...prev,
                  title: data.updatedProjectTitle || prev.title,
                  currentVersion: data.version || prev.currentVersion,
                }
              : prev
          );
          if (data.updatedBlueprint.summary?.executiveSummary) {
            setEditSummaryText(data.updatedBlueprint.summary.executiveSummary);
          }
        } else if (data.updatedModel) {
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

            <Link
              href={`/projects/${id}/prototype-studio`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-all shadow-sm"
              title="Open 3D Prototype Studio & Live Simulation"
            >
              <Cpu className="w-3.5 h-3.5" />
              3D Prototype Studio
            </Link>

            <button
              type="button"
              onClick={handleRegenerateBlueprint}
              disabled={isRegenerating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-medium border border-slate-800 transition-all disabled:opacity-50"
              title="Regenerate Blueprint from Requirements"
            >
              <Sparkles className={`w-3.5 h-3.5 text-amber-400 ${isRegenerating ? "animate-spin" : ""}`} />
              {isRegenerating ? "Regenerating..." : "Regenerate"}
            </button>

            <button
              type="button"
              onClick={() => setIsAssistantOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                isAssistantOpen
                  ? "bg-cyan-500 text-slate-950 border-cyan-400"
                  : "bg-slate-900 hover:bg-slate-800 text-cyan-300 border-cyan-500/30"
              }`}
              title="Open AI Project Modification Assistant"
            >
              <Bot className="w-3.5 h-3.5" />
              AI Assistant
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
        {project.isLegacy && (
          <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>
              <strong>Legacy Blueprint Version:</strong> This project was generated with an earlier template engine. Click Regenerate to create a new domain-specific version while preserving history.
            </span>
            <Link
              href={`/projects/${id}/prototype-studio`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-all shadow-sm"
              title="Open 3D Prototype Studio & Live Simulation"
            >
              <Cpu className="w-3.5 h-3.5" />
              3D Prototype Studio
            </Link>

            <button
              type="button"
              onClick={handleRegenerateBlueprint}
              disabled={isRegenerating}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold shrink-0 disabled:opacity-50"
            >
              {isRegenerating ? "Regenerating..." : "Regenerate Now"}
            </button>
          </div>
        )}

        {!project.isLegacy && project.isFallback && project.latestNotes && (
          <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>
              <strong>Fallback Engine Used:</strong> {project.latestNotes}
            </span>
            <Link
              href={`/projects/${id}/prototype-studio`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-all shadow-sm"
              title="Open 3D Prototype Studio & Live Simulation"
            >
              <Cpu className="w-3.5 h-3.5" />
              3D Prototype Studio
            </Link>

            <button
              type="button"
              onClick={handleRegenerateBlueprint}
              disabled={isRegenerating}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold shrink-0 disabled:opacity-50"
            >
              {isRegenerating ? "Retrying AI..." : "Retry Live AI"}
            </button>
          </div>
        )}

        {errorBanner && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center justify-between gap-3">
            <span>{errorBanner}</span>
            <button type="button" onClick={() => setErrorBanner(null)} className="text-red-200 underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Standardized 7-Section Universal Blueprint Navigation Tabs (Exact Order 1..7 for All Domains) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-8 border-b border-slate-800 scrollbar-none print:hidden">
          {UNIVERSAL_BLUEPRINT_SECTIONS.map((section) => {
            const Icon = SECTION_ICONS[section.id];
            const isActive = activeTab === section.id;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setActiveTab(section.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20"
                    : "text-slate-400 hover:text-white hover:bg-slate-900"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{section.order}. {section.label}</span>
              </button>
            );
          })}
        </div>

        {/* RENDER WORKSPACE (CIVIL PROJECTS SHOW STANDALONE MODULE HANDOFF + PRESERVED BLUEPRINT TABS) */}
        <>
        {/* SECTION 1: ARCHITECTURE */}
        {activeTab === "architecture" && (
          <div className="space-y-8">
            <div className="p-6 rounded-2xl glass-panel-glow border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                  1. Architecture &amp; Executive Context
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Domain: <strong className="text-white">{project.domain}</strong>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {blueprint.summary.executiveSummary}
              </p>
            </div>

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

        {/* SECTION 3: API SPECS */}
        {activeTab === "apis" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-xl glass-panel">
              <div className="text-xs text-slate-400 font-mono">
                Proposed Base URL: <span className="text-cyan-400">{blueprint.apiSpecs.baseUrl}</span>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[10px]">
                  PROPOSED SPECIFICATION
                </span>
                <span className="text-slate-400">
                  Auth: <span className="text-violet-400">{blueprint.apiSpecs.authType}</span>
                </span>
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

            {/* Explicit Engineering & Cost Assumptions */}
            {blueprint.summary.assumptions && blueprint.summary.assumptions.length > 0 && (
              <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                  Key Feasibility &amp; Cost Assumptions
                </h3>
                <ul className="space-y-2 text-xs text-slate-300">
                  {blueprint.summary.assumptions.map((assumption, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                      <span>{assumption}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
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

        </>
      </div>

      <div className="print:hidden">
        <Footer />
      </div>
    </div>
  );
}
