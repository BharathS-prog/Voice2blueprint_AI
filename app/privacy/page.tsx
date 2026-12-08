import React from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Shield, Lock, EyeOff, Server } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12">
        <div className="mb-10 text-center max-w-xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-medium mb-3">
            <Shield className="w-3.5 h-3.5 text-cyan-400" />
            SECURITY & PRIVACY
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Privacy Notice
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">
            Transparent data management for Voice2Blueprint AI users and developers.
          </p>
        </div>

        <div className="space-y-6 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-cyan-400" />
              1. Local-First Data Sovereignty
            </h2>
            <p>
              By default, all project data, generated blueprints, requirements, and chat messages are stored locally in your SQLite database instance managed via Prisma ORM on your own machine. We do not transmit or mirror your database records to any centralized third-party servers.
            </p>
          </div>

          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <EyeOff className="w-4 h-4 text-violet-400" />
              2. Audio & Speech Processing
            </h2>
            <p>
              When you use the voice dictation feature, audio is processed entirely client-side using your browser's native Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`). Audio recordings are never retained or saved on our servers.
            </p>
          </div>

          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-400" />
              3. External AI Provider Handling
            </h2>
            <p>
              If you configure a live API key (such as Google Gemini or OpenAI), your prompt and project parameters are transmitted securely via server-to-server TLS 1.3 encrypted requests directly to that provider's official API endpoint. API keys are strictly kept server-side and are never exposed in browser bundles.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
