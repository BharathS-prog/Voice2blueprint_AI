"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Cpu,
  Layers,
  Calendar,
  Trash2,
  Copy,
  ExternalLink,
  Sparkles,
  Activity,
  FolderGit2,
  Database,
  ArrowRight,
  Filter,
  CheckCircle,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

interface ProjectItem {
  id: string;
  title: string;
  description: string;
  domain: string;
  complexity: string;
  status: string;
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
  blueprints?: any[];
}

export default function DashboardPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("All");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  const DOMAINS = [
    "All",
    "Smart Agriculture",
    "Healthcare & Biotech",
    "FinTech & Blockchain",
    "Artificial Intelligence & ML",
    "Web & Cloud Applications",
    "IoT & Embedded Hardware",
  ];

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const url = `/api/projects?search=${encodeURIComponent(searchTerm)}&domain=${encodeURIComponent(
        selectedDomain
      )}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setProjects(data.projects || []);
      }
    } catch (err) {
      console.error("Failed to load projects", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [selectedDomain]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProjects();
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this project blueprint? This cannot be undone.")) {
      return;
    }

    try {
      setDeletingId(id);
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== id));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingId(null);
    }
  };

  const handleDuplicate = async (project: ProjectItem, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setDuplicatingId(project.id);
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${project.title} (v${project.currentVersion + 1} Copy)`,
          description: project.description,
          domain: project.domain,
          complexity: project.complexity,
        }),
      });
      if (res.ok) {
        await fetchProjects();
      }
    } catch (err) {
      console.error("Failed to duplicate project:", err);
    } finally {
      setDuplicatingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Top Header & Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                Workspace Dashboard
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Project Architectures
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Manage, inspect, edit, and export your engineering blueprints.
            </p>
          </div>

          <Link
            href="/create"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-500/20 transition-all self-start sm:self-center"
          >
            <Plus className="w-4 h-4" />
            New Blueprint
          </Link>
        </div>

        {/* Metric Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="p-4 rounded-xl glass-panel border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Total Blueprints</span>
            <div className="text-2xl font-bold text-white flex items-center justify-between">
              <span>{projects.length}</span>
              <FolderGit2 className="w-5 h-5 text-cyan-400 opacity-60" />
            </div>
          </div>

          <div className="p-4 rounded-xl glass-panel border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Interactive Diagrams</span>
            <div className="text-2xl font-bold text-white flex items-center justify-between">
              <span>{projects.length * 3}</span>
              <Layers className="w-5 h-5 text-violet-400 opacity-60" />
            </div>
          </div>

          <div className="p-4 rounded-xl glass-panel border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Avg Feasibility</span>
            <div className="text-2xl font-bold text-emerald-400 flex items-center justify-between">
              <span>89%</span>
              <Activity className="w-5 h-5 text-emerald-400 opacity-60" />
            </div>
          </div>

          <div className="p-4 rounded-xl glass-panel border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1">Synthesizer Status</span>
            <div className="text-sm font-bold text-cyan-300 flex items-center justify-between mt-1.5">
              <span>Zero-Lag Engine</span>
              <Cpu className="w-5 h-5 text-cyan-400 opacity-60" />
            </div>
          </div>
        </div>

        {/* Search & Domain Filter Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-8 p-4 rounded-2xl glass-panel">
          {/* Search Input */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search blueprints by title, requirements, or keywords..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50"
            />
          </form>

          {/* Domain Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0 mr-1" />
            {DOMAINS.map((domain) => (
              <button
                key={domain}
                type="button"
                onClick={() => setSelectedDomain(domain)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  selectedDomain === domain
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                    : "bg-slate-900/70 text-slate-400 hover:text-slate-200 border border-slate-800"
                }`}
              >
                {domain}
              </button>
            ))}
          </div>
        </div>

        {/* Project Cards Grid */}
        {loading ? (
          <div className="py-24 text-center">
            <div className="w-8 h-8 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-400">Loading project blueprints...</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="py-20 text-center glass-panel rounded-2xl p-8 max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-4">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">No blueprints found</h3>
            <p className="text-xs text-slate-400 mb-6">
              {searchTerm
                ? "No matching blueprints match your search query."
                : "Get started by speaking or typing your first project idea."}
            </p>
            <Link
              href="/create"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-all"
            >
              <Plus className="w-4 h-4" />
              Create First Blueprint
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div
                key={project.id}
                onClick={() => router.push(`/projects/${project.id}`)}
                className="group p-6 rounded-2xl glass-panel hover:glass-panel-glow border border-slate-800 hover:border-cyan-500/40 transition-all duration-200 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {/* Card Header & Domain Tag */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                      {project.domain}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      v{project.currentVersion}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors mb-2 line-clamp-1">
                    {project.title}
                  </h3>

                  {/* Description */}
                  <p className="text-xs text-slate-400 line-clamp-3 mb-4 leading-relaxed">
                    {project.description}
                  </p>
                </div>

                <div>
                  {/* Card Metadata Footer */}
                  <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{new Date(project.createdAt).toLocaleDateString()}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => handleDuplicate(project, e)}
                        title="Duplicate Project Version"
                        disabled={duplicatingId === project.id}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-400 hover:bg-slate-900 transition-all"
                      >
                        <Copy className={`w-3.5 h-3.5 ${duplicatingId === project.id ? "animate-pulse text-cyan-400" : ""}`} />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleDelete(project.id, e)}
                        title="Delete Blueprint"
                        disabled={deletingId === project.id}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-900 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <span className="inline-flex items-center gap-1 text-cyan-400 font-medium group-hover:translate-x-0.5 transition-transform">
                        Open <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
