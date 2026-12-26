"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { IndustrialLayoutModelSpec, FacilityZoneSpec } from "@/lib/types/blueprint";
import { Factory, Truck, Package, Activity, ArrowRight } from "lucide-react";

interface Industrial3DViewerProps {
  model: IndustrialLayoutModelSpec;
}

export default function Industrial3DViewer({ model }: Industrial3DViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedZone, setSelectedZone] = useState<FacilityZoneSpec | null>(model.zones[0] || null);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth || 700;
    const height = 440;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(model.visualConfig?.backgroundColor || "#080e1a");

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(50, 75, 75);
    camera.lookAt(model.facilityDimensions.widthM / 2, 0, model.facilityDimensions.depthM / 2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      container.appendChild(renderer.domElement);
    } catch {
      return;
    }

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);
    const sunLight = new THREE.DirectionalLight(model.visualConfig?.accentColor || 0x00f0ff, 1.1);
    sunLight.position.set(40, 80, 50);
    scene.add(sunLight);

    // Floor Plate
    const floorGeo = new THREE.PlaneGeometry(model.facilityDimensions.widthM, model.facilityDimensions.depthM);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(model.facilityDimensions.widthM / 2, 0, model.facilityDimensions.depthM / 2);
    scene.add(floorMesh);

    // Facility Wall Perimeter Wireframe
    const wallGeo = new THREE.BoxGeometry(model.facilityDimensions.widthM, model.facilityDimensions.heightM, model.facilityDimensions.depthM);
    const wallMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.15 });
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.position.set(model.facilityDimensions.widthM / 2, model.facilityDimensions.heightM / 2, model.facilityDimensions.depthM / 2);
    scene.add(wallMesh);

    // Render Zones
    model.zones.forEach((z) => {
      const zGeo = new THREE.BoxGeometry(z.widthM - 1, 4, z.depthM - 1);
      const zMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(z.color || "#0284c7"), transparent: true, opacity: 0.7 });
      const zMesh = new THREE.Mesh(zGeo, zMat);
      zMesh.position.set(z.xM + z.widthM / 2, 2, z.zM + z.depthM / 2);
      scene.add(zMesh);

      // Outline wireframe
      const edge = new THREE.EdgesGeometry(zGeo);
      const edgeMat = new THREE.LineBasicMaterial({ color: 0x00f0ff });
      const line = new THREE.LineSegments(edge, edgeMat);
      line.position.copy(zMesh.position);
      scene.add(line);
    });

    let angle = 0;
    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      angle += 0.004;
      camera.position.x = model.facilityDimensions.widthM / 2 + 65 * Math.sin(angle);
      camera.position.z = model.facilityDimensions.depthM / 2 + 65 * Math.cos(angle);
      camera.lookAt(model.facilityDimensions.widthM / 2, 2, model.facilityDimensions.depthM / 2);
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
              <Factory className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                3D INDUSTRIAL PLANT LAYOUT
              </span>
            </div>
            <h3 className="text-lg font-bold text-white">Facility Spatial Planning & Zones</h3>
          </div>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
            {model.facilityDimensions.widthM}m × {model.facilityDimensions.depthM}m ({model.facilityDimensions.widthM * model.facilityDimensions.depthM} m²)
          </span>
        </div>

        <div ref={mountRef} className="w-full h-[440px] rounded-2xl overflow-hidden bg-[#080e1a] border border-slate-800" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
          <h4 className="text-sm font-bold text-white">Production Zones & Stations</h4>
          <div className="space-y-3">
            {model.zones.map((z) => (
              <div
                key={z.id}
                onClick={() => setSelectedZone(z)}
                className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                  selectedZone?.id === z.id
                    ? "bg-cyan-500/10 border-cyan-500/40 text-white"
                    : "bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold">{z.name}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                    {z.widthM}m × {z.depthM}m ({z.widthM * z.depthM} m²)
                  </span>
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {z.equipment.map((eq, eIdx) => (
                    <span key={eIdx} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                      ⚙️ {eq}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-2xl glass-panel border border-slate-800 space-y-4">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Truck className="w-4 h-4 text-emerald-400" />
            Internal Logistics & Material Routing
          </h4>
          <ol className="space-y-3 text-xs text-slate-300 list-decimal list-inside">
            {model.logisticsWorkflow.map((step, sIdx) => (
              <li key={sIdx} className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 leading-relaxed">
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

