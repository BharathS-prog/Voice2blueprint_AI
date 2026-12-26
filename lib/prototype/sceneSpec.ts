import { z } from "zod";
import { CompleteBlueprint } from "../types/blueprint";

export const Vec3Schema = z.tuple([z.number(), z.number(), z.number()]);

export const PrototypeComponentSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.enum([
    "controller",
    "sensor",
    "gateway",
    "pump",
    "valve",
    "tank",
    "weather",
    "terrain",
    "crop_row",
    "pipe",
    "cloud_node",
  ]),
  blueprintComponentRef: z.string(),
  assetStrategy: z.enum(["tripo_glb", "procedural"]),
  tripoPrompt: z.string().optional(),
  position: Vec3Schema,
  rotation: Vec3Schema,
  scale: Vec3Schema,
  dimensionsM: z.object({ w: z.number(), h: z.number(), d: z.number() }),
  material: z.object({
    color: z.string(),
    roughness: z.number().min(0).max(1),
    metalness: z.number().min(0).max(1),
  }),
  description: z.string(),
  telemetryKey: z.string().optional(),
});

export const PrototypeConnectionSchema = z.object({
  id: z.string().min(1),
  fromId: z.string().min(1),
  toId: z.string().min(1),
  kind: z.enum(["pipe", "wireless_lorawan", "mqtt", "wired_gpio", "control_signal"]),
  color: z.string(),
  path: z.array(Vec3Schema).min(2),
});

export const SimulationConfigSchema = z.object({
  mode: z.enum(["auto", "manual"]),
  soilMoisturePct: z.number().min(0).max(100),
  temperatureC: z.number().min(-10).max(60),
  humidityPct: z.number().min(0).max(100),
  weather: z.enum(["sunny", "cloudy", "rainy"]),
  moistureThresholdPct: z.number().min(5).max(95),
  waterTankLevelPct: z.number().min(0).max(100),
});

export const PrototypeSceneSpecSchema = z.object({
  projectId: z.string().min(1),
  blueprintVersionId: z.string().min(1),
  domain: z.string().min(1),
  projectType: z.enum([
    "smart_agriculture",
    "healthcare",
    "fintech",
    "ai_ml",
    "web_cloud",
    "iot",
  ]),
  title: z.string().min(1),
  sceneDimensions: z.object({ widthM: z.number(), depthM: z.number(), heightM: z.number() }),
  environment: z.object({
    skyColor: z.string(),
    groundColor: z.string(),
    fogDensity: z.number(),
    sunIntensity: z.number(),
  }),
  components: z.array(PrototypeComponentSchema).min(3),
  connections: z.array(PrototypeConnectionSchema).min(1),
  annotations: z.array(
    z.object({
      id: z.string(),
      targetId: z.string(),
      label: z.string(),
      offset: Vec3Schema,
    })
  ),
  animations: z.array(
    z.object({
      id: z.string(),
      targetId: z.string(),
      type: z.enum(["water_flow", "pulse_signal", "pump_spin", "valve_rotate"]),
      triggerWhen: z.string(),
    })
  ),
  simulationConfig: SimulationConfigSchema,
  videoConfig: z.object({
    fps: z.number(),
    durationSec: z.number(),
    scenes: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        caption: z.string(),
        startSec: z.number(),
        durationSec: z.number(),
        cameraPos: Vec3Schema,
        cameraTarget: Vec3Schema,
      })
    ),
  }),
});

export type PrototypeSceneSpec = z.infer<typeof PrototypeSceneSpecSchema>;
export type PrototypeComponentSpec = z.infer<typeof PrototypeComponentSchema>;
export type PrototypeConnectionSpec = z.infer<typeof PrototypeConnectionSchema>;
export type SimulationConfigSpec = z.infer<typeof SimulationConfigSchema>;

function classifyDomain(domain: string): PrototypeSceneSpec["projectType"] {
  const d = domain.toLowerCase();
  if (d.includes("agri") || d.includes("environment")) return "smart_agriculture";
  if (d.includes("health") || d.includes("biotech")) return "healthcare";
  if (d.includes("fintech") || d.includes("blockchain")) return "fintech";
  if (d.includes("artificial intelligence") || d.includes("ml")) return "ai_ml";
  if (d.includes("iot") || d.includes("embedded")) return "iot";
  return "web_cloud";
}

export function buildPrototypeSceneSpec(params: {
  projectId: string;
  blueprintVersionId: string;
  title: string;
  domain: string;
  blueprint: CompleteBlueprint;
}): PrototypeSceneSpec {
  const { projectId, blueprintVersionId, title, domain, blueprint } = params;
  const projectType = classifyDomain(domain);
  const archComps = blueprint.architecture?.components || [];
  const findRef = (keywords: string[], fallback: string) =>
    archComps.find((c) => keywords.some((k) => c.name.toLowerCase().includes(k)))?.name || fallback;

  if (projectType !== "smart_agriculture") {
    // Domain-aware scene scaffold for non-agriculture domains (Phase 2+ expansion)
    const components: PrototypeComponentSpec[] = archComps.slice(0, 5).map((c, idx) => ({
      id: c.id || `node_${idx + 1}`,
      name: c.name,
      category: idx === 0 ? "gateway" : "cloud_node",
      blueprintComponentRef: c.name,
      assetStrategy: "procedural",
      position: [(idx - 2) * 4, 1.2, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      dimensionsM: { w: 2.2, h: 1.8, d: 2.2 },
      material: { color: "#0ea5e9", roughness: 0.35, metalness: 0.5 },
      description: c.description,
    }));

    const spec: PrototypeSceneSpec = {
      projectId,
      blueprintVersionId,
      domain,
      projectType,
      title,
      sceneDimensions: { widthM: 28, depthM: 20, heightM: 10 },
      environment: { skyColor: "#050b18", groundColor: "#0f172a", fogDensity: 0.012, sunIntensity: 1.4 },
      components,
      connections: components.slice(0, -1).map((c, i) => ({
        id: `conn_${i}`,
        fromId: c.id,
        toId: components[i + 1].id,
        kind: "mqtt",
        color: "#38bdf8",
        path: [c.position, components[i + 1].position],
      })),
      annotations: components.map((c) => ({
        id: `ann_${c.id}`,
        targetId: c.id,
        label: c.name,
        offset: [0, 2.0, 0],
      })),
      animations: [],
      simulationConfig: {
        mode: "auto",
        soilMoisturePct: 50,
        temperatureC: 24,
        humidityPct: 55,
        weather: "sunny",
        moistureThresholdPct: 35,
        waterTankLevelPct: 80,
      },
      videoConfig: {
        fps: 30,
        durationSec: 45,
        scenes: [
          {
            id: "scene_1",
            title: `${title} System Overview`,
            caption: `Domain architecture for ${domain}`,
            startSec: 0,
            durationSec: 45,
            cameraPos: [0, 12, 18],
            cameraTarget: [0, 1, 0],
          },
        ],
      },
    };
    return PrototypeSceneSpecSchema.parse(spec);
  }

  // Smart Agriculture grounded 3D installation
  const components: PrototypeComponentSpec[] = [
    {
      id: "water_tank",
      name: "Elevated Water Storage Tank",
      category: "tank",
      blueprintComponentRef: findRef(["irrigation", "valve", "timescale"], "Water Supply Subsystem"),
      assetStrategy: "tripo_glb",
      tripoPrompt: "Industrial cylindrical agricultural water storage tank on steel support frame with level gauge, realistic PBR",
      position: [-10, 0, -7],
      rotation: [0, 0, 0],
      scale: [1.8, 1.8, 1.8],
      dimensionsM: { w: 3.2, h: 4.2, d: 3.2 },
      material: { color: "#1e3a8a", roughness: 0.4, metalness: 0.5 },
      description: "Primary 10,000L irrigation reservoir supplying pressurized water to the main header.",
      telemetryKey: "waterTankLevelPct",
    },
    {
      id: "water_pump",
      name: "Industrial Centrifugal Water Pump",
      category: "pump",
      blueprintComponentRef: findRef(["valve", "backend", "processor"], "Pump Actuation Unit"),
      assetStrategy: "tripo_glb",
      tripoPrompt: "Industrial centrifugal electric water pump with blue cast iron motor housing and brass flanges, realistic 3D",
      position: [-6.5, 0, -6.5],
      rotation: [0, Math.PI / 2, 0],
      scale: [1.3, 1.3, 1.3],
      dimensionsM: { w: 1.6, h: 1.3, d: 1.2 },
      material: { color: "#0284c7", roughness: 0.3, metalness: 0.75 },
      description: "Variable-flow agricultural booster pump activated by the irrigation controller.",
      telemetryKey: "pumpActive",
    },
    {
      id: "solenoid_valve",
      name: "Automated Solenoid Valve",
      category: "valve",
      blueprintComponentRef: findRef(["valve", "irrigation"], "Solenoid Valve Actuator"),
      assetStrategy: "tripo_glb",
      tripoPrompt: "Brass and black electric solenoid irrigation control valve with pipe threads, industrial 3D asset",
      position: [-3.2, 0.35, -4.5],
      rotation: [0, 0, 0],
      scale: [1.1, 1.1, 1.1],
      dimensionsM: { w: 0.9, h: 0.9, d: 0.9 },
      material: { color: "#d97706", roughness: 0.25, metalness: 0.85 },
      description: "24V motorized solenoid valve controlling flow into the drip lateral manifold.",
      telemetryKey: "valveOpen",
    },
    {
      id: "esp32_controller",
      name: "ESP32 Field Controller Enclosure",
      category: "controller",
      blueprintComponentRef: findRef(["esp32", "sensor", "edge"], "ESP32_Sensor"),
      assetStrategy: "tripo_glb",
      tripoPrompt: "Weatherproof IP67 grey industrial IoT enclosure box with solar panel mount, antenna, and cable glands",
      position: [-3.5, 0, 4.5],
      rotation: [0, 0.3, 0],
      scale: [1.15, 1.15, 1.15],
      dimensionsM: { w: 1.1, h: 1.5, d: 0.8 },
      material: { color: "#475569", roughness: 0.45, metalness: 0.4 },
      description: "Solar-powered ESP32-S3 node reading soil sensors, driving relay/valve control, and transmitting LoRaWAN packets.",
      telemetryKey: "esp32Online",
    },
    {
      id: "soil_sensor_1",
      name: "Soil Moisture Sensor (Zone A)",
      category: "sensor",
      blueprintComponentRef: findRef(["sensor", "esp32"], "ESP32_Sensor"),
      assetStrategy: "tripo_glb",
      tripoPrompt: "Capacitive agricultural soil moisture probe sensor with waterproof orange head and metallic prongs",
      position: [1.5, 0, -2.5],
      rotation: [0, 0, 0],
      scale: [0.95, 0.95, 0.95],
      dimensionsM: { w: 0.5, h: 0.9, d: 0.5 },
      material: { color: "#f97316", roughness: 0.35, metalness: 0.3 },
      description: "Capacitive volumetric soil moisture & root-zone temperature probe in Crop Row 1.",
      telemetryKey: "soilMoisturePct",
    },
    {
      id: "soil_sensor_2",
      name: "Soil Moisture Sensor (Zone B)",
      category: "sensor",
      blueprintComponentRef: findRef(["sensor", "esp32"], "ESP32_Sensor"),
      assetStrategy: "tripo_glb",
      tripoPrompt: "Capacitive agricultural soil moisture probe sensor with waterproof orange head and metallic prongs",
      position: [5.5, 0, 2.5],
      rotation: [0, 0, 0],
      scale: [0.95, 0.95, 0.95],
      dimensionsM: { w: 0.5, h: 0.9, d: 0.5 },
      material: { color: "#f97316", roughness: 0.35, metalness: 0.3 },
      description: "Secondary root-zone moisture & salinity probe in Crop Row 3.",
      telemetryKey: "soilMoisturePct",
    },
    {
      id: "weather_station",
      name: "Weather Monitoring Station",
      category: "weather",
      blueprintComponentRef: findRef(["weather", "backend", "processor"], "Weather Intelligence"),
      assetStrategy: "tripo_glb",
      tripoPrompt: "Compact agricultural weather station mast with anemometer cups, solar radiation shield, and rain gauge",
      position: [9.5, 0, -6.5],
      rotation: [0, -0.4, 0],
      scale: [1.4, 1.4, 1.4],
      dimensionsM: { w: 1.4, h: 3.6, d: 1.4 },
      material: { color: "#e2e8f0", roughness: 0.35, metalness: 0.55 },
      description: "Measures ambient temperature, relative humidity, solar irradiance, and rainfall for evapotranspiration override.",
      telemetryKey: "temperatureC",
    },
    {
      id: "lorawan_gateway",
      name: "LoRaWAN Gateway & MQTT Uplink",
      category: "gateway",
      blueprintComponentRef: findRef(["lorawan", "mqtt", "gateway", "broker"], "LoRaWAN_Gateway"),
      assetStrategy: "tripo_glb",
      tripoPrompt: "Outdoor industrial LoRaWAN gateway pole with fiberglass omni antenna and waterproof white transceiver box",
      position: [9.5, 0, 5.5],
      rotation: [0, -0.6, 0],
      scale: [1.5, 1.5, 1.5],
      dimensionsM: { w: 1.2, h: 4.5, d: 1.2 },
      material: { color: "#cbd5e1", roughness: 0.3, metalness: 0.6 },
      description: "Bridges 915MHz/868MHz LoRaWAN sensor frames to the cloud MQTT Broker & TimescaleDB pipeline.",
      telemetryKey: "mqttConnected",
    },
  ];

  const connections: PrototypeConnectionSpec[] = [
    {
      id: "pipe_tank_pump",
      fromId: "water_tank",
      toId: "water_pump",
      kind: "pipe",
      color: "#0ea5e9",
      path: [
        [-8.6, 0.45, -7],
        [-6.8, 0.45, -6.5],
      ],
    },
    {
      id: "pipe_pump_valve",
      fromId: "water_pump",
      toId: "solenoid_valve",
      kind: "pipe",
      color: "#0ea5e9",
      path: [
        [-6.0, 0.45, -6.2],
        [-3.2, 0.45, -6.2],
        [-3.2, 0.45, -4.5],
      ],
    },
    {
      id: "pipe_manifold",
      fromId: "solenoid_valve",
      toId: "soil_sensor_1",
      kind: "pipe",
      color: "#0284c7",
      path: [
        [-3.2, 0.2, -4.5],
        [-1.0, 0.2, -4.5],
        [-1.0, 0.2, 4.5],
      ],
    },
    {
      id: "wired_sensor1_esp32",
      fromId: "soil_sensor_1",
      toId: "esp32_controller",
      kind: "wired_gpio",
      color: "#f59e0b",
      path: [
        [1.5, 0.25, -2.5],
        [-1.2, 0.25, 1.5],
        [-3.5, 0.8, 4.5],
      ],
    },
    {
      id: "wired_sensor2_esp32",
      fromId: "soil_sensor_2",
      toId: "esp32_controller",
      kind: "wired_gpio",
      color: "#f59e0b",
      path: [
        [5.5, 0.25, 2.5],
        [0.5, 0.25, 4.0],
        [-3.5, 0.8, 4.5],
      ],
    },
    {
      id: "ctrl_esp32_valve",
      fromId: "esp32_controller",
      toId: "solenoid_valve",
      kind: "control_signal",
      color: "#10b981",
      path: [
        [-3.5, 1.1, 4.5],
        [-3.5, 1.1, 0],
        [-3.2, 0.7, -4.5],
      ],
    },
    {
      id: "lora_esp32_gateway",
      fromId: "esp32_controller",
      toId: "lorawan_gateway",
      kind: "wireless_lorawan",
      color: "#22d3ee",
      path: [
        [-3.5, 1.7, 4.5],
        [3.0, 4.2, 5.0],
        [9.5, 4.2, 5.5],
      ],
    },
    {
      id: "lora_weather_gateway",
      fromId: "weather_station",
      toId: "lorawan_gateway",
      kind: "mqtt",
      color: "#a78bfa",
      path: [
        [9.5, 3.2, -6.5],
        [9.5, 4.2, 0],
        [9.5, 4.2, 5.5],
      ],
    },
  ];

  const spec: PrototypeSceneSpec = {
    projectId,
    blueprintVersionId,
    domain,
    projectType: "smart_agriculture",
    title,
    sceneDimensions: { widthM: 28, depthM: 22, heightM: 12 },
    environment: {
      skyColor: "#06101e",
      groundColor: "#1a2e1a",
      fogDensity: 0.008,
      sunIntensity: 1.8,
    },
    components,
    connections,
    annotations: components.map((c) => ({
      id: `ann_${c.id}`,
      targetId: c.id,
      label: c.name,
      offset: [0, c.dimensionsM.h + 0.6, 0],
    })),
    animations: [
      { id: "anim_flow", targetId: "pipe_manifold", type: "water_flow", triggerWhen: "pumpActive && valveOpen" },
      { id: "anim_pump", targetId: "water_pump", type: "pump_spin", triggerWhen: "pumpActive" },
      { id: "anim_valve", targetId: "solenoid_valve", type: "valve_rotate", triggerWhen: "valveOpen" },
      { id: "anim_lora", targetId: "lora_esp32_gateway", type: "pulse_signal", triggerWhen: "esp32Online" },
    ],
    simulationConfig: {
      mode: "auto",
      soilMoisturePct: 38,
      temperatureC: 29,
      humidityPct: 54,
      weather: "sunny",
      moistureThresholdPct: 35,
      waterTankLevelPct: 82,
    },
    videoConfig: {
      fps: 30,
      durationSec: 49,
      scenes: [
        {
          id: "scene_1_overview",
          title: "Scene 1 — Complete Farm Overview",
          caption: "Aerial view of the autonomous smart irrigation installation & crop rows",
          startSec: 0,
          durationSec: 7,
          cameraPos: [16, 13, 18],
          cameraTarget: [0, 1, 0],
        },
        {
          id: "scene_2_sensors",
          title: "Scene 2 — Sensor Monitoring",
          caption: "Soil moisture probes sample root-zone volumetric water content",
          startSec: 7,
          durationSec: 7,
          cameraPos: [4.5, 3.2, 1.5],
          cameraTarget: [1.5, 0.5, -2.5],
        },
        {
          id: "scene_3_iot_comm",
          title: "Scene 3 — IoT Communication",
          caption: "ESP32 transmits LoRaWAN packets to Gateway → MQTT Broker → TimescaleDB",
          startSec: 14,
          durationSec: 7,
          cameraPos: [3, 6.5, 11],
          cameraTarget: [3, 2.2, 5],
        },
        {
          id: "scene_4_decision",
          title: "Scene 4 — Intelligent Decision",
          caption: "Soil moisture drops below 35% threshold — Decision Engine triggers irrigation",
          startSec: 21,
          durationSec: 7,
          cameraPos: [-3.5, 3.8, 9.5],
          cameraTarget: [-3.5, 1.0, 4.5],
        },
        {
          id: "scene_5_irrigation",
          title: "Scene 5 — Automatic Irrigation",
          caption: "Solenoid valve opens, pump activates & pressurized water flows through drip lines",
          startSec: 28,
          durationSec: 7,
          cameraPos: [-5.5, 4.5, -0.5],
          cameraTarget: [-5.0, 0.8, -5.5],
        },
        {
          id: "scene_6_dashboard",
          title: "Scene 6 — Live Monitoring Dashboard",
          caption: "Telemetry streams update moisture %, tank level, pump & valve state in real time",
          startSec: 35,
          durationSec: 7,
          cameraPos: [10, 7, 11],
          cameraTarget: [0, 1, 0],
        },
        {
          id: "scene_7_complete",
          title: "Scene 7 — Complete Integrated System",
          caption: "Closed-loop AgriFlow smart agriculture ecosystem operating autonomously",
          startSec: 42,
          durationSec: 7,
          cameraPos: [-14, 11, 15],
          cameraTarget: [0, 1, 0],
        },
      ],
    },
  };

  return PrototypeSceneSpecSchema.parse(spec);
}
