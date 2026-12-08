import React from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { FileText, Award, AlertCircle } from "lucide-react";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12">
        <div className="mb-10 text-center max-w-xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-medium mb-3">
            <FileText className="w-3.5 h-3.5 text-cyan-400" />
            TERMS & GOVERNANCE
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Terms of Service
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">
            Usage terms and engineering advisory guidelines for Voice2Blueprint AI.
          </p>
        </div>

        <div className="space-y-6 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-cyan-400" />
              1. Ownership of Generated Blueprints
            </h2>
            <p>
              You retain 100% full intellectual property ownership of all ideas, architectures, schemas, diagrams, roadmaps, and code scaffolding generated through Voice2Blueprint AI. You are free to commercialize, patent, or publish any blueprint created using this tool.
            </p>
          </div>

          <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              2. Engineering Advisory Disclaimer
            </h2>
            <p>
              Voice2Blueprint AI serves as an intelligent architectural accelerator and planning aid. Generated system diagrams, database DDLs, cost estimations, and code scaffolds should be reviewed and validated by certified software engineers and security architects prior to mission-critical or medical production deployment.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
