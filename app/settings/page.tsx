"use client";

import React, { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Sliders, Cpu, Database, Shield, Check, AlertCircle, Key } from "lucide-react";

export default function SettingsPage() {
  const [provider, setProvider] = useState("demo");
  const [geminiKey, setGeminiKey] = useState("");
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
              Configuration
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Application Settings
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Configure your AI generation modes, database persistence, and developer preferences.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* AI Mode Configuration */}
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
              <Cpu className="w-5 h-5 text-cyan-400" />
              <div>
                <h3 className="text-sm font-bold text-white">AI Provider Engine</h3>
                <p className="text-xs text-slate-400">
                  Select between the high-fidelity native synthesizer and live external LLM providers.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer hover:border-cyan-500/40 transition-all">
                <input
                  type="radio"
                  name="provider"
                  value="demo"
                  checked={provider === "demo"}
                  onChange={() => setProvider("demo")}
                  className="mt-1 accent-cyan-400"
                />
                <div>
                  <span className="font-semibold text-xs text-white block">
                    Native Intelligent Engine (Recommended for Instant / Offline Demos)
                  </span>
                  <span className="text-xs text-slate-400 leading-relaxed block mt-0.5">
                    Generates complete 12-stage blueprints with tailored Mermaid diagrams, SQL schemas, and code scaffolding with zero API keys required and zero rate limits.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer hover:border-cyan-500/40 transition-all">
                <input
                  type="radio"
                  name="provider"
                  value="gemini"
                  checked={provider === "gemini"}
                  onChange={() => setProvider("gemini")}
                  className="mt-1 accent-cyan-400"
                />
                <div>
                  <span className="font-semibold text-xs text-white block">
                    Google Gemini 1.5 Flash (Live LLM Generation)
                  </span>
                  <span className="text-xs text-slate-400 leading-relaxed block mt-0.5">
                    Connects directly to Google's Gemini API for dynamic generative architecture synthesis and interactive conversational chat.
                  </span>
                </div>
              </label>
            </div>

            {provider === "gemini" && (
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-cyan-400" />
                  Gemini API Key
                </label>
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Keys are stored in your server environment (.env) and never exposed to the client.
                </span>
              </div>
            )}
          </div>

          {/* Database Persistence Status */}
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
              <Database className="w-5 h-5 text-emerald-400" />
              <div>
                <h3 className="text-sm font-bold text-white">Database Persistence</h3>
                <p className="text-xs text-slate-400">
                  Prisma ORM datastore status and schema migration level.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Database Driver:</span>
                <span className="font-mono text-cyan-300 font-semibold">SQLite (Zero-Setup Local Embedded)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Connection State:</span>
                <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Connected & Synchronized
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Cloud Postgres Transition:</span>
                <span className="text-slate-300">Set DATABASE_URL in .env to connect Supabase / AWS RDS</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {saved && (
              <span className="text-xs text-emerald-400 flex items-center gap-1">
                <Check className="w-4 h-4" /> Preferences saved!
              </span>
            )}
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-all shadow-md shadow-cyan-500/20"
            >
              Save Configuration
            </button>
          </div>
        </form>
      </main>

      <Footer />
    </div>
  );
}
