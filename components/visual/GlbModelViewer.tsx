"use client";

import React, { Component, ReactNode, Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { useGLTF, Stage, OrbitControls, Environment, Html, useProgress } from "@react-three/drei";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface GlbModelViewerProps {
  url: string;
  onFallbackToJson?: (reason?: string) => void;
  className?: string;
}

function GlbLoaderIndicator() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="flex flex-col items-center gap-2 px-5 py-4 rounded-2xl bg-slate-950/90 border border-cyan-500/40 shadow-2xl backdrop-blur-md min-w-[220px]">
        <div className="w-8 h-8 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
        <div className="text-xs font-semibold text-white">Loading Textured 3D Model</div>
        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-cyan-400 transition-all duration-200"
            style={{ width: `${Math.round(progress)}%` }}
          />
        </div>
        <div className="text-[11px] font-mono text-cyan-300">{Math.round(progress)}%</div>
      </div>
    </Html>
  );
}

function LoadedGlbScene({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return (
    <Stage environment="city" intensity={0.65} adjustCamera shadows>
      <primitive object={scene} />
    </Stage>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class GlbErrorBoundary extends Component<
  { children: ReactNode; onErrorFallback?: (msg: string) => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || "Failed to load .glb asset" };
  }

  componentDidCatch(error: Error) {
    if (this.props.onErrorFallback) {
      this.props.onErrorFallback(error?.message || "Failed to load .glb asset");
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-950/90">
          <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
          <p className="text-sm font-semibold text-white">Could not load AI .glb model</p>
          <p className="text-xs text-slate-400 mt-1 max-w-md">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function GlbModelViewer({ url, onFallbackToJson, className = "" }: GlbModelViewerProps) {
  return (
    <div className={`relative w-full h-[520px] sm:h-[600px] bg-gradient-to-b from-slate-900 to-slate-950 ${className}`}>
      <GlbErrorBoundary onErrorFallback={onFallbackToJson}>
        <Canvas shadows dpr={[1, 2]} camera={{ position: [6, 5, 6], fov: 45 }}>
          <Suspense fallback={<GlbLoaderIndicator />}>
            <LoadedGlbScene url={url} />
            <Environment preset="city" />
          </Suspense>
          <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
        </Canvas>
      </GlbErrorBoundary>

      {onFallbackToJson && (
        <button
          type="button"
          onClick={() => onFallbackToJson()}
          className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/85 hover:bg-slate-900 text-slate-200 border border-slate-700 text-xs font-medium backdrop-blur-md z-10 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
          Switch to Interactive JSON Scene
        </button>
      )}
    </div>
  );
}
