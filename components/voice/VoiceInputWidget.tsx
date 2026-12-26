"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Mic, MicOff, Pause, Play, RotateCcw, ArrowRight, AlertCircle, Sparkles } from "lucide-react";

interface VoiceInputWidgetProps {
  onTranscriptReady: (transcript: string) => void;
  initialText?: string;
}

function appendDeduplicatedChunk(base: string, chunk: string): string {
  const cleanChunk = chunk.trim();
  if (!cleanChunk) return base;
  const cleanBase = base.trimEnd();
  if (!cleanBase) return cleanChunk;

  const baseWords = cleanBase.split(/\s+/);
  const chunkWords = cleanChunk.split(/\s+/);
  const maxOverlap = Math.min(baseWords.length, chunkWords.length, 8);

  for (let overlap = maxOverlap; overlap >= 1; overlap--) {
    const baseTail = baseWords.slice(-overlap).join(" ").toLowerCase();
    const chunkHead = chunkWords.slice(0, overlap).join(" ").toLowerCase();
    if (baseTail === chunkHead) {
      const remainder = chunkWords.slice(overlap).join(" ");
      return remainder ? `${cleanBase} ${remainder}` : cleanBase;
    }
  }

  return `${cleanBase} ${cleanChunk}`;
}

export default function VoiceInputWidget({ onTranscriptReady, initialText = "" }: VoiceInputWidgetProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [finalTranscript, setFinalTranscript] = useState(initialText);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [browserSupported, setBrowserSupported] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const committedTextRef = useRef<string>(initialText);
  const isPausedRef = useRef<boolean>(false);

  const transcript = interimTranscript
    ? `${finalTranscript}${finalTranscript ? " " : ""}${interimTranscript}`
    : finalTranscript;

  useEffect(() => {
    committedTextRef.current = finalTranscript;
  }, [finalTranscript]);

  useEffect(() => {
    // Check speech recognition support
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (!SpeechRecognition) {
        setBrowserSupported(false);
      }
    }
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  const startRecognitionInstance = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setBrowserSupported(false);
      setErrorMessage("Speech recognition is not supported in this browser. Please use Google Chrome, Edge, or type your idea directly.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onstart = () => {
        setIsRecording(true);
        setIsPaused(false);
        isPausedRef.current = false;
      };

      recognition.onresult = (event: any) => {
        if (isPausedRef.current) return;
        let newlyFinalized = "";
        let liveInterim = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript || "";
          if (result.isFinal) {
            newlyFinalized = appendDeduplicatedChunk(newlyFinalized, text);
          } else {
            liveInterim += `${liveInterim ? " " : ""}${text.trim()}`;
          }
        }

        if (newlyFinalized) {
          const updated = appendDeduplicatedChunk(committedTextRef.current, newlyFinalized);
          committedTextRef.current = updated;
          setFinalTranscript(updated);
        }
        setInterimTranscript(liveInterim.trim());
      };

      recognition.onerror = (event: any) => {
        console.warn("Speech recognition error:", event.error);
        if (event.error === "not-allowed") {
          setErrorMessage("Microphone access was denied. Please allow microphone permissions in your browser address bar.");
          setIsRecording(false);
        } else if (event.error !== "no-speech" && event.error !== "aborted") {
          setErrorMessage(`Speech recognition error: ${event.error}`);
          setIsRecording(false);
        }
      };

      recognition.onend = () => {
        setInterimTranscript("");
        if (!isPausedRef.current) {
          setIsRecording(false);
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to start microphone recording.");
      setIsRecording(false);
    }
  }, []);

  const startRecording = () => {
    setErrorMessage(null);
    isPausedRef.current = false;
    setIsPaused(false);
    startRecognitionInstance();
  };

  const pauseRecording = () => {
    isPausedRef.current = true;
    setIsPaused(true);
    setInterimTranscript("");
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
  };

  const resumeRecording = () => {
    isPausedRef.current = false;
    setIsPaused(false);
    startRecognitionInstance();
  };

  const stopRecording = () => {
    isPausedRef.current = false;
    setIsPaused(false);
    setInterimTranscript("");
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.error(e);
      }
      setIsRecording(false);
    }
  };

  const clearTranscript = () => {
    committedTextRef.current = "";
    setFinalTranscript("");
    setInterimTranscript("");
    setErrorMessage(null);
  };

  // Preset demo voice transcripts for instant exploration
  const loadDemoTranscript = (sampleText: string) => {
    committedTextRef.current = sampleText;
    setFinalTranscript(sampleText);
    setInterimTranscript("");
    setErrorMessage(null);
  };

  return (
    <div className="w-full glass-panel-glow rounded-2xl p-6 relative overflow-hidden transition-all duration-300">
      {/* Background Accent Gradient */}
      <div className="absolute -top-24 -right-24 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${
              isRecording
                ? "bg-red-500/20 border border-red-500/50 text-red-400 shadow-lg shadow-red-500/20"
                : "bg-cyan-500/20 border border-cyan-500/40 text-cyan-400"
            }`}
          >
            {isRecording ? <Mic className="w-6 h-6 animate-pulse" /> : <Mic className="w-6 h-6" />}
          </div>
          <div>
            <h3 className="font-semibold text-lg text-white flex items-center gap-2">
              Voice-to-Blueprint Dictation
              {isRecording && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/20 text-red-400 border border-red-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping" />
                  Listening...
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-400">
              Speak your problem, features, users, and constraints naturally.
            </p>
          </div>
        </div>

        {/* Audio Waveform Animation */}
        <div className="flex items-center gap-1.5 h-8 px-4 bg-slate-900/60 rounded-full border border-slate-800">
          {[4, 12, 24, 18, 8, 28, 14, 20, 6, 16, 22, 10].map((height, i) => (
            <div
              key={i}
              className={`w-1 rounded-full transition-all duration-200 ${
                isRecording ? "bg-cyan-400 wave-bar" : "bg-slate-700 h-2"
              }`}
              style={{
                height: isRecording ? `${height}px` : "6px",
                animationDelay: `${i * 0.1}s`,
              }}
            />
          ))}
        </div>
      </div>

      {/* Error / Warning Alert */}
      {errorMessage && (
        <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {!browserSupported && (
        <div className="mb-4 p-3 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Speech recognition works best in Chrome/Edge. You can type in the box below or test using sample prompts.
          </span>
        </div>
      )}

      {/* Editable Live Transcript Field */}
      <div className="relative mb-4">
        <textarea
          rows={4}
          value={transcript}
          onChange={(e) => {
            const val = e.target.value;
            committedTextRef.current = val;
            setFinalTranscript(val);
            setInterimTranscript("");
          }}
          placeholder={
            isRecording
              ? isPaused
                ? "Dictation paused. Click Resume or edit text..."
                : "Listening to your voice... (speak clearly into your microphone)"
              : "Your spoken idea will transcribe here in real-time. You can also edit or type directly..."
          }
          className="w-full bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all resize-none"
        />
        {interimTranscript && (
          <div className="mt-1.5 text-[11px] font-mono text-cyan-300/80 italic px-1">
            Live: {interimTranscript}
          </div>
        )}
        {transcript && (
          <div className="absolute bottom-3 right-3 text-xs text-slate-500">
            {transcript.trim().split(/\s+/).length} words
          </div>
        )}
      </div>

      {/* Quick Sample Prompts */}
      <div className="mb-4">
        <div className="text-xs text-slate-400 mb-2 flex items-center gap-1.5 font-medium">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          Or select an example project prompt:
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              loadDemoTranscript(
                "Build an autonomous solar-powered smart agriculture IoT system that monitors soil moisture, temperature, and nitrogen levels. It should predict irrigation scheduling with weather forecasts and trigger solenoid valves automatically."
              )
            }
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-slate-300 transition-all text-left"
          >
            🌱 Smart Agriculture IoT
          </button>
          <button
            type="button"
            onClick={() =>
              loadDemoTranscript(
                "Design a clinical AI patient monitoring system that analyzes live 12-lead ECG signals on wearable devices, detects arrhythmia events under 200 milliseconds, and alerts emergency doctors with HIPAA-compliant audit logs."
              )
            }
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-violet-500/40 text-slate-300 transition-all text-left"
          >
            🩺 AI Cardiac Telemetry
          </button>
          <button
            type="button"
            onClick={() =>
              loadDemoTranscript(
                "Create a high-frequency fintech payment gateway that coordinates multi-currency settlements, detects fraudulent transactions using graph neural networks, and dispatches webhooks to merchants with 99.99% uptime."
              )
            }
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 text-slate-300 transition-all text-left"
          >
            💳 FinTech Payment Rails
          </button>
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
        <div className="flex items-center gap-2">
          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-sm font-medium transition-all"
            >
              <Mic className="w-4 h-4" />
              Start Recording
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={isPaused ? resumeRecording : pauseRecording}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-sm font-medium transition-all"
              >
                {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                {isPaused ? "Resume" : "Pause"}
              </button>
              <button
                type="button"
                onClick={stopRecording}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/50 text-sm font-medium transition-all ${!isPaused ? "animate-pulse" : ""}`}
              >
                <MicOff className="w-4 h-4" />
                Stop
              </button>
            </>
          )}

          {transcript && (
            <button
              type="button"
              onClick={clearTranscript}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 text-sm transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={!transcript.trim()}
          onClick={() => onTranscriptReady(transcript)}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm transition-all shadow-lg ${
            transcript.trim()
              ? "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-cyan-500/20 hover:shadow-cyan-500/40"
              : "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50"
          }`}
        >
          Use This Description
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
