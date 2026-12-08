import React from "react";
import Link from "next/link";
import { Cpu, Shield, FileText } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950 py-12 px-4 sm:px-6 lg:px-8 text-slate-400">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        {/* Brand Column */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
              <Cpu className="w-4 h-4" />
            </div>
            <span className="font-bold text-white tracking-tight">Voice2Blueprint AI</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Speak your idea. Architect your future. Intelligent, visual, implementation-ready project blueprints for developers, researchers, and technical founders.
          </p>
        </div>

        {/* Product Capabilities */}
        <div>
          <h4 className="text-xs font-semibold text-white tracking-wider uppercase mb-3">Product</h4>
          <ul className="space-y-2 text-xs">
            <li><Link href="/create" className="hover:text-cyan-400 transition-colors">Voice-to-Blueprint</Link></li>
            <li><Link href="/dashboard" className="hover:text-cyan-400 transition-colors">Project Workspaces</Link></li>
            <li><Link href="/#features" className="hover:text-cyan-400 transition-colors">System Architecture Generator</Link></li>
            <li><Link href="/#sample-projects" className="hover:text-cyan-400 transition-colors">Showcase Blueprints</Link></li>
          </ul>
        </div>

        {/* Engineering & Resources */}
        <div>
          <h4 className="text-xs font-semibold text-white tracking-wider uppercase mb-3">Resources</h4>
          <ul className="space-y-2 text-xs">
            <li><Link href="/settings" className="hover:text-cyan-400 transition-colors">API Configuration</Link></li>
            <li><Link href="/#how-it-works" className="hover:text-cyan-400 transition-colors">Documentation</Link></li>
            <li><Link href="/privacy" className="hover:text-cyan-400 transition-colors">Privacy Notice</Link></li>
            <li><Link href="/terms" className="hover:text-cyan-400 transition-colors">Terms of Service</Link></li>
          </ul>
        </div>

        {/* Status & Compliance */}
        <div>
          <h4 className="text-xs font-semibold text-white tracking-wider uppercase mb-3">System Status</h4>
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-200 font-medium">Core Synthesis: Operational</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Offline Zero-Key & Live LLM synthesis engines active. Zero third-party telemetry tracking.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-6 border-t border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <div>
          © {new Date().getFullYear()} Voice2Blueprint AI. Developed for modern AI and Data Science system engineering.
        </div>
        <div className="flex items-center gap-4">
          <Link href="/privacy" className="hover:text-slate-300 transition-colors flex items-center gap-1">
            <Shield className="w-3.5 h-3.5" />
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-slate-300 transition-colors flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" />
            Terms
          </Link>
        </div>
      </div>
    </footer>
  );
}
