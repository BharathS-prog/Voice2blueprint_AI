"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { Palette, Moon, Sun, Compass, Shield } from "lucide-react";

export type AppTheme =
  | "premium-dark"
  | "clean-light"
  | "modern-architectural"
  | "minimal-professional";

interface ThemeContextType {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  themes: { id: AppTheme; name: string; icon: any; description: string; previewColor: string }[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const AVAILABLE_THEMES = [
  {
    id: "premium-dark" as AppTheme,
    name: "Premium Dark",
    icon: Moon,
    description: "Deep obsidian & neon cyan aesthetic with glassmorphic glow",
    previewColor: "#050811",
  },
  {
    id: "clean-light" as AppTheme,
    name: "Clean Light",
    icon: Sun,
    description: "Crisp architectural off-white with cobalt blueprints & high contrast",
    previewColor: "#f8fafc",
  },
  {
    id: "modern-architectural" as AppTheme,
    name: "Modern Architectural",
    icon: Compass,
    description: "Warm charcoal, Italian travertine, bronze & teak wood tones",
    previewColor: "#121316",
  },
  {
    id: "minimal-professional" as AppTheme,
    name: "Minimal Professional",
    icon: Shield,
    description: "Monochrome engineering slate with amber precision accents",
    previewColor: "#0f172a",
  },
];

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>("premium-dark");

  useEffect(() => {
    const saved = localStorage.getItem("v2b_app_theme") as AppTheme;
    if (saved && AVAILABLE_THEMES.some((t) => t.id === saved)) {
      setThemeState(saved);
      applyThemeClass(saved);
    } else {
      applyThemeClass("premium-dark");
    }
  }, []);

  const setTheme = (newTheme: AppTheme) => {
    setThemeState(newTheme);
    localStorage.setItem("v2b_app_theme", newTheme);
    applyThemeClass(newTheme);
  };

  const applyThemeClass = (targetTheme: AppTheme) => {
    const root = document.documentElement;
    root.classList.remove(
      "theme-premium-dark",
      "theme-clean-light",
      "theme-modern-architectural",
      "theme-minimal-professional"
    );
    root.classList.add(`theme-${targetTheme}`);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes: AVAILABLE_THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useAppTheme must be used within a ThemeProvider");
  }
  return ctx;
}

export function ThemeSwitcherDropdown() {
  const { theme, setTheme, themes } = useAppTheme();
  const [isOpen, setIsOpen] = useState(false);

  const current = themes.find((t) => t.id === theme) || themes[0];
  const Icon = current.icon;

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-700/60 bg-slate-900/80 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-all shadow-sm hover:border-cyan-500/50"
        title="Switch Interface Theme"
      >
        <span
          className="w-2.5 h-2.5 rounded-full border border-white/20"
          style={{ backgroundColor: current.previewColor }}
        />
        <Icon className="w-3.5 h-3.5 text-cyan-400" />
        <span className="hidden sm:inline">{current.name}</span>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl z-50 p-2 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100">
            <div className="px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800/80 mb-1">
              Select Theme
            </div>
            {themes.map((t) => {
              const ItemIcon = t.icon;
              const isSelected = t.id === theme;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTheme(t.id);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left flex items-start gap-3 p-2.5 rounded-xl text-xs transition-all ${
                    isSelected
                      ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                      : "text-slate-300 hover:bg-slate-900 hover:text-white"
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-white/20 mt-0.5 shrink-0"
                    style={{ backgroundColor: t.previewColor }}
                  />
                  <div className="flex-1">
                    <div className="font-semibold flex items-center justify-between">
                      <span>{t.name}</span>
                      {isSelected && <span className="text-[10px] font-mono text-cyan-400">Active</span>}
                    </div>
                    <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                      {t.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
