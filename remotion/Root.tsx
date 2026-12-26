import React from "react";
import { Composition } from "remotion";
import { AgriFlowDemo, AgriFlowDemoProps } from "./AgriFlowDemo";
import { buildPrototypeSceneSpec } from "../lib/prototype/sceneSpec";
import { synthesizeBlueprint } from "../lib/ai/synthesizer";

const defaultBp = synthesizeBlueprint(
  "default-agriflow",
  "AgriFlow Autonomous Irrigation",
  "ESP32 sensor network, LoRaWAN gateway, MQTT broker, soil moisture sensors, automated irrigation valves, weather intelligence, TimescaleDB",
  "Smart Agriculture",
  "Production / Balanced"
);

const defaultSceneSpec = buildPrototypeSceneSpec({
  projectId: "default-agriflow",
  blueprintVersionId: "v1",
  title: "AgriFlow Autonomous Irrigation",
  domain: "Smart Agriculture",
  blueprint: defaultBp,
});

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="AgriFlowDemo"
      component={AgriFlowDemo as unknown as React.FC<Record<string, unknown>>}
      durationInFrames={defaultSceneSpec.videoConfig.durationSec * defaultSceneSpec.videoConfig.fps}
      fps={defaultSceneSpec.videoConfig.fps}
      width={1920}
      height={1080}
      defaultProps={{ sceneSpec: defaultSceneSpec } satisfies AgriFlowDemoProps}
    />
  );
};
