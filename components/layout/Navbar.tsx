"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Cpu, Mic, Sparkles, Menu, X, LayoutDashboard, Settings } from "lucide-react";
import { ThemeSwitcherDropdown } from "@/components/theme/ThemeProvider";

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-violet-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:shadow-cyan-500/40 transition-all">
            <Cpu className="w-5 h-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-base tracking-tight text-white flex items-center gap-1.5">
              Voice2Blueprint <span className="text-cyan-400 font-mono text-xs px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30">AI</span>
            </span>
            <span className="text-[10px] text-slate-400 font-mono -mt-0.5 tracking-wider">
              PROJECT ARCHITECT
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium text-slate-300">
          <Link href="/#how-it-works" className="hover:text-cyan-400 transition-colors whitespace-nowrap">
            How It Works
          </Link>
          <Link href="/#features" className="hover:text-cyan-400 transition-colors whitespace-nowrap">
            Features
          </Link>
          <Link href="/#sample-projects" className="hover:text-cyan-400 transition-colors whitespace-nowrap">
            Showcase
          </Link>
          <Link href="/dashboard" className="hover:text-cyan-400 transition-colors flex items-center gap-1.5 whitespace-nowrap">
            <LayoutDashboard className="w-4 h-4 text-slate-400 shrink-0" />
            Dashboard
          </Link>
          <Link href="/settings" className="hover:text-cyan-400 transition-colors flex items-center gap-1.5 whitespace-nowrap">
            <Settings className="w-4 h-4 text-slate-400 shrink-0" />
            Settings
          </Link>
        </nav>

        {/* Desktop CTA */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <ThemeSwitcherDropdown />
          <Link
            href="/create"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/35 transition-all"
          >
            <Mic className="w-4 h-4" />
            Create Blueprint
          </Link>
        </div>

        {/* Mobile Hamburger Toggle */}
        <div className="flex md:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-800 bg-slate-950 px-4 pt-2 pb-6 space-y-3">
          <Link
            href="/#how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm text-slate-300 hover:text-cyan-400"
          >
            How It Works
          </Link>
          <Link
            href="/#features"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm text-slate-300 hover:text-cyan-400"
          >
            Features
          </Link>
          <Link
            href="/#sample-projects"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm text-slate-300 hover:text-cyan-400"
          >
            Showcase
          </Link>
          <Link
            href="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm text-slate-300 hover:text-cyan-400"
          >
            Dashboard
          </Link>
          <Link
            href="/settings"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm text-slate-300 hover:text-cyan-400"
          >
            Settings
          </Link>
          <div className="pt-2 flex flex-col gap-3">
            <div className="flex items-center justify-between py-1">
              <span className="text-xs text-slate-400">Theme</span>
              <ThemeSwitcherDropdown />
            </div>
            <Link
              href="/create"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl text-sm font-medium bg-gradient-to-r from-cyan-500 to-blue-600 text-white"
            >
              <Mic className="w-4 h-4" />
              Create Blueprint
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
