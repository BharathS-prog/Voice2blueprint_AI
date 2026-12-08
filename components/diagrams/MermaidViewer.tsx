"use client";

import React, { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";
import { ZoomIn, ZoomOut, RotateCcw, Copy, Check, Maximize2, Minimize2, Download, AlertCircle } from "lucide-react";

interface MermaidViewerProps {
  chart: string;
  title?: string;
  className?: string;
}

export default function MermaidViewer({ chart, title = "System Diagram", className = "" }: MermaidViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgContent, setSvgContent] = useState<string>("");
  const [renderError, setRenderError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: "dark",
      themeVariables: {
        darkMode: true,
        background: "#080d1a",
        primaryColor: "#00f0ff",
        primaryTextColor: "#ffffff",
        primaryBorderColor: "#00f0ff",
        lineColor: "#38dbfd",
        secondaryColor: "#8b5cf6",
        tertiaryColor: "#1e293b",
        fontFamily: "Inter, sans-serif",
      },
      securityLevel: "loose",
    });

    let isMounted = true;
    const renderDiagram = async () => {
      if (!chart || !chart.trim()) return;
      try {
        setRenderError(null);
        const uniqueId = `mermaid-${Math.random().toString(36).substring(2, 9)}`;
        const { svg } = await mermaid.render(uniqueId, chart.trim());
        if (isMounted) {
          setSvgContent(svg);
        }
      } catch (err: any) {
        console.warn("Mermaid rendering warning:", err);
        if (isMounted) {
          setRenderError(err.message || "Failed to render visual diagram");
        }
      }
    };

    renderDiagram();

    return () => {
      isMounted = false;
    };
  }, [chart]);

  const handleCopy = () => {
    navigator.clipboard.writeText(chart);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSvg = () => {
    if (!svgContent) return;
    const blob = new Blob([svgContent], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]/g, "_")}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`glass-panel rounded-xl overflow-hidden border border-slate-800 transition-all ${
        isFullscreen ? "fixed inset-4 z-50 bg-slate-950/95 flex flex-col" : "relative"
      } ${className}`}
    >
      {/* Diagram Controls Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900/80 border-b border-slate-800">
        <span className="text-xs font-semibold text-slate-300 tracking-wider uppercase flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400" />
          {title}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(z + 0.15, 2.5))}
            title="Zoom In"
            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-all"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(z - 0.15, 0.4))}
            title="Zoom Out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-all"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            title="Reset Zoom"
            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-all"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <div className="w-px h-4 bg-slate-800 mx-1" />
          <button
            type="button"
            onClick={handleCopy}
            title="Copy Mermaid Code"
            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-all"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            title="Export as SVG"
            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-all"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition-all"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* SVG Canvas Area */}
      <div
        ref={containerRef}
        className={`w-full overflow-auto p-6 flex items-center justify-center bg-slate-950/60 min-h-[360px] ${
          isFullscreen ? "flex-1" : ""
        }`}
      >
        {renderError ? (
          <div className="w-full max-w-xl p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
            <div className="flex items-center gap-2 font-semibold mb-2">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              Diagram Render Notice
            </div>
            <p className="mb-2 text-slate-400">
              The diagram code is valid text but encountered a syntax preview quirk. You can view the raw definition below:
            </p>
            <pre className="p-3 rounded-lg bg-slate-900 text-slate-200 overflow-x-auto font-mono text-[11px]">
              {chart}
            </pre>
          </div>
        ) : svgContent ? (
          <div
            className="transition-transform duration-150 origin-center select-none"
            style={{ transform: `scale(${zoom})` }}
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-500 gap-2">
            <div className="w-6 h-6 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
            <span className="text-xs">Rendering diagram graphics...</span>
          </div>
        )}
      </div>
    </div>
  );
}
