import { SimulationConfigSpec } from "./sceneSpec";

export interface TelemetryPoint {
  tick: number;
  timeLabel: string;
  soilMoisturePct: number;
  temperatureC: number;
  humidityPct: number;
  waterTankLevelPct: number;
  pumpActive: boolean;
  valveOpen: boolean;
}

export interface SimulationEvent {
  id: string;
  timeLabel: string;
  stage:
    | "SENSOR"
    | "ESP32"
    | "LORAWAN"
    | "MQTT"
    | "DECISION"
    | "VALVE"
    | "PUMP"
    | "SYSTEM";
  message: string;
  severity: "info" | "warn" | "active";
}

export interface SimulationState extends SimulationConfigSpec {
  running: boolean;
  tick: number;
  esp32Online: boolean;
  lorawanConnected: boolean;
  mqttConnected: boolean;
  valveOpen: boolean;
  pumpActive: boolean;
  waterFlowActive: boolean;
  flowRateLpm: number;
  activeWorkflowStage: number; // 0..8 matching the 9-step IoT -> Irrigation workflow
  events: SimulationEvent[];
  history: TelemetryPoint[];
  isSimulatedTelemetry: true;
}

export const WORKFLOW_STAGES = [
  "Soil Moisture Sensor",
  "ESP32 Controller",
  "LoRaWAN Gateway",
  "MQTT Broker",
  "Monitoring & Decision Engine",
  "Irrigation Controller",
  "Solenoid Valve",
  "Water Pump",
  "Irrigation System",
] as const;

export function createInitialSimulationState(config: SimulationConfigSpec): SimulationState {
  return {
    ...config,
    running: false,
    tick: 0,
    esp32Online: true,
    lorawanConnected: true,
    mqttConnected: true,
    valveOpen: false,
    pumpActive: false,
    waterFlowActive: false,
    flowRateLpm: 0,
    activeWorkflowStage: 0,
    events: [
      {
        id: "evt-init",
        timeLabel: "00:00",
        stage: "SYSTEM",
        message: "Simulated telemetry initialized (software simulation — not live hardware).",
        severity: "info",
      },
    ],
    history: [
      {
        tick: 0,
        timeLabel: "00:00",
        soilMoisturePct: config.soilMoisturePct,
        temperatureC: config.temperatureC,
        humidityPct: config.humidityPct,
        waterTankLevelPct: config.waterTankLevelPct,
        pumpActive: false,
        valveOpen: false,
      },
    ],
    isSimulatedTelemetry: true,
  };
}

function formatTickTime(tick: number): string {
  const mins = Math.floor(tick / 60);
  const secs = tick % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function stepSimulation(prev: SimulationState): SimulationState {
  const nextTick = prev.tick + 1;
  const timeLabel = formatTickTime(nextTick);
  let {
    soilMoisturePct,
    waterTankLevelPct,
    valveOpen,
    pumpActive,
    temperatureC,
    humidityPct,
  } = prev;
  const events = [...prev.events];

  const pushEvent = (
    stage: SimulationEvent["stage"],
    message: string,
    severity: SimulationEvent["severity"] = "info"
  ) => {
    events.unshift({
      id: `evt-${nextTick}-${events.length}`,
      timeLabel,
      stage,
      message,
      severity,
    });
    if (events.length > 24) events.length = 24;
  };

  if (prev.mode === "auto") {
    if (
      soilMoisturePct < prev.moistureThresholdPct &&
      waterTankLevelPct > 5 &&
      prev.weather !== "rainy"
    ) {
      if (!valveOpen || !pumpActive) {
        valveOpen = true;
        pumpActive = true;
        pushEvent(
          "DECISION",
          `Soil moisture (${soilMoisturePct.toFixed(1)}%) < threshold (${prev.moistureThresholdPct}%) → Valve OPEN & Pump ON`,
          "warn"
        );
      }
    } else if (
      soilMoisturePct >= prev.moistureThresholdPct + 6 ||
      prev.weather === "rainy" ||
      waterTankLevelPct <= 5
    ) {
      if (valveOpen || pumpActive) {
        const reason =
          prev.weather === "rainy"
            ? "Rain override active"
            : waterTankLevelPct <= 5
            ? "Water tank critically low"
            : `Target moisture (${(prev.moistureThresholdPct + 6).toFixed(0)}%) reached`;
        valveOpen = false;
        pumpActive = false;
        pushEvent("SYSTEM", `${reason} → Valve CLOSED & Pump OFF`, "info");
      }
    }
  }

  const waterFlowActive = valveOpen && pumpActive && waterTankLevelPct > 0;
  if (waterFlowActive) {
    soilMoisturePct = Math.min(100, Number((soilMoisturePct + 1.8).toFixed(1)));
    waterTankLevelPct = Math.max(0, Number((waterTankLevelPct - 0.5).toFixed(1)));
    humidityPct = Math.min(95, Number((humidityPct + 0.2).toFixed(1)));
  } else {
    const evap = prev.weather === "sunny" ? -0.8 : prev.weather === "cloudy" ? -0.35 : 1.1;
    soilMoisturePct = Math.max(5, Math.min(100, Number((soilMoisturePct + evap).toFixed(1))));
  }

  const flowRateLpm = waterFlowActive ? 28.5 : 0;
  const activeWorkflowStage = waterFlowActive
    ? 6 + (nextTick % 3)
    : nextTick % 5;

  const history = [
    ...prev.history,
    {
      tick: nextTick,
      timeLabel,
      soilMoisturePct,
      temperatureC,
      humidityPct,
      waterTankLevelPct,
      pumpActive,
      valveOpen,
    },
  ].slice(-30);

  return {
    ...prev,
    tick: nextTick,
    soilMoisturePct,
    temperatureC,
    humidityPct,
    waterTankLevelPct,
    valveOpen,
    pumpActive,
    waterFlowActive,
    flowRateLpm,
    activeWorkflowStage,
    events,
    history,
  };
}

/**
 * Deterministic timeline evaluator for Remotion video rendering.
 * Drives the 49-second demonstration video from the exact same simulation rules.
 */
export function evaluateDemoTimelineAtSecond(
  config: SimulationConfigSpec,
  sec: number
): SimulationState {
  // Start at 38%, drop below 35% threshold around sec 18-22, trigger irrigation sec 23-42, stabilize 43-49
  let state = createInitialSimulationState({
    ...config,
    mode: "auto",
    soilMoisturePct: 38,
    moistureThresholdPct: 35,
    weather: "sunny",
    waterTankLevelPct: 84,
  });
  state.running = true;

  const steps = Math.max(0, Math.floor(sec));
  for (let i = 0; i < steps; i++) {
    if (i < 16) {
      // Hold gentle dry-down in Scenes 1-2
      state.soilMoisturePct = Number((38 - i * 0.15).toFixed(1));
      state.tick = i + 1;
    } else if (i >= 16 && i <= 20) {
      // Dry down below threshold across Scene 3 so decision triggers at Scene 4 (t=21s)
      state.soilMoisturePct = Math.max(28, Number((35.5 - (i - 15) * 1.4).toFixed(1)));
      state.tick = i + 1;
    } else {
      state = stepSimulation(state);
    }
  }
  return state;
}
