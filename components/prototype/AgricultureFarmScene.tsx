"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Environment, Html, useGLTF } from "@react-three/drei";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import type { PrototypeSceneSpec, PrototypeComponentSpec } from "@/lib/prototype/sceneSpec";
import type { SimulationState } from "@/lib/prototype/simulationEngine";
import type { ComponentAssetStatus } from "@/lib/prototype/tripoService";

interface AgricultureFarmSceneProps {
  sceneSpec: PrototypeSceneSpec;
  simulation: SimulationState;
  componentAssets: Record<string, ComponentAssetStatus>;
  selectedComponentId: string | null;
  onSelectComponent: (comp: PrototypeComponentSpec | null) => void;
  resetCameraTrigger: number;
  exportGlbTrigger: number;
  onGlbExported?: (blob: Blob) => void;
}

class GlbLoadBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function TripoGlbMesh({ url, scale }: { url: string; scale: [number, number, number] }) {
  const gltf = useGLTF(url);
  const cloned = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  return <primitive object={cloned} scale={scale} />;
}

/**
 * Detailed multi-part procedural engineering assemblies used when Tripo GLB is not present.
 */
function ProceduralEquipmentMesh({
  comp,
  simulation,
}: {
  comp: PrototypeComponentSpec;
  simulation: SimulationState;
}) {
  const spinRef = useRef<THREE.Group>(null);
  const valveHandleRef = useRef<THREE.Mesh>(null);
  const pulseRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (comp.category === "pump" && spinRef.current && simulation.pumpActive) {
      spinRef.current.rotation.z += delta * 10;
    }
    if (comp.category === "weather" && spinRef.current) {
      spinRef.current.rotation.y += delta * (simulation.weather === "rainy" ? 5 : 2);
    }
    if (comp.category === "valve" && valveHandleRef.current) {
      const targetRot = simulation.valveOpen ? Math.PI / 2 : 0;
      valveHandleRef.current.rotation.y = THREE.MathUtils.lerp(
        valveHandleRef.current.rotation.y,
        targetRot,
        0.15
      );
    }
    if (pulseRef.current) {
      const t = performance.now() * 0.004;
      const s = 1 + Math.sin(t) * 0.15;
      pulseRef.current.scale.set(s, s, s);
    }
  });

  switch (comp.category) {
    case "tank": {
      const fillRatio = Math.max(0.05, simulation.waterTankLevelPct / 100);
      const waterH = 2.4 * fillRatio;
      return (
        <group>
          {/* Steel support legs */}
          {[
            [-0.9, 0.6, -0.9],
            [0.9, 0.6, -0.9],
            [-0.9, 0.6, 0.9],
            [0.9, 0.6, 0.9],
          ].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]} castShadow>
              <cylinderGeometry args={[0.1, 0.12, 1.2, 12]} />
              <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
          {/* Tank outer shell (semi-transparent to show water level) */}
          <mesh position={[0, 2.4, 0]} castShadow>
            <cylinderGeometry args={[1.35, 1.35, 2.5, 24]} />
            <meshStandardMaterial color="#1e3a8a" roughness={0.35} metalness={0.4} transparent opacity={0.45} />
          </mesh>
          {/* Dynamic Water Level inside tank */}
          <mesh position={[0, 1.2 + waterH / 2, 0]}>
            <cylinderGeometry args={[1.25, 1.25, waterH, 24]} />
            <meshStandardMaterial color="#0ea5e9" roughness={0.15} metalness={0.2} transparent opacity={0.85} />
          </mesh>
          {/* Tank dome cap */}
          <mesh position={[0, 3.8, 0]} castShadow>
            <coneGeometry args={[1.4, 0.5, 24]} />
            <meshStandardMaterial color="#1e40af" roughness={0.4} metalness={0.5} />
          </mesh>
        </group>
      );
    }

    case "pump":
      return (
        <group>
          <mesh position={[0, 0.12, 0]} castShadow>
            <boxGeometry args={[1.5, 0.24, 1.0]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[-0.2, 0.58, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.9, 20]} />
            <meshStandardMaterial color={simulation.pumpActive ? "#0284c7" : "#1e293b"} metalness={0.65} roughness={0.3} />
          </mesh>
          <group ref={spinRef} position={[0.45, 0.58, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.44, 0.44, 0.32, 16]} />
              <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.08, 0.7, 0.14]} />
              <meshStandardMaterial color="#38bdf8" emissive={simulation.pumpActive ? "#0ea5e9" : "#000000"} />
            </mesh>
          </group>
        </group>
      );

    case "valve":
      return (
        <group>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 0.9, 16]} />
            <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[0.4, 0.35, 0.4]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh ref={valveHandleRef} position={[0, 0.62, 0]} castShadow>
            <boxGeometry args={[0.65, 0.08, 0.14]} />
            <meshStandardMaterial
              color={simulation.valveOpen ? "#10b981" : "#ef4444"}
              emissive={simulation.valveOpen ? "#059669" : "#7f1d1d"}
              emissiveIntensity={0.6}
            />
          </mesh>
        </group>
      );

    case "controller":
      return (
        <group>
          {/* Steel mounting post */}
          <mesh position={[0, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 1.3, 12]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* IP67 Enclosure */}
          <mesh position={[0, 1.25, 0]} castShadow>
            <boxGeometry args={[0.8, 0.9, 0.45]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.35} />
          </mesh>
          {/* Tilted Solar Panel */}
          <mesh position={[0, 1.9, -0.1]} rotation={[-0.45, 0, 0]} castShadow>
            <boxGeometry args={[1.1, 0.06, 0.85]} />
            <meshStandardMaterial color="#1d4ed8" metalness={0.7} roughness={0.15} />
          </mesh>
          {/* LoRa Antenna */}
          <mesh position={[0.32, 2.0, 0.15]} castShadow>
            <cylinderGeometry args={[0.025, 0.035, 0.6, 8]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          {/* Status LED */}
          <mesh ref={pulseRef} position={[0, 1.35, 0.24]}>
            <sphereGeometry args={[0.07, 12, 12]} />
            <meshStandardMaterial
              color={simulation.esp32Online ? "#22d3ee" : "#ef4444"}
              emissive={simulation.esp32Online ? "#06b6d4" : "#991b1b"}
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      );

    case "sensor":
      return (
        <group>
          {/* Dual metallic probes in soil */}
          <mesh position={[-0.08, 0.15, 0]}>
            <cylinderGeometry args={[0.025, 0.015, 0.4, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0.08, 0.15, 0]}>
            <cylinderGeometry args={[0.025, 0.015, 0.4, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Waterproof orange sensor head */}
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.14, 0.28, 16]} />
            <meshStandardMaterial color="#f97316" roughness={0.35} />
          </mesh>
          <mesh ref={pulseRef} position={[0, 0.65, 0]}>
            <sphereGeometry args={[0.06, 10, 10]} />
            <meshStandardMaterial
              color={simulation.soilMoisturePct < simulation.moistureThresholdPct ? "#f59e0b" : "#10b981"}
              emissive={simulation.soilMoisturePct < simulation.moistureThresholdPct ? "#d97706" : "#059669"}
              emissiveIntensity={1}
            />
          </mesh>
        </group>
      );

    case "weather":
      return (
        <group>
          <mesh position={[0, 1.5, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 3.0, 12]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 2.3, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.45, 16]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
          <group ref={spinRef} position={[0, 3.1, 0]}>
            <mesh>
              <boxGeometry args={[0.9, 0.04, 0.06]} />
              <meshStandardMaterial color="#0284c7" metalness={0.7} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.06, 0.04, 0.9]} />
              <meshStandardMaterial color="#0284c7" metalness={0.7} />
            </mesh>
          </group>
        </group>
      );

    case "gateway":
      return (
        <group>
          <mesh position={[0, 1.9, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.13, 3.8, 12]} />
            <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 2.7, 0.18]} castShadow>
            <boxGeometry args={[0.65, 0.85, 0.35]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
          </mesh>
          <mesh position={[0, 4.1, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.05, 1.1, 12]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.25} />
          </mesh>
          <mesh ref={pulseRef} position={[0, 4.7, 0]}>
            <sphereGeometry args={[0.1, 14, 14]} />
            <meshStandardMaterial
              color={simulation.mqttConnected ? "#22d3ee" : "#ef4444"}
              emissive={simulation.mqttConnected ? "#06b6d4" : "#991b1b"}
              emissiveIntensity={1.5}
            />
          </mesh>
        </group>
      );

    default:
      return (
        <mesh position={[0, comp.dimensionsM.h / 2, 0]} castShadow>
          <boxGeometry args={[comp.dimensionsM.w, comp.dimensionsM.h, comp.dimensionsM.d]} />
          <meshStandardMaterial color={comp.material.color} roughness={comp.material.roughness} metalness={comp.material.metalness} />
        </mesh>
      );
  }
}

function FarmTerrainAndCrops({ simulation }: { simulation: SimulationState }) {
  const rowZPositions = [-4.5, -1.5, 1.5, 4.5];
  return (
    <group name="FarmEnvironment">
      {/* Subsoil Cross-Section Base */}
      <mesh position={[0, -0.45, 0]} receiveShadow>
        <boxGeometry args={[28, 0.8, 22]} />
        <meshStandardMaterial color="#3b2716" roughness={0.95} />
      </mesh>
      {/* Topsoil Field Surface */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[27.8, 0.08, 21.8]} />
        <meshStandardMaterial
          color={simulation.soilMoisturePct > 45 ? "#2e2418" : "#4a3822"}
          roughness={0.92}
        />
      </mesh>
      {/* Service Pathway */}
      <mesh position={[-7, 0.03, 0]} receiveShadow>
        <boxGeometry args={[3.5, 0.05, 20]} />
        <meshStandardMaterial color="#475569" roughness={0.85} />
      </mesh>

      {/* 4 Raised Crop Rows with Leafy Plants & Drip Lines */}
      {rowZPositions.map((rz, rIdx) => (
        <group key={rIdx} position={[2.8, 0, rz]}>
          {/* Raised soil bed */}
          <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
            <boxGeometry args={[10.5, 0.24, 1.4]} />
            <meshStandardMaterial color="#3a2818" roughness={0.95} />
          </mesh>
          {/* Drip Lateral Pipe along the crop row */}
          <mesh position={[0, 0.27, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.045, 0.045, 10.6, 10]} />
            <meshStandardMaterial
              color={simulation.waterFlowActive ? "#0ea5e9" : "#1e293b"}
              emissive={simulation.waterFlowActive ? "#0284c7" : "#000000"}
              emissiveIntensity={0.4}
            />
          </mesh>
          {/* Crop Vegetation */}
          {[-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map((cx, pIdx) => (
            <group key={pIdx} position={[cx, 0.24, 0]}>
              <mesh position={[0, 0.28, 0]} castShadow>
                <cylinderGeometry args={[0.04, 0.06, 0.55, 8]} />
                <meshStandardMaterial color="#15803d" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.58, 0]} castShadow>
                <dodecahedronGeometry args={[0.32, 1]} />
                <meshStandardMaterial
                  color={simulation.soilMoisturePct < 25 ? "#65a30d" : "#22c55e"}
                  roughness={0.75}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

function AnimatedConnectionPaths({
  sceneSpec,
  simulation,
}: {
  sceneSpec: PrototypeSceneSpec;
  simulation: SimulationState;
}) {
  const dropletRefs = useRef<(THREE.Mesh | null)[]>([]);

  const curves = useMemo(() => {
    return sceneSpec.connections.map((conn) => {
      const pts = conn.path.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      return { conn, curve: new THREE.CatmullRomCurve3(pts) };
    });
  }, [sceneSpec.connections]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    curves.forEach(({ conn, curve }, idx) => {
      const mesh = dropletRefs.current[idx];
      if (!mesh) return;
      const isPipe = conn.kind === "pipe";
      const active = isPipe ? simulation.waterFlowActive : simulation.esp32Online;
      mesh.visible = active;
      if (active) {
        const u = (t * (isPipe ? 0.55 : 0.4) + idx * 0.17) % 1;
        const pos = curve.getPointAt(u);
        mesh.position.copy(pos);
      }
    });
  });

  return (
    <group name="ConnectionsAndFlow">
      {curves.map(({ conn, curve }, idx) => {
        const isPipe = conn.kind === "pipe";
        const tubeRadius = isPipe ? 0.08 : 0.03;
        return (
          <group key={conn.id}>
            <mesh>
              <tubeGeometry args={[curve, 24, tubeRadius, 8, false]} />
              <meshStandardMaterial
                color={conn.color}
                emissive={isPipe && simulation.waterFlowActive ? "#0284c7" : conn.color}
                emissiveIntensity={isPipe ? (simulation.waterFlowActive ? 0.7 : 0.1) : 0.35}
                transparent={!isPipe}
                opacity={isPipe ? 1 : 0.65}
              />
            </mesh>
            <mesh
              ref={(el) => {
                dropletRefs.current[idx] = el;
              }}
            >
              <sphereGeometry args={[isPipe ? 0.14 : 0.1, 10, 10]} />
              <meshStandardMaterial
                color={isPipe ? "#38bdf8" : "#fde047"}
                emissive={isPipe ? "#0ea5e9" : "#eab308"}
                emissiveIntensity={1.6}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function SceneController({
  sceneRefOut,
  resetCameraTrigger,
  exportGlbTrigger,
  onGlbExported,
}: {
  sceneRefOut: React.MutableRefObject<THREE.Group | null>;
  resetCameraTrigger: number;
  exportGlbTrigger: number;
  onGlbExported?: (blob: Blob) => void;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    if (resetCameraTrigger > 0) {
      camera.position.set(16, 13, 18);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 1, 0);
        controlsRef.current.update();
      }
    }
  }, [resetCameraTrigger, camera]);

  useEffect(() => {
    if (exportGlbTrigger > 0 && sceneRefOut.current && onGlbExported) {
      const exporter = new GLTFExporter();
      exporter.parse(
        sceneRefOut.current,
        (result) => {
          const blob =
            result instanceof ArrayBuffer
              ? new Blob([result], { type: "model/gltf-binary" })
              : new Blob([JSON.stringify(result)], { type: "application/json" });
          onGlbExported(blob);
        },
        (err) => console.error("GLB export error:", err),
        { binary: true }
      );
    }
  }, [exportGlbTrigger, sceneRefOut, onGlbExported]);

  return <OrbitControls ref={controlsRef} makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2.05} />;
}

export default function AgricultureFarmScene({
  sceneSpec,
  simulation,
  componentAssets,
  selectedComponentId,
  onSelectComponent,
  resetCameraTrigger,
  exportGlbTrigger,
  onGlbExported,
}: AgricultureFarmSceneProps) {
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [16, 13, 18], fov: 45 }}
      onPointerMissed={() => onSelectComponent(null)}
    >
      <color attach="background" args={[sceneSpec.environment.skyColor]} />
      <fog attach="fog" args={[sceneSpec.environment.skyColor, 25, 75]} />
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[18, 26, 16]}
        intensity={simulation.weather === "sunny" ? sceneSpec.environment.sunIntensity : 0.9}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <Environment preset="sunset" />

      <group ref={rootGroupRef} name="AgriFlowPrototypeRoot">
        <FarmTerrainAndCrops simulation={simulation} />
        <AnimatedConnectionPaths sceneSpec={sceneSpec} simulation={simulation} />

        {sceneSpec.components.map((comp) => {
          const asset = componentAssets[comp.id];
          const hasTripo = asset?.source === "tripo" && asset?.glbUrl;
          const isSelected = selectedComponentId === comp.id;
          const isHovered = hoveredId === comp.id;

          const fallbackMesh = <ProceduralEquipmentMesh comp={comp} simulation={simulation} />;

          return (
            <group
              key={comp.id}
              name={comp.id}
              position={comp.position}
              rotation={comp.rotation}
              onClick={(e) => {
                e.stopPropagation();
                onSelectComponent(comp);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredId(comp.id);
              }}
              onPointerOut={() => setHoveredId(null)}
            >
              {hasTripo ? (
                <GlbLoadBoundary fallback={fallbackMesh}>
                  <Suspense fallback={fallbackMesh}>
                    <TripoGlbMesh url={asset.glbUrl!} scale={comp.scale} />
                  </Suspense>
                </GlbLoadBoundary>
              ) : (
                fallbackMesh
              )}

              {(isSelected || isHovered) && (
                <>
                  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
                    <ringGeometry args={[1.05, 1.25, 32]} />
                    <meshBasicMaterial color="#22d3ee" side={THREE.DoubleSide} />
                  </mesh>
                  <Html position={[0, comp.dimensionsM.h + 0.7, 0]} center distanceFactor={18}>
                    <div className="px-2.5 py-1 rounded-lg bg-slate-950/90 border border-cyan-400/60 text-[11px] font-mono text-cyan-200 whitespace-nowrap shadow-lg pointer-events-none">
                      {comp.name}
                    </div>
                  </Html>
                </>
              )}
            </group>
          );
        })}
      </group>

      <SceneController
        sceneRefOut={rootGroupRef}
        resetCameraTrigger={resetCameraTrigger}
        exportGlbTrigger={exportGlbTrigger}
        onGlbExported={onGlbExported}
      />
    </Canvas>
  );
}
