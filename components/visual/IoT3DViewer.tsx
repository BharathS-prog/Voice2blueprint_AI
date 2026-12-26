"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { IoTPrototypeModelSpec, HardwareComponentSpec } from "@/lib/types/blueprint";
import { Cpu, Radio, Zap, Activity, Info, RotateCcw } from "lucide-react";

interface IoT3DViewerProps {
  model: IoTPrototypeModelSpec;
}

export default function IoT3DViewer({ model }: IoT3DViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedComp, setSelectedComp] = useState<HardwareComponentSpec | null>(model.components[0] || null);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth || 700;
    const height = 440;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(model.visualConfig?.backgroundColor || "#060c18");

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 90, 110);
    camera.lookAt(0, 10, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      container.appendChild(renderer.domElement);
    } catch {
      return;
    }

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);
    const sunLight = new THREE.DirectionalLight(model.visualConfig?.accentColor || 0x00f0ff, 1.2);
    sunLight.position.set(40, 70, 30);
    scene.add(sunLight);

    // Enclosure Base
    const enc = model.enclosure;
    const baseGeo = new THREE.BoxGeometry(enc.widthMm, 12, enc.depthMm);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = 6;
    scene.add(baseMesh);

    // Green PCB Substrate
    const pcbGeo = new THREE.BoxGeometry(enc.widthMm - 14, 2, enc.depthMm - 14);
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.3 });
    const pcbMesh = new THREE.Mesh(pcbGeo, pcbMat);
    pcbMesh.position.y = 13;
    scene.add(pcbMesh);

    // Transparent Top Enclosure Lid Wireframe
    const lidGeo = new THREE.BoxGeometry(enc.widthMm, enc.heightMm, enc.depthMm);
    const lidMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.15, wireframe: true });
    const lidMesh = new THREE.Mesh(lidGeo, lidMat);
    lidMesh.position.y = enc.heightMm / 2 + 12;
    scene.add(lidMesh);

    // Hardware Components
    const compMeshes: { mesh: THREE.Mesh; comp: HardwareComponentSpec }[] = [];
    model.components.forEach((c) => {
      const cGeo = new THREE.BoxGeometry(22, 10, 18);
      const cMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(c.color || "#0284c7"), metalness: 0.4 });
      const cMesh = new THREE.Mesh(cGeo, cMat);

      // Centered coordinate mapping
      cMesh.position.set(c.xMm - enc.widthMm / 2 + 15, 19, c.zMm - enc.depthMm / 2 + 15);
      scene.add(cMesh);
      compMeshes.push({ mesh: cMesh, comp: c });
    });

    // Wire traces (Glowing colored tubes)
    model.wiringDiagram.forEach((w) => {
      const points = [
        new THREE.Vector3(-20, 15, -10),
        new THREE.Vector3(0, 17, 0),
        new THREE.Vector3(25, 15, 15),
      ];
      const curve = new THREE.CatmullRomCurve3(points);
      const tubeGeo = new THREE.TubeGeometry(curve, 20, 0.8, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(w.wireColor || "#00f0ff") });
      const wireMesh = new THREE.Mesh(tubeGeo, tubeMat);
      scene.add(wireMesh);
    });

    // Simple Orbit
    let angle = 0;
    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      angle += 0.006;
      camera.position.x = 120 * Math.sin(angle);
      camera.position.z = 120 * Math.cos(angle);
      camera.lookAt(0, 15, 0);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [model]);

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                3D HARDWARE ENCLOSURE & SENSORS
              </span>
            </div>
            <h3 className="text-lg font-bold text-white">Interactive Hardware Layout</h3>
          </div>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
            {model.enclosure.material} • {model.enclosure.ipRating}
          </span>
        </div>

        {/* 3D Viewport */}
        <div ref={mountRef} className="w-full h-[440px] rounded-2xl overflow-hidden bg-[#060c18] border border-slate-800" />
      </div>

      {/* Component & Pinout Catalog */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            Hardware Components
          </h4>
          <div className="space-y-3">
            {model.components.map((c) => (
              <div
                key={c.id}
                onClick={() => setSelectedComp(c)}
                className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                  selectedComp?.id === c.id
                    ? "bg-cyan-500/10 border-cyan-500/40 text-white"
                    : "bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold">{c.name}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                    {c.type}
                  </span>
                </div>
                <p className="text-slate-400 text-[11px] mb-2">{c.description}</p>
                <div className="flex flex-wrap gap-1">
                  {c.pinConnections.map((pin, pIdx) => (
                    <span key={pIdx} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-slate-400">
                      {pin}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Simulated Telemetry Stream */}
        <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            Live Simulated Telemetry Stream
          </h4>
          <div className="space-y-4">
            {model.telemetryStreamDemo.map((t, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{t.sensor}</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {t.simulatedValues[t.simulatedValues.length - 1]} {t.unit}
                  </span>
                </div>
                {/* Visual bar chart wave */}
                <div className="flex items-end gap-1 h-12 pt-2">
                  {t.simulatedValues.map((v, vIdx) => (
                    <div
                      key={vIdx}
                      className="flex-1 bg-cyan-500/40 hover:bg-cyan-400 rounded-t transition-all"
                      style={{ height: `${Math.min(100, Math.max(15, (v / Math.max(...t.simulatedValues)) * 100))}%` }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

