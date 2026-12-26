import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import type { PrototypeSceneSpec } from "../lib/prototype/sceneSpec";
import {
  evaluateDemoTimelineAtSecond,
  WORKFLOW_STAGES,
} from "../lib/prototype/simulationEngine";

export interface AgriFlowDemoProps {
  sceneSpec: PrototypeSceneSpec;
}

function RemotionFarm3D({
  sceneSpec,
  sec,
  cameraPos,
  cameraTarget,
}: {
  sceneSpec: PrototypeSceneSpec;
  sec: number;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}) {
  const sim = useMemo(() => evaluateDemoTimelineAtSecond(sceneSpec.simulationConfig, sec), [sceneSpec.simulationConfig, sec]);

  return (
    <>
      <perspectiveCamera position={cameraPos} fov={45} near={0.1} far={200} />
      <color attach="background" args={[sceneSpec.environment.skyColor]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[18, 26, 16]} intensity={1.7} />
      <pointLight position={[0, 8, 0]} intensity={0.6} color="#38bdf8" />

      {/* Grounded Soil & Crop Rows */}
      <mesh position={[0, -0.45, 0]}>
        <boxGeometry args={[28, 0.8, 22]} />
        <meshStandardMaterial color="#3b2716" roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.02, 0]}>
        <boxGeometry args={[27.8, 0.08, 21.8]} />
        <meshStandardMaterial color={sim.soilMoisturePct > 35 ? "#2e2418" : "#4a3822"} roughness={0.92} />
      </mesh>
      {[-4.5, -1.5, 1.5, 4.5].map((rz, idx) => (
        <group key={idx} position={[2.8, 0, rz]}>
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[10.5, 0.24, 1.4]} />
            <meshStandardMaterial color="#3a2818" />
          </mesh>
          <mesh position={[0, 0.27, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.045, 0.045, 10.6, 10]} />
            <meshStandardMaterial
              color={sim.waterFlowActive ? "#0ea5e9" : "#1e293b"}
              emissive={sim.waterFlowActive ? "#0284c7" : "#000000"}
            />
          </mesh>
          {[-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map((cx, pIdx) => (
            <mesh key={pIdx} position={[cx, 0.58, 0]}>
              <dodecahedronGeometry args={[0.32, 1]} />
              <meshStandardMaterial color={sim.soilMoisturePct < 30 ? "#65a30d" : "#22c55e"} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Connections */}
      {sceneSpec.connections.map((conn, cIdx) => {
        const pts = conn.path.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
        const curve = new THREE.CatmullRomCurve3(pts);
        const isPipe = conn.kind === "pipe";
        const active = isPipe ? sim.waterFlowActive : true;
        const u = (sec * 0.45 + cIdx * 0.17) % 1;
        const pulsePos = curve.getPointAt(u);
        return (
          <group key={conn.id}>
            <mesh>
              <tubeGeometry args={[curve, 20, isPipe ? 0.08 : 0.03, 8, false]} />
              <meshStandardMaterial
                color={conn.color}
                emissive={isPipe && sim.waterFlowActive ? "#0284c7" : conn.color}
                emissiveIntensity={isPipe ? (sim.waterFlowActive ? 0.7 : 0.1) : 0.35}
              />
            </mesh>
            {active && (
              <mesh position={[pulsePos.x, pulsePos.y, pulsePos.z]}>
                <sphereGeometry args={[isPipe ? 0.15 : 0.1, 10, 10]} />
                <meshStandardMaterial
                  color={isPipe ? "#38bdf8" : "#fde047"}
                  emissive={isPipe ? "#0ea5e9" : "#eab308"}
                  emissiveIntensity={1.5}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Hardware Components */}
      {sceneSpec.components.map((comp) => {
        const isValve = comp.category === "valve";
        const isPump = comp.category === "pump";
        const isTank = comp.category === "tank";
        return (
          <group key={comp.id} position={comp.position} rotation={comp.rotation}>
            {isTank ? (
              <group>
                <mesh position={[0, 2.2, 0]}>
                  <cylinderGeometry args={[1.35, 1.35, 2.5, 20]} />
                  <meshStandardMaterial color="#1e3a8a" transparent opacity={0.45} />
                </mesh>
                <mesh position={[0, 1.1 + (2.2 * sim.waterTankLevelPct) / 200, 0]}>
                  <cylinderGeometry args={[1.25, 1.25, Math.max(0.2, (2.2 * sim.waterTankLevelPct) / 100), 20]} />
                  <meshStandardMaterial color="#0ea5e9" />
                </mesh>
              </group>
            ) : (
              <mesh position={[0, comp.dimensionsM.h / 2, 0]}>
                <boxGeometry args={[comp.dimensionsM.w, comp.dimensionsM.h, comp.dimensionsM.d]} />
                <meshStandardMaterial
                  color={
                    isValve
                      ? sim.valveOpen
                        ? "#10b981"
                        : "#ef4444"
                      : isPump
                      ? sim.pumpActive
                        ? "#0284c7"
                        : "#334155"
                      : comp.material.color
                  }
                  roughness={comp.material.roughness}
                  metalness={comp.material.metalness}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Simple lookAt helper */}
      <primitive
        object={useMemo(() => new THREE.Object3D(), [])}
        ref={(obj: THREE.Object3D | null) => {
          if (obj && (obj as any).parent?.parent) {
            // camera lookAt handled via ThreeCanvas camera prop in wrapper
          }
        }}
      />
    </>
  );
}

export const AgriFlowDemo: React.FC<AgriFlowDemoProps> = ({ sceneSpec }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sec = frame / fps;

  const scenes = sceneSpec.videoConfig.scenes;
  const currentSceneIdx = Math.max(
    0,
    scenes.findIndex((s) => sec >= s.startSec && sec < s.startSec + s.durationSec)
  );
  const activeScene = scenes[currentSceneIdx] || scenes[0];
  const nextScene = scenes[Math.min(scenes.length - 1, currentSceneIdx + 1)] || activeScene;

  const localProgress = Math.min(
    1,
    Math.max(0, (sec - activeScene.startSec) / Math.max(1, activeScene.durationSec))
  );

  const camPos: [number, number, number] = [
    interpolate(localProgress, [0, 1], [activeScene.cameraPos[0], nextScene.cameraPos[0]]),
    interpolate(localProgress, [0, 1], [activeScene.cameraPos[1], nextScene.cameraPos[1]]),
    interpolate(localProgress, [0, 1], [activeScene.cameraPos[2], nextScene.cameraPos[2]]),
  ];
  const camTarget: [number, number, number] = [
    interpolate(localProgress, [0, 1], [activeScene.cameraTarget[0], nextScene.cameraTarget[0]]),
    interpolate(localProgress, [0, 1], [activeScene.cameraTarget[1], nextScene.cameraTarget[1]]),
    interpolate(localProgress, [0, 1], [activeScene.cameraTarget[2], nextScene.cameraTarget[2]]),
  ];

  const sim = useMemo(() => evaluateDemoTimelineAtSecond(sceneSpec.simulationConfig, sec), [sceneSpec.simulationConfig, sec]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#040814", fontFamily: "Inter, system-ui, sans-serif" }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: camPos, fov: 45 }}
        onCreated={({ camera }) => {
          camera.lookAt(camTarget[0], camTarget[1], camTarget[2]);
        }}
      >
        <RemotionFarm3D sceneSpec={sceneSpec} sec={sec} cameraPos={camPos} cameraTarget={camTarget} />
      </ThreeCanvas>

      {/* Top Engineering Header Overlay */}
      <div
        style={{
          position: "absolute",
          top: 28,
          left: 32,
          right: 32,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <div
          style={{
            background: "rgba(2, 6, 23, 0.85)",
            border: "1px solid rgba(34, 211, 238, 0.45)",
            borderRadius: 14,
            padding: "14px 20px",
            color: "#f8fafc",
            maxWidth: 720,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 700, color: "#22d3ee", letterSpacing: 1.5, textTransform: "uppercase" }}>
            {sceneSpec.title} · SIMULATED TECHNICAL DEMO
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{activeScene.title}</div>
          <div style={{ fontSize: 16, color: "#cbd5e1", marginTop: 4 }}>{activeScene.caption}</div>
        </div>

        {/* Live Telemetry HUD */}
        <div
          style={{
            background: "rgba(2, 6, 23, 0.88)",
            border: "1px solid rgba(56, 189, 248, 0.35)",
            borderRadius: 14,
            padding: "14px 20px",
            color: "#e2e8f0",
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(120px, 1fr))",
            gap: 12,
            fontSize: 14,
          }}
        >
          <div>
            <div style={{ color: "#94a3b8", fontSize: 11 }}>SOIL MOISTURE</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: sim.soilMoisturePct < sim.moistureThresholdPct ? "#f59e0b" : "#34d399" }}>
              {sim.soilMoisturePct.toFixed(1)}%
            </div>
          </div>
          <div>
            <div style={{ color: "#94a3b8", fontSize: 11 }}>WATER TANK</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#38bdf8" }}>
              {sim.waterTankLevelPct.toFixed(1)}%
            </div>
          </div>
          <div>
            <div style={{ color: "#94a3b8", fontSize: 11 }}>SOLENOID VALVE</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: sim.valveOpen ? "#34d399" : "#f87171" }}>
              {sim.valveOpen ? "OPEN" : "CLOSED"}
            </div>
          </div>
          <div>
            <div style={{ color: "#94a3b8", fontSize: 11 }}>WATER PUMP</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: sim.pumpActive ? "#38bdf8" : "#94a3b8" }}>
              {sim.pumpActive ? `ON (${sim.flowRateLpm} L/m)` : "STANDBY"}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Workflow Stage Bar */}
      <div
        style={{
          position: "absolute",
          bottom: 24,
          left: 32,
          right: 32,
          background: "rgba(2, 6, 23, 0.85)",
          border: "1px solid rgba(51, 65, 85, 0.9)",
          borderRadius: 12,
          padding: "10px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          color: "#94a3b8",
          fontSize: 12,
        }}
      >
        <span>
          Active Stage:{" "}
          <strong style={{ color: "#22d3ee" }}>
            {WORKFLOW_STAGES[sim.activeWorkflowStage] || WORKFLOW_STAGES[0]}
          </strong>
        </span>
        <span>
          t = {sec.toFixed(1)}s / {sceneSpec.videoConfig.durationSec}s · Mode: {sim.mode.toUpperCase()}
        </span>
      </div>
    </AbsoluteFill>
  );
};
