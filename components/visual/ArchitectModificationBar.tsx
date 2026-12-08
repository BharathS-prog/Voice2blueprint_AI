"use client";

import React, { useState } from "react";
import {
  Mic,
  MicOff,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Undo2,
  Sliders,
  Check,
  Bot,
} from "lucide-react";

interface ArchitectModificationBarProps {
  projectId: string;
  onModelUpdated: (updatedModel: any, explanation: string, version: number) => void;
  category: string;
}

export default function ArchitectModificationBar({
  projectId,
  onModelUpdated,
  category,
}: ArchitectModificationBarProps) {
  const [command, setCommand] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [appliedChanges, setAppliedChanges] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);

  // Undo history stack
  const [historyStack, setHistoryStack] = useState<{ model: any; explanation: string; version: number }[]>([]);

  const isCivil = category === "civil_construction" || category.toLowerCase().includes("civil") || category.toLowerCase().includes("architect");

  // Speech Recognition (Web Speech API)
  const handleToggleVoice = () => {
    if (typeof window === "undefined") return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser. Please type your command.");
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setCommand(transcript);
          handleApply(transcript);
        }
      };

      recognition.start();
    } catch (err) {
      console.warn("Speech recognition error:", err);
      setIsListening(false);
    }
  };

  const handleApply = async (cmdToApply?: string) => {
    const finalCmd = cmdToApply || command;
    if (!finalCmd.trim() || loading) return;

    try {
      setLoading(true);
      setError(null);
      setFeedback(null);
      setAppliedChanges([]);

      const res = await fetch(`/api/projects/${projectId}/modify-visual`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: finalCmd.trim() }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to apply modification.");
      }

      setFeedback(data.explanation);
      setAppliedChanges(data.appliedChanges || []);
      setCommand("");

      // Push to history for undo
      setHistoryStack((prev) => [
        ...prev,
        { model: data.updatedModel, explanation: data.explanation, version: data.version },
      ]);

      onModelUpdated(data.updatedModel, data.explanation, data.version);
    } catch (err: any) {
      setError(err.message || "Failed to apply architectural modification.");
    } finally {
      setLoading(false);
    }
  };

  const handleUndo = () => {
    if (historyStack.length <= 1) return;
    const newStack = [...historyStack];
    newStack.pop(); // Pop current
    const previous = newStack[newStack.length - 1];
    setHistoryStack(newStack);
    setFeedback(`Undid modification. Restored Version ${previous.version}.`);
    setAppliedChanges([]);
    onModelUpdated(previous.model, previous.explanation, previous.version);
  };

  // Exact 8 user test prompts
  const civilPresets = [
    "Change the living room to 20 × 25 ft",
    "Add a swimming pool to the backyard",
    "Change the bedroom flooring to premium Italian marble",
    "Add a wardrobe and king-size bed to the master bedroom",
    "Change the exterior to a modern Italian Mafia-style luxury mansion",
    "Increase the building to G+2 floors",
    "Add a balcony to the first floor",
    "Change the kitchen to an open modular kitchen",
  ];

  const genericPresets = [
    "Increase system capacity for peak hours",
    "Add automated alerts and monitoring",
    "Refine user onboarding workflow",
  ];

  const presets = isCivil ? civilPresets : genericPresets;

  return (
    <div className="p-6 rounded-2xl glass-panel-glow border border-slate-800 space-y-4 shadow-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-cyan-400" />
          <h4 className="text-sm font-bold text-white">
            {isCivil ? "AI Architect Assistant & Design Modifier" : "Visual Model Refinement"}
          </h4>
        </div>
        <div className="flex items-center gap-2">
          {historyStack.length > 1 && (
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs border border-slate-700 transition-all"
            >
              <Undo2 className="w-3.5 h-3.5 text-amber-400" />
              Undo
            </button>
          )}
          <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/60 px-2.5 py-0.5 rounded-full border border-cyan-800/50">
            Real-Time Parametric Sync
          </span>
        </div>
      </div>

      <p className="text-xs text-slate-400 leading-relaxed">
        Ask the AI Assistant to adjust dimensions, add swimming pools, change materials to Italian marble, or transform exterior facades. Every modification updates the 2D CAD floor plans, 3D model, and BoQ in real time.
      </p>

      {/* Preset Action Chips */}
      <div className="flex flex-wrap gap-2 pt-1">
        {presets.map((preset, idx) => (
          <button
            key={idx}
            type="button"
            disabled={loading}
            onClick={() => handleApply(preset)}
            className="text-xs px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/50 text-slate-300 hover:text-white transition-all text-left disabled:opacity-50"
          >
            + {preset}
          </button>
        ))}
      </div>

      {/* Input bar with Voice Mic */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleApply();
        }}
        className="flex items-center gap-2 pt-2"
      >
        <div className="relative flex-1">
          <input
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder={
              isCivil
                ? "Ask the AI Architect (e.g., 'Change living room to 20 × 25 ft' or 'Add a swimming pool to the backyard')..."
                : "Ask the AI Architect..."
            }
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-4 pr-10 py-2.5 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
          />
          <button
            type="button"
            onClick={handleToggleVoice}
            className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md transition-colors ${
              isListening ? "text-rose-400 animate-pulse bg-rose-500/20" : "text-slate-400 hover:text-white"
            }`}
            title="Speak instruction using microphone"
          >
            {isListening ? <Mic className="w-4 h-4 text-rose-400" /> : <Mic className="w-4 h-4" />}
          </button>
        </div>

        <button
          type="submit"
          disabled={!command.trim() || loading}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-all disabled:opacity-40 shadow-md shadow-cyan-500/25 whitespace-nowrap"
        >
          {loading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Updating...
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5" />
              Apply
            </>
          )}
        </button>
      </form>

      {/* Applied Modifications Card */}
      {feedback && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-xs space-y-2 animate-in fade-in">
          <div className="flex items-center gap-2 text-emerald-400 font-bold">
            <CheckCircle2 className="w-4 h-4" />
            <span>Architectural Changes Verified & Applied</span>
          </div>
          <p className="text-slate-200 leading-relaxed">{feedback}</p>
          {appliedChanges.length > 0 && (
            <ul className="space-y-1 pt-1 border-t border-emerald-500/20 text-slate-300">
              {appliedChanges.map((change, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-emerald-400 font-bold">•</span>
                  <span>{change}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
