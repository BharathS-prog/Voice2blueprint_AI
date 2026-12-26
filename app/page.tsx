"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mic,
  Cpu,
  Layers,
  Database,
  GitBranch,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Code2,
  FileDown,
  Activity,
  Zap,
  Globe,
  Radio,
  Workflow,
  ChevronRight,
} from "lucide-react";
import dynamic from "next/dynamic";
import VoiceInputWidget from "@/components/voice/VoiceInputWidget";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

export default function LandingPage() {
  const router = useRouter();
  const [activeSampleTab, setActiveSampleTab] = useState<"agri" | "health" | "fintech">("agri");

  const handleVoiceTranscriptReady = (transcript: string) => {
    // Navigate to create page with pre-filled idea
    const encoded = encodeURIComponent(transcript);
    router.push(`/create?idea=${encoded}`);
  };

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col selection:bg-cyan-500/30 selection:text-cyan-200">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-12 pb-24 md:pt-20 md:pb-32 overflow-hidden border-b border-slate-800/80 cyber-grid">
        {/* 3D WebGL Canvas Layer */}
        <HeroScene />

        {/* Ambient Gradient Flares */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-cyan-500/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-[400px] h-[300px] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto mb-10">
            {/* Pill Tag */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-medium mb-6 backdrop-blur-sm shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span>THE INTELLIGENT AI PROJECT ARCHITECT</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white mb-6 leading-[1.1]">
              Your Ideas Deserve <br />
              <span className="text-gradient-cyan">An Architecture.</span>
            </h1>

            {/* Supporting Subtitle */}
            <p className="text-base sm:text-xl text-slate-300 leading-relaxed max-w-2xl mx-auto mb-8 font-normal">
              Transform raw natural-language ideas into structured engineering requirements, 
              interactive system architecture diagrams, relational database schemas, and implementation roadmaps — using your voice.
            </p>

            {/* CTA Button Group */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/create"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl text-base font-semibold bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white shadow-xl shadow-cyan-500/25 hover:shadow-cyan-500/40 transition-all duration-200"
              >
                <Mic className="w-5 h-5" />
                Build My Blueprint
                <ArrowRight className="w-4 h-4 ml-1" />
              </Link>

              <a
                href="#sample-projects"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl text-base font-medium glass-panel hover:bg-slate-900/90 text-slate-200 border border-slate-700/80 transition-all"
              >
                Explore Sample Project
              </a>
            </div>
          </div>

          {/* Interactive Voice Hero Widget */}
          <div className="max-w-3xl mx-auto mt-12">
            <VoiceInputWidget onTranscriptReady={handleVoiceTranscriptReady} />
          </div>
        </div>
      </section>

      {/* Problem vs. Solution Matrix */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 border-b border-slate-800/80 bg-slate-950/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2">
              The Engineering Gap
            </h2>
            <h3 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Why Great Ideas Die In Ideation
            </h3>
            <p className="text-slate-400 text-sm mt-3">
              Entrepreneurs and engineers lose weeks debating tech stacks, drawing fragmented diagrams, and guessing schemas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* The Old Way */}
            <div className="p-8 rounded-2xl bg-slate-950 border border-red-500/20 space-y-5">
              <div className="flex items-center gap-2.5 text-red-400 font-semibold text-lg">
                <span className="w-3 h-3 rounded-full bg-red-500/30 border border-red-400 flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                </span>
                The Traditional Struggle
              </div>
              <ul className="space-y-4 text-sm text-slate-400">
                <li className="flex items-start gap-3">
                  <span className="text-red-400 font-bold shrink-0">✕</span>
                  <span>Ambiguous problem definitions leading to endless scope creep and missed milestones.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-red-400 font-bold shrink-0">✕</span>
                  <span>Generic ChatGPT prompts that return generic boilerplate without verifiable schemas.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-red-400 font-bold shrink-0">✕</span>
                  <span>Manual architecture drawing in Visio or Miro disconnected from actual APIs and databases.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-red-400 font-bold shrink-0">✕</span>
                  <span>Unrealistic cloud cost assumptions that collapse budgets when deployed to AWS.</span>
                </li>
              </ul>
            </div>

            {/* The Voice2Blueprint Way */}
            <div className="p-8 rounded-2xl glass-panel-glow border border-cyan-500/30 space-y-5">
              <div className="flex items-center gap-2.5 text-cyan-400 font-semibold text-lg">
                <span className="w-3 h-3 rounded-full bg-cyan-500/30 border border-cyan-400 flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                </span>
                The Voice2Blueprint AI Way
              </div>
              <ul className="space-y-4 text-sm text-slate-300">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span><strong>12-Stage Structured Engineering:</strong> From functional requirements (FR-001) to SQL schemas and Gantt roadmaps.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span><strong>Interactive Visual Diagrams:</strong> Live Mermaid architecture and ER diagrams you can pan, zoom, and export.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span><strong>Domain-Adaptive Intelligence:</strong> Tailors hardware protocols for IoT, embeddings for AI, and HIPAA for healthcare.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span><strong>Actionable Code Scaffolding:</strong> Downloadable ZIP archives with ready-to-run Next.js, Prisma, and Docker environments.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2">
              Engineering Workflow
            </h2>
            <h3 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              From Raw Thought to Architecture in 4 Steps
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            {/* Step 1 */}
            <div className="p-6 rounded-2xl glass-panel relative group hover:border-cyan-500/40 transition-all">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4 font-mono font-bold text-lg">
                01
              </div>
              <h4 className="font-semibold text-white text-base mb-2">Speak or Type</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Describe your project idea naturally using the live voice dictation engine or markdown text editor.
              </p>
            </div>

            {/* Step 2 */}
            <div className="p-6 rounded-2xl glass-panel relative group hover:border-cyan-500/40 transition-all">
              <div className="w-12 h-12 rounded-xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-violet-400 mb-4 font-mono font-bold text-lg">
                02
              </div>
              <h4 className="font-semibold text-white text-base mb-2">Analyze & Extract</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                The AI identifies user roles, functional requirements, non-functional constraints, and domain boundaries.
              </p>
            </div>

            {/* Step 3 */}
            <div className="p-6 rounded-2xl glass-panel relative group hover:border-cyan-500/40 transition-all">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-4 font-mono font-bold text-lg">
                03
              </div>
              <h4 className="font-semibold text-white text-base mb-2">Architect & Synthesize</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Generates Mermaid architecture graphs, database schemas, REST OpenAPI specs, and feasibility models.
              </p>
            </div>

            {/* Step 4 */}
            <div className="p-6 rounded-2xl glass-panel relative group hover:border-cyan-500/40 transition-all">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 font-mono font-bold text-lg">
                04
              </div>
              <h4 className="font-semibold text-white text-base mb-2">Export & Build</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Collaborate with the AI Architect chat, edit sections, and export PDF reports or a complete starter code ZIP.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Showcase Grid */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 border-b border-slate-800/80 bg-slate-950/40">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2">
              Capabilities
            </h2>
            <h3 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              An Elite Engineering Suite In One Platform
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <div className="p-6 rounded-2xl glass-panel hover:border-cyan-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4">
                <Mic className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-white text-base mb-2">Voice-to-Blueprint Ingestion</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                High-fidelity browser speech recognition streaming audio to text with animated waveforms and instant editing.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 rounded-2xl glass-panel hover:border-cyan-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-violet-400 mb-4">
                <Layers className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-white text-base mb-2">System Architecture Designer</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Auto-generates clean, multi-tier system diagrams in Mermaid syntax with interactive zoom, pan, and SVG export.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-2xl glass-panel hover:border-cyan-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-4">
                <Database className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-white text-base mb-2">Database Schema & ER Diagrams</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Synthesizes PostgreSQL relational models, primary/foreign keys, indexes, and full SQL DDL ready to execute.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-6 rounded-2xl glass-panel hover:border-cyan-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
                <GitBranch className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-white text-base mb-2">REST API OpenAPI Specifications</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Detailed HTTP endpoints with JSON request bodies, response payloads, authentication schemes, and error codes.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="p-6 rounded-2xl glass-panel hover:border-cyan-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4">
                <Workflow className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-white text-base mb-2">Interactive Workflows & Logic</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Visual state machine flowcharts modeling edge errors, token retries, and data lifecycle transitions.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="p-6 rounded-2xl glass-panel hover:border-cyan-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400 mb-4">
                <Radio className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-white text-base mb-2">AI / ML Pipeline Synthesis</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Recommends deep learning models, training strategies, data normalization, drift monitoring, and ONNX serving.
              </p>
            </div>

            {/* Feature 7 */}
            <div className="p-6 rounded-2xl glass-panel hover:border-cyan-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4">
                <Activity className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-white text-base mb-2">Feasibility & Risk Matrix</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Quantified scores (0-100) across technical, financial, and operational vectors with actionable mitigation plans.
              </p>
            </div>

            {/* Feature 8 */}
            <div className="p-6 rounded-2xl glass-panel hover:border-cyan-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-violet-400 mb-4">
                <Code2 className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-white text-base mb-2">Code Scaffold & Starter ZIP</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Produces real code files (Zod schemas, Next.js handlers, Docker Compose) bundled into a downloadable archive.
              </p>
            </div>

            {/* Feature 9 */}
            <div className="p-6 rounded-2xl glass-panel hover:border-cyan-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-4">
                <FileDown className="w-5 h-5" />
              </div>
              <h4 className="font-semibold text-white text-base mb-2">Multi-Format Documentation</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Export comprehensive blueprints to formatted GitHub-flavored Markdown, machine-readable JSON, and PDF reports.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Sample Projects Showcase */}
      <section id="sample-projects" className="py-20 px-4 sm:px-6 lg:px-8 border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-2">
              Instant Exploration
            </h2>
            <h3 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Explore Pre-Generated Blueprints
            </h3>
            <p className="text-slate-400 text-sm mt-3">
              No API key required. Inspect real blueprints generated across diverse engineering domains.
            </p>
          </div>

          {/* Domain Tabs */}
          <div className="flex items-center justify-center gap-2 mb-8">
            <button
              onClick={() => setActiveSampleTab("agri")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeSampleTab === "agri"
                  ? "bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              🌱 Smart Agriculture IoT
            </button>
            <button
              onClick={() => setActiveSampleTab("health")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeSampleTab === "health"
                  ? "bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              🩺 AI Healthcare Telemetry
            </button>
            <button
              onClick={() => setActiveSampleTab("fintech")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeSampleTab === "fintech"
                  ? "bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              💳 FinTech Payment Rails
            </button>
          </div>

          {/* Sample Card */}
          <div className="glass-panel-glow rounded-2xl p-6 sm:p-8">
            {activeSampleTab === "agri" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-full border border-cyan-500/30">
                      IoT & Embedded Systems
                    </span>
                    <h4 className="text-xl font-bold text-white mt-2">
                      AgriSense: Autonomous Solar Irrigation Network
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Solar IoT mesh network monitoring soil volumetric water content, predicting evapotranspiration, and actuating valves.
                    </p>
                  </div>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-semibold border border-cyan-500/40 transition-all self-start sm:self-center"
                  >
                    Open in Dashboard <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800 text-xs">
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block mb-1">Architecture Style</span>
                    <span className="text-slate-200 font-medium">Edge-to-Cloud Hybrid with MQTT Message Bus</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block mb-1">Datastore</span>
                    <span className="text-slate-200 font-medium">TimescaleDB (PostgreSQL) + Redis</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block mb-1">Feasibility Score</span>
                    <span className="text-emerald-400 font-bold">92 / 100 (High)</span>
                  </div>
                </div>
              </div>
            )}

            {activeSampleTab === "health" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-mono text-violet-400 bg-violet-500/10 px-2.5 py-1 rounded-full border border-violet-500/30">
                      Healthcare & Biotech
                    </span>
                    <h4 className="text-xl font-bold text-white mt-2">
                      NeuroPulse: Real-Time Cardiac Arrhythmia Detection
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Clinical edge AI analyzing 12-lead ECG signals, temporal convolutions, and sub-second emergency doctor dispatch.
                    </p>
                  </div>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 text-xs font-semibold border border-violet-500/40 transition-all self-start sm:self-center"
                  >
                    Open in Dashboard <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800 text-xs">
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block mb-1">Architecture Style</span>
                    <span className="text-slate-200 font-medium">Zero-Trust Secure Microservices with mTLS</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block mb-1">Model Family</span>
                    <span className="text-slate-200 font-medium">Temporal Convolutional Network (ONNX)</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block mb-1">Compliance</span>
                    <span className="text-violet-400 font-bold">HIPAA & Audit Log Encrypted</span>
                  </div>
                </div>
              </div>
            )}

            {activeSampleTab === "fintech" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/30">
                      FinTech & High Concurrency
                    </span>
                    <h4 className="text-xl font-bold text-white mt-2">
                      CloudFlow: Event-Driven FinTech Payment Settlement
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Multi-currency ledger settlements, fraud anomaly detection with graph embeddings, and 99.99% uptime.
                    </p>
                  </div>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold border border-emerald-500/40 transition-all self-start sm:self-center"
                  >
                    Open in Dashboard <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800 text-xs">
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block mb-1">Throughput Target</span>
                    <span className="text-slate-200 font-medium">5,000+ RPS Horizontal Auto-scaling</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block mb-1">Cache Layer</span>
                    <span className="text-slate-200 font-medium">Distributed Redis 7.2 Clusters</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-500 block mb-1">Database</span>
                    <span className="text-emerald-400 font-bold">PostgreSQL with ACID Isolation</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden bg-gradient-to-b from-[#050811] via-[#091124] to-[#050811]">
        <div className="max-w-4xl mx-auto text-center relative z-10 space-y-6">
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Stop Wondering How to Start. <br />
            <span className="text-gradient-cyan">Start Architecting Now.</span>
          </h2>
          <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto">
            Join hundreds of student founders, researchers, and senior engineers building structured technical blueprints with voice.
          </p>
          <div className="pt-4">
            <Link
              href="/create"
              className="inline-flex items-center gap-2.5 px-8 py-4 rounded-xl text-base font-semibold bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white shadow-xl shadow-cyan-500/25 transition-all"
            >
              <Mic className="w-5 h-5" />
              Create Your First Blueprint
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
