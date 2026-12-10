"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import {
  RotateCcw,
  Eye,
  Layers,
  Sun,
  Moon,
  Sunset,
  Video,
  Play,
  Pause,
  Download,
  Info,
  Maximize2,
  Compass,
  CheckCircle,
  Camera,
  Navigation,
  Sliders,
  Palette,
  Scissors,
  Sparkles,
  ArrowRight,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  Maximize,
  Volume2,
  Share2,
  Box,
  LayoutGrid,
  MapPin,
  Car,
  Bed,
  Tv,
  Coffee,
  Bath,
  Utensils,
} from "lucide-react";
import { CivilBuildingModelSpec, RoomSpec } from "@/lib/types/blueprint";
import {
  getProceduralMarbleTexture,
  getProceduralWoodTexture,
  getProceduralTileTexture,
  getProceduralBrickTexture,
  getProceduralSlateTexture,
  getProceduralGrassTexture,
  getProceduralPaverTexture,
} from "@/lib/architecture/proceduralTextures";
import ArchitecturalCustomizerPanel from "./ArchitecturalCustomizerPanel";
import {
  ProjectCustomizationState,
  getDefaultCustomizationState,
  PREDEFINED_EXTERIOR_PALETTES,
  PREDEFINED_INTERIOR_THEMES,
  PREDEFINED_FURNITURE_STYLES,
  ExteriorPaletteId,
  InteriorThemeId,
  FurnitureStyleId,
} from "@/lib/architecture/customizationTypes";
import { buildRoomFurniture } from "@/lib/architecture/proceduralFurniture";
import GlbModelViewer from "./GlbModelViewer";

interface Building3DViewerProps {
  model: CivilBuildingModelSpec;
  className?: string;
  activeSection?: string;
  initialMode?: ViewingMode;
  selectedFloorNumber?: number | null;
  projectId?: string;
  projectPrompt?: string;
  onRoomSelect?: (room: RoomSpec | null) => void;
  onFloorChange?: (floor: number | null) => void;
}

export type ViewingMode =
  | "floor_plan_2d"
  | "floor_plan_3d"
  | "isometric_cutaway"
  | "exterior_3d"
  | "interior_room"
  | "walkthrough"
  | "panoramic_360";

export type LightingPreset = "day" | "sunset" | "night";
export type WallFinish = "white_stucco" | "charcoal_slate" | "travertine" | "terracotta" | "red_brick";
export type FlooringFinish = "marble" | "oak_wood" | "vitrified_tile" | "granite";
export type WindowFrameFinish = "black" | "gold" | "white" | "bronze";

// Helper: Compute 2D bounding footprint of a floor's enclosed rooms
export function getFloorFootprint(rooms: RoomSpec[]) {
  const enclosed = rooms.filter((r) => r.type !== "pool");
  if (!enclosed || enclosed.length === 0) {
    return { minX: 2, maxX: 28, minZ: 3, maxZ: 37, width: 26, depth: 34, centerX: 15, centerZ: 20 };
  }
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const r of enclosed) {
    if (r.x < minX) minX = r.x;
    if (r.x + r.width > maxX) maxX = r.x + r.width;
    if (r.z < minZ) minZ = r.z;
    if (r.z + r.depth > maxZ) maxZ = r.z + r.depth;
  }
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    width: Math.max(1, maxX - minX),
    depth: Math.max(1, maxZ - minZ),
    centerX: (minX + maxX) / 2,
    centerZ: (minZ + maxZ) / 2,
  };
}

// Helper: Compute 3D bounding footprint across all building floors
export function getBuildingFootprint(floors: { rooms: RoomSpec[] }[]) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const f of floors) {
    const fp = getFloorFootprint(f.rooms);
    if (fp.minX < minX) minX = fp.minX;
    if (fp.maxX > maxX) maxX = fp.maxX;
    if (fp.minZ < minZ) minZ = fp.minZ;
    if (fp.maxZ > maxZ) maxZ = fp.maxZ;
  }
  if (!isFinite(minX)) {
    minX = 2; maxX = 28; minZ = 3; maxZ = 37;
  }
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    width: Math.max(1, maxX - minX),
    depth: Math.max(1, maxZ - minZ),
    centerX: (minX + maxX) / 2,
    centerZ: (minZ + maxZ) / 2,
  };
}

export default function Building3DViewer({
  model,
  className = "",
  activeSection,
  initialMode = "exterior_3d",
  selectedFloorNumber = null,
  projectId,
  projectPrompt,
  onRoomSelect,
  onFloorChange,
}: Building3DViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Derive initial viewing mode safely from initialMode or activeSection
  const computeInitialMode = (): ViewingMode => {
    if (activeSection === "interior_3d" || activeSection === "part_5_interior_3d") return "interior_room";
    if (activeSection === "walkthrough" || activeSection === "part_6_walkthrough") return "walkthrough";
    if (activeSection === "floor_plans" || activeSection === "part_2_floor_plans_2d") return "floor_plan_2d";
    if (activeSection === "floor_selector" || activeSection === "part_3_floor_plan_3d") return "floor_plan_3d";
    if (activeSection === "exterior_3d" || activeSection === "part_4_exterior_3d") return "exterior_3d";
    return initialMode;
  };

  const [viewingMode, setViewingMode] = useState<ViewingMode>(computeInitialMode);
  const [lightingMode, setLightingMode] = useState<LightingPreset>("day");
  const [selectedFloor, setSelectedFloor] = useState<number | null>(selectedFloorNumber);
  const [explodedViewOffset, setExplodedViewOffset] = useState<number>(0); // 0 to 100%
  const [selectedRoomId, setSelectedRoomId] = useState<string>("living_gf");
  const [currentWalkthroughRoomName, setCurrentWalkthroughRoomName] = useState<string>("Entrance Foyer & Portico");
  const [currentWalkthroughFloor, setCurrentWalkthroughFloor] = useState<number>(0);
  const [showLandscaping, setShowLandscaping] = useState(true);
  const [showFurniture, setShowFurniture] = useState(true);
  const [cutawayWallHeight, setCutawayWallHeight] = useState<number>(3.5); // 3.5 ft cutaway wall height

  // AI Textured .glb Generation State (Gemini -> Tripo3D -> @react-three/drei)
  const [glbUrl, setGlbUrl] = useState<string | null>(model.glbModelUrl || null);
  const [useAiGlb, setUseAiGlb] = useState<boolean>(!!model.glbModelUrl);
  const [isGenerating3d, setIsGenerating3d] = useState<boolean>(false);
  const [gen3dProgress, setGen3dProgress] = useState<number>(0);
  const [gen3dStatus, setGen3dStatus] = useState<string>("");
  const [gen3dError, setGen3dError] = useState<string | null>(null);

  useEffect(() => {
    setGlbUrl(model.glbModelUrl || null);
    setUseAiGlb(!!model.glbModelUrl);
  }, [model.glbModelUrl]);

  const handleGenerateAi3d = async () => {
    if (isGenerating3d) return;
    setIsGenerating3d(true);
    setGen3dError(null);
    setGen3dProgress(10);
    setGen3dStatus("Enhancing prompt & rendering studio reference with Gemini...");

    try {
      const res = await fetch("/api/generate-3d", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: projectPrompt || model.architecturalStyle || "Modern luxury residential house",
          title: model.architecturalStyle,
          domain: "Civil Construction & Architecture",
          projectId,
          waitForCompletion: false,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "AI 3D generation failed");
      }

      if (data.glbUrl) {
        setGlbUrl(data.glbUrl);
        setUseAiGlb(true);
        setGen3dProgress(100);
        setIsGenerating3d(false);
        return;
      }

      if (!data.taskId) {
        throw new Error("No Tripo3D taskId returned");
      }

      setGen3dProgress(25);
      setGen3dStatus("Reconstructing PBR textured .glb mesh with Tripo3D...");

      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        const pollRes = await fetch(
          `/api/generate-3d?taskId=${encodeURIComponent(data.taskId)}${projectId ? `&projectId=${encodeURIComponent(projectId)}` : ""}`
        );
        const pollData = await pollRes.json();

        if (typeof pollData.progress === "number") {
          setGen3dProgress(Math.max(25, pollData.progress));
        }
        if (pollData.status === "success" && pollData.glbUrl) {
          setGlbUrl(pollData.glbUrl);
          setUseAiGlb(true);
          setGen3dProgress(100);
          setIsGenerating3d(false);
          return;
        }
        if (!pollData.success || pollData.fallbackToJson) {
          throw new Error(pollData.error || `Tripo3D task ${pollData.status || "failed"}`);
        }
      }

      throw new Error("3D generation timed out");
    } catch (err: any) {
      setGen3dError(err?.message || "AI 3D generation failed; using parametric JSON 3D scene.");
      setUseAiGlb(false);
      setIsGenerating3d(false);
    }
  };

  // Architectural Customization State
  const [customizations, setCustomizations] = useState<ProjectCustomizationState>(() => {
    if (typeof window !== "undefined" && projectId) {
      try {
        const local = localStorage.getItem(`v2b_customizations_${projectId}`);
        if (local) return JSON.parse(local);
      } catch {}
    }
    return getDefaultCustomizationState();
  });
  const [isSavingCustomizations, setIsSavingCustomizations] = useState(false);

  // Load saved customizations from database
  useEffect(() => {
    if (!projectId) return;
    fetch(`/api/projects/${projectId}/customizations`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.customizations) {
          setCustomizations(data.customizations);
          if (selectedFloorNumber === undefined && data.customizations.selectedFloor !== undefined) {
            setSelectedFloor(data.customizations.selectedFloor);
          }
          try {
            localStorage.setItem(`v2b_customizations_${projectId}`, JSON.stringify(data.customizations));
          } catch {}
        }
      })
      .catch(() => {});
  }, [projectId, selectedFloorNumber]);

  // Auto-persist customizations to localStorage on change
  useEffect(() => {
    if (typeof window !== "undefined" && projectId) {
      try {
        localStorage.setItem(`v2b_customizations_${projectId}`, JSON.stringify(customizations));
      } catch {}
    }
  }, [customizations, projectId]);

  const handleSaveCustomizations = async () => {
    if (!projectId) return;
    setIsSavingCustomizations(true);
    try {
      localStorage.setItem(`v2b_customizations_${projectId}`, JSON.stringify(customizations));
      await fetch(`/api/projects/${projectId}/customizations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customizations }),
      });
    } catch (err) {
      console.error("Failed to save customizations:", err);
    } finally {
      setIsSavingCustomizations(false);
    }
  };

  // Customization Material Refs
  const exteriorWallMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const interiorWallMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const interiorWallMatsByFloorRef = useRef<Record<number, THREE.MeshStandardMaterial>>({});
  const ceilingMatsByFloorRef = useRef<Record<number, THREE.MeshStandardMaterial>>({});
  const bathroomTileMatsByFloorRef = useRef<Record<number, THREE.MeshStandardMaterial>>({});
  const selectedFloorRef = useRef<number | null>(selectedFloor);
  useEffect(() => {
    selectedFloorRef.current = selectedFloor;
  }, [selectedFloor]);
  const viewingModeRef = useRef<ViewingMode>(viewingMode);
  useEffect(() => {
    viewingModeRef.current = viewingMode;
  }, [viewingMode]);
  const boundaryWallMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const roofSlabMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const fasciaBandMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const parapetCopingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const windowFrameMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const pivotDoorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const balconyRailingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const marbleFloorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const darkSlateMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const teakLouverMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const floorPlatesByFloorRef = useRef<Record<number, THREE.MeshStandardMaterial[]>>({});
  const furnitureGroupsRef = useRef<Record<number, THREE.Group>>({});

  // Orbit camera update helper
const updateOrbitCamera = useCallback(() => {
    if (!cameraRef.current) return;
    const { theta, phi, radius } = cameraAngleRef.current;
    const target = cameraTargetRef.current;

    cameraRef.current.position.x = target.x + radius * Math.sin(phi) * Math.sin(theta);
    cameraRef.current.position.y = target.y + radius * Math.cos(phi);
    cameraRef.current.position.z = target.z + radius * Math.sin(phi) * Math.cos(theta);
    cameraRef.current.lookAt(target);
  }, []);

  // Unified Floor Selection & Camera Isolation Handler
  const handleFloorSelect = useCallback((floorNum: number | null) => {
    setSelectedFloor(floorNum);
    selectedFloorRef.current = floorNum;
    setCustomizations((prev) => (prev.selectedFloor === floorNum ? prev : { ...prev, selectedFloor: floorNum }));
    if (onFloorChange) onFloorChange(floorNum);

    const bldgFp = getBuildingFootprint(model.floors);

    // 1. Isolate floor visibility
    floorGroupsRef.current.forEach((fg, idx) => {
      if (floorNum === null) {
        fg.visible = true;
      } else {
        fg.visible = idx === floorNum;
      }
    });

    // 2. Control roof visibility: hide high floating roof when lower floor is isolated
    if (roofGroupRef.current) {
      if (floorNum === null) {
        roofGroupRef.current.visible = viewingMode === "exterior_3d";
      } else {
        const isTopFloor = floorNum === model.floors.length - 1;
        roofGroupRef.current.visible = isTopFloor && viewingMode === "exterior_3d";
      }
    }

    // 3. Smooth Camera Elevation & Target Transition
    if (floorNum === null) {
      const midBuildingY = Math.max(8, (model.floors.length * 10.8) / 2);
      cameraTargetRef.current.set(bldgFp.centerX, midBuildingY, bldgFp.centerZ);
      cameraAngleRef.current.radius = 52;
    } else {
      const targetElevY = floorNum * 10.8 + 5.4;
      cameraTargetRef.current.set(bldgFp.centerX, targetElevY, bldgFp.centerZ);
      cameraAngleRef.current.radius = 38; // Close framing for single floor
    }
    updateOrbitCamera();
  }, [model.floors, onFloorChange, updateOrbitCamera, viewingMode]);

  // Synchronize external selectedFloorNumber changes
  useEffect(() => {
    if (selectedFloorNumber !== undefined) {
      handleFloorSelect(selectedFloorNumber);
    }
  }, [selectedFloorNumber, handleFloorSelect]);

  // Customization Change Handlers
  const handleExteriorPaletteChange = (paletteId: ExteriorPaletteId) => {
    const palette = PREDEFINED_EXTERIOR_PALETTES[paletteId];
    if (!palette) return;
    setCustomizations((prev) => ({
      ...prev,
      exterior: {
        ...prev.exterior,
        paletteId,
        mainWallColor: palette.colors.mainWallColor,
        secondaryWallColor: palette.colors.secondaryWallColor,
        boundaryWallColor: palette.colors.boundaryWallColor,
        roofColor: palette.colors.roofColor,
        windowFrameColor: palette.colors.windowFrameColor,
        doorColor: palette.colors.doorColor,
        balconyRailingColor: palette.colors.balconyRailingColor,
        trimAccentColor: palette.colors.trimAccentColor,
      },
    }));
  };

  const handleExteriorColorChange = (key: keyof ProjectCustomizationState["exterior"], color: string) => {
    setCustomizations((prev) => ({
      ...prev,
      exterior: {
        ...prev.exterior,
        [key]: color,
      },
    }));
  };

  const handleInteriorThemeChange = (themeId: InteriorThemeId) => {
    const theme = PREDEFINED_INTERIOR_THEMES[themeId];
    if (!theme) return;
    setCustomizations((prev) => ({
      ...prev,
      interior: {
        ...prev.interior,
        themeId,
        wallColor: theme.colors.wallColor,
        flooringColor: theme.colors.flooringColor,
        ceilingColor: theme.colors.ceilingColor,
        doorColor: theme.colors.doorColor,
        windowFrameColor: theme.colors.windowFrameColor,
        kitchenCabinetColor: theme.colors.kitchenCabinetColor,
        bathroomTileColor: theme.colors.bathroomTileColor,
        furnitureColor: theme.colors.furnitureColor,
      },
    }));
  };

  const handleInteriorColorChange = (key: keyof ProjectCustomizationState["interior"], value: string) => {
    setCustomizations((prev) => ({
      ...prev,
      interior: {
        ...prev.interior,
        [key]: value,
      },
    }));
  };

  const handleFurnitureStyleChange = (style: FurnitureStyleId) => {
    const preset = PREDEFINED_FURNITURE_STYLES[style];
    setCustomizations((prev) => ({
      ...prev,
      furniture: {
        ...prev.furniture,
        style,
        material: preset?.defaults.material || prev.furniture.material,
        primaryColor: preset?.defaults.primaryColor || prev.furniture.primaryColor,
        accentColor: preset?.defaults.accentColor || prev.furniture.accentColor,
        woodTone: preset?.defaults.woodTone || prev.furniture.woodTone,
      },
    }));
  };

  const handleFurnitureColorChange = (key: keyof ProjectCustomizationState["furniture"], value: string) => {
    setCustomizations((prev) => ({
      ...prev,
      furniture: {
        ...prev.furniture,
        [key]: value,
      },
    }));
  };

  const handleResetDefaults = () => {
    const defaults = getDefaultCustomizationState();
    setCustomizations(defaults);
    if (projectId) {
      try {
        localStorage.removeItem(`v2b_customizations_${projectId}`);
      } catch {}
    }
  };

  // Live Material Update Listeners
  useEffect(() => {
    if (exteriorWallMatRef.current && customizations.exterior.mainWallColor) {
      exteriorWallMatRef.current.color.set(customizations.exterior.mainWallColor);
    }
    if (fasciaBandMatRef.current && customizations.exterior.secondaryWallColor) {
      fasciaBandMatRef.current.color.set(customizations.exterior.secondaryWallColor);
    }
    if (boundaryWallMatRef.current && customizations.exterior.boundaryWallColor) {
      boundaryWallMatRef.current.color.set(customizations.exterior.boundaryWallColor);
    }
    if (roofSlabMatRef.current && customizations.exterior.roofColor) {
      roofSlabMatRef.current.color.set(customizations.exterior.roofColor);
    }
    if (parapetCopingMatRef.current && customizations.exterior.trimAccentColor) {
      parapetCopingMatRef.current.color.set(customizations.exterior.trimAccentColor);
    }
    if (windowFrameMatRef.current && customizations.exterior.windowFrameColor) {
      windowFrameMatRef.current.color.set(customizations.exterior.windowFrameColor);
    }
    if (pivotDoorMatRef.current && customizations.exterior.doorColor) {
      pivotDoorMatRef.current.color.set(customizations.exterior.doorColor);
    }
    if (balconyRailingMatRef.current && customizations.exterior.balconyRailingColor) {
      balconyRailingMatRef.current.color.set(customizations.exterior.balconyRailingColor);
    }
  }, [customizations.exterior]);

  useEffect(() => {
    const activeScopeFloor = selectedFloorRef.current;
    const targetFloors =
      customizations.interior.scope === "current_floor" && activeScopeFloor !== null
        ? [activeScopeFloor]
        : model.floors.map((f) => f.floorNumber);

    if (customizations.interior.wallColor) {
      if (customizations.interior.scope === "all_floors" || activeScopeFloor === null) {
        if (interiorWallMatRef.current) {
          interiorWallMatRef.current.color.set(customizations.interior.wallColor);
        }
      }
      targetFloors.forEach((fNum) => {
        const wMat = interiorWallMatsByFloorRef.current[fNum];
        if (wMat) wMat.color.set(customizations.interior.wallColor);
      });
    }
    if (customizations.interior.flooringColor) {
      targetFloors.forEach((fNum) => {
        const mats = floorPlatesByFloorRef.current[fNum];
        if (mats) {
          mats.forEach((m) => m.color.set(customizations.interior.flooringColor));
        }
      });
    }
    if (customizations.interior.ceilingColor) {
      targetFloors.forEach((fNum) => {
        const cMat = ceilingMatsByFloorRef.current[fNum];
        if (cMat) cMat.color.set(customizations.interior.ceilingColor);
      });
    }
    if (customizations.interior.bathroomTileColor) {
      targetFloors.forEach((fNum) => {
        const bMat = bathroomTileMatsByFloorRef.current[fNum];
        if (bMat) bMat.color.set(customizations.interior.bathroomTileColor);
      });
    }
  }, [customizations.interior, model.floors]);

  // Rebuild procedural furniture on style/color/scope updates
  const rebuildFurniture = useCallback(() => {
    const activeScopeFloor = selectedFloorRef.current;
    const targetFloor = customizations.furniture.scope === "current_floor" ? activeScopeFloor : null;

    model.floors.forEach((floor, fIdx) => {
      if (targetFloor !== null && floor.floorNumber !== targetFloor) return;
      const fGroup = furnitureGroupsRef.current[floor.floorNumber];
      if (!fGroup) return;

      while (fGroup.children.length > 0) {
        const child = fGroup.children[0];
        fGroup.remove(child);
      }

      const slabThickness = 0.8;
      const floorHeight = 10;
      const slabBaseY = fIdx * (floorHeight + slabThickness);
      const floorBaseY = slabBaseY + slabThickness;

      floor.rooms.forEach((room) => {
        if ((room.type as string) === "pool") return;
        const roomFurn = buildRoomFurniture({
          style: customizations.furniture.style,
          primaryColor: customizations.furniture.primaryColor,
          accentColor: customizations.furniture.accentColor,
          woodTone: customizations.furniture.woodTone,
          kitchenCabinetColor: customizations.interior.kitchenCabinetColor,
          roomType: room.type,
          roomX: room.x,
          roomZ: room.z,
          roomWidth: room.width,
          roomDepth: room.depth,
          floorBaseY,
          isMaster: room.id.includes("master") || room.name.toLowerCase().includes("master"),
        });
        fGroup.add(roomFurn);
      });
    });
  }, [customizations.furniture, customizations.interior.kitchenCabinetColor, model.floors]);

  useEffect(() => {
    rebuildFurniture();
  }, [customizations.furniture, rebuildFurniture]);

  // Derive wall finish preset directly from model's architectural style and materials
  const deriveWallFinish = (m: CivilBuildingModelSpec): WallFinish => {
    const ext = (m.materials?.exteriorWalls || "").toLowerCase();
    const style = (m.architecturalStyle || "").toLowerCase();
    const facade = (m.facadeStyle || "").toLowerCase();
    if (
      ext.includes("slate") ||
      ext.includes("black") ||
      ext.includes("basalt") ||
      ext.includes("charcoal") ||
      style.includes("mafia") ||
      facade.includes("mafia")
    ) {
      return "charcoal_slate";
    }
    if (ext.includes("travertine") || style.includes("travertine") || style.includes("italian")) {
      return "travertine";
    }
    if (ext.includes("brick")) {
      return "red_brick";
    }
    if (ext.includes("terracotta")) {
      return "terracotta";
    }
    return "white_stucco";
  };

  // Material Customizer State - dynamically synchronized from active model specification
  const [wallFinish, setWallFinish] = useState<WallFinish>(() => deriveWallFinish(model));
  const [flooringFinish, setFlooringFinish] = useState<FlooringFinish>(() => {
    const fl = (model.materials?.flooringPrimary || "").toLowerCase();
    if (fl.includes("wood") || fl.includes("oak") || fl.includes("teak")) return "oak_wood";
    if (fl.includes("granite")) return "granite";
    if (fl.includes("tile") || fl.includes("vitrified")) return "vitrified_tile";
    return "marble";
  });
  const [windowFrameFinish, setWindowFrameFinish] = useState<WindowFrameFinish>(() => {
    const gl = (model.materials?.glazing || "").toLowerCase();
    if (gl.includes("white")) return "white";
    if (gl.includes("gold")) return "gold";
    if (gl.includes("bronze")) return "bronze";
    return "black";
  });

  // Re-synchronize finishes whenever a new model is loaded or modified
  useEffect(() => {
    setWallFinish(deriveWallFinish(model));
    const fl = (model.materials?.flooringPrimary || "").toLowerCase();
    if (fl.includes("wood") || fl.includes("oak") || fl.includes("teak")) {
      setFlooringFinish("oak_wood");
    } else if (fl.includes("granite")) {
      setFlooringFinish("granite");
    } else if (fl.includes("tile") || fl.includes("vitrified")) {
      setFlooringFinish("vitrified_tile");
    } else {
      setFlooringFinish("marble");
    }
    const gl = (model.materials?.glazing || "").toLowerCase();
    if (gl.includes("white")) {
      setWindowFrameFinish("white");
    } else if (gl.includes("bronze")) {
      setWindowFrameFinish("bronze");
    } else {
      setWindowFrameFinish("black");
    }
  }, [model]);

  // Walkthrough & Video Tour State
  const [isPlayingWalkthrough, setIsPlayingWalkthrough] = useState(false);
  const [walkthroughProgress, setWalkthroughProgress] = useState(0);
  const [currentWalkthroughIndex, setCurrentWalkthroughIndex] = useState(0);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);

  // First-Person Walkthrough Keyboard & Mouse state
  const isPointerLockedRef = useRef(false);
  const keysPressedRef = useRef<{ [key: string]: boolean }>({});
  const fpPositionRef = useRef(new THREE.Vector3(4, 5.5, -4)); // Starts outside at entrance portico
  const fpPitchRef = useRef(0);
  const fpYawRef = useRef(0);
  const [currentFpPos, setCurrentFpPos] = useState({ x: 4, z: -4, floor: 0 });

  // Three.js References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const floorGroupsRef = useRef<THREE.Group[]>([]);
  const landscapingGroupRef = useRef<THREE.Group | null>(null);
  const roofGroupRef = useRef<THREE.Group | null>(null);
  const ceilingMeshesRef = useRef<THREE.Mesh[]>([]);
  const wallMeshesRef = useRef<{ mesh: THREE.Mesh; fullHeight: number; originY: number; floorIndex?: number }[]>([]);
  const wallMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const floorMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const frameMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const interiorLightsRef = useRef<THREE.PointLight[]>([]);
  const exteriorLightsRef = useRef<THREE.SpotLight[]>([]);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);

  // Mouse Orbit controls state
  const isDraggingRef = useRef(false);
  const prevMousePosRef = useRef({ x: 0, y: 0 });
  const cameraAngleRef = useRef({ theta: Math.PI / 4, phi: Math.PI / 3.4, radius: 52 });
  const cameraTargetRef = useRef(new THREE.Vector3(10, 10, 12));

  // Video Recorder ref
  const recordedChunksRef = useRef<Blob[]>([]);

  // Synchronize changes to activeSection or initialMode from parent
  useEffect(() => {
    if (activeSection === "interior_3d" || activeSection === "part_5_interior_3d") {
      setViewingMode("interior_room");
    } else if (activeSection === "walkthrough" || activeSection === "part_6_walkthrough") {
      setViewingMode("walkthrough");
    } else if (activeSection === "floor_plans" || activeSection === "part_2_floor_plans_2d") {
      setViewingMode("floor_plan_2d");
    } else if (activeSection === "floor_selector" || activeSection === "part_3_floor_plan_3d") {
      setViewingMode("floor_plan_3d");
    } else if (activeSection === "exterior_3d" || activeSection === "part_4_exterior_3d") {
      setViewingMode("exterior_3d");
    } else if (initialMode) {
      setViewingMode(initialMode);
    }
  }, [activeSection, initialMode]);

  // Orbit camera update helper
  

  // 1. Initialize Realistic Three.js Architectural Scene
  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;

    // A. Scene Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060b18);
    scene.fog = new THREE.FogExp2(0x060b18, 0.007);
    sceneRef.current = scene;

    // B. Camera Setup
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.2, 1000);
    cameraRef.current = camera;
    const bldgFp = getBuildingFootprint(model.floors);
    const plotWidth = model.plotWidthFt || (model as any).plotWidth || Math.max(30, bldgFp.maxX + 2);
    const plotLength = model.plotLengthFt || (model as any).plotLength || Math.max(40, bldgFp.maxZ + 3);
    const midBuildingY = Math.max(8, (model.floors.length * 10.8) / 2);
    cameraTargetRef.current.set(bldgFp.centerX, midBuildingY, bldgFp.centerZ);
    updateOrbitCamera();

    // C. WebGL Renderer with High-Quality Antialiasing & Shadows
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;
    canvasRef.current = renderer.domElement;

    // D. Realistic Architectural Lighting Setup
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.95);
    hemiLight.position.set(0, 50, 0);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);
    ambientLightRef.current = ambientLight;

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.6);
    sunLight.position.set(38, 56, 32);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 180;
    sunLight.shadow.camera.left = -35;
    sunLight.shadow.camera.right = 35;
    sunLight.shadow.camera.top = 35;
    sunLight.shadow.camera.bottom = -35;
    sunLight.shadow.bias = -0.0003;
    scene.add(sunLight);
    sunLightRef.current = sunLight;

    const interiorLights: THREE.PointLight[] = [];
    interiorLightsRef.current = interiorLights;
    const exteriorLights: THREE.SpotLight[] = [];
    exteriorLightsRef.current = exteriorLights;

    // E. Procedural Textures & Materials Initializer
    const grassTex = getProceduralGrassTexture();
    const paverTex = getProceduralPaverTexture();
    const marbleTex = getProceduralMarbleTexture();
    const woodTex = getProceduralWoodTexture();
    const tileTex = getProceduralTileTexture();
    const brickTex = getProceduralBrickTexture();
    const slateTex = getProceduralSlateTexture();

    // F. Exterior Site, Ground & Landscaping
    const landscapingGroup = new THREE.Group();
    landscapingGroupRef.current = landscapingGroup;
    scene.add(landscapingGroup);

    // Large surrounding ground plane
    const outerGroundGeo = new THREE.PlaneGeometry(180, 180);
    const outerGroundMat = new THREE.MeshStandardMaterial({ color: 0x071120, roughness: 0.95 });
    const outerGroundMesh = new THREE.Mesh(outerGroundGeo, outerGroundMat);
    outerGroundMesh.rotation.x = -Math.PI / 2;
    outerGroundMesh.position.y = -0.2;
    outerGroundMesh.receiveShadow = true;
    landscapingGroup.add(outerGroundMesh);

    // Manicured plot lawn with grass texture
    const lawnGeo = new THREE.PlaneGeometry(plotWidth + 14, plotLength + 16);
    const lawnMat = new THREE.MeshStandardMaterial({
      color: 0x166534,
      map: grassTex || undefined,
      roughness: 0.85,
    });
    const lawnMesh = new THREE.Mesh(lawnGeo, lawnMat);
    lawnMesh.rotation.x = -Math.PI / 2;
    lawnMesh.position.set(plotWidth / 2, -0.05, plotLength / 2);
    lawnMesh.receiveShadow = true;
    landscapingGroup.add(lawnMesh);

    // Interlocking Paver Driveway & Portico Pathway
    const drivewayGeo = new THREE.PlaneGeometry(8.5, 14);
    const drivewayMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      map: paverTex || undefined,
      roughness: 0.65,
    });
    const drivewayMesh = new THREE.Mesh(drivewayGeo, drivewayMat);
    drivewayMesh.rotation.x = -Math.PI / 2;
    drivewayMesh.position.set(4.5, 0.02, -5);
    drivewayMesh.receiveShadow = true;
    landscapingGroup.add(drivewayMesh);

    // Architectural Front Boundary Wall and Gate Styling
    const isMafiaMansion =
      model.facadeStyle === "mafia_luxury" ||
      (model.architecturalStyle || "").toLowerCase().includes("mafia") ||
      (model.materials?.exteriorWalls || "").toLowerCase().includes("basalt") ||
      (model.materials?.exteriorWalls || "").toLowerCase().includes("black");

    const isMinimalistHouse =
      !isMafiaMansion &&
      (model.facadeStyle === "minimalist_glass" ||
        (model.architecturalStyle || "").toLowerCase().includes("minimalist") ||
        (model.materials?.exteriorWalls || "").toLowerCase().includes("white"));

    // Compound Wall
    const wallH = isMafiaMansion ? 5.8 : isMinimalistHouse ? 3.0 : 4.2;
    const boundaryWallMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(customizations.exterior.boundaryWallColor || (isMafiaMansion ? 0x0f172a : isMinimalistHouse ? 0xf8fafc : 0x1e293b)),
      map: isMafiaMansion ? (slateTex || undefined) : undefined,
      roughness: isMinimalistHouse ? 0.3 : 0.7,
      metalness: isMafiaMansion ? 0.2 : 0.05,
    });
    boundaryWallMatRef.current = boundaryWallMat;
    const boundaryWallGeo = new THREE.BoxGeometry(plotWidth + 8, wallH, 0.6);
    const boundaryWallMesh = new THREE.Mesh(boundaryWallGeo, boundaryWallMat);
    boundaryWallMesh.position.set(plotWidth / 2, wallH / 2, -8);
    boundaryWallMesh.castShadow = true;
    boundaryWallMesh.receiveShadow = true;
    landscapingGroup.add(boundaryWallMesh);

    // If minimalist, add manicured green hedge topper on boundary wall
    if (isMinimalistHouse) {
      const hedgeGeo = new THREE.BoxGeometry(plotWidth + 8.2, 0.8, 0.8);
      const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
      const hedgeMesh = new THREE.Mesh(hedgeGeo, hedgeMat);
      hedgeMesh.position.set(plotWidth / 2, wallH + 0.4, -8);
      landscapingGroup.add(hedgeMesh);
    }

    // If mafia luxury, add imposing stone pillar pilasters at corners and entrance
    if (isMafiaMansion) {
      const pilasterMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.5, metalness: 0.3 });
      [-3.5, 0.5, 8.5, plotWidth + 3.5].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.2, wallH + 1.2, 1.2), pilasterMat);
        pillar.position.set(px, (wallH + 1.2) / 2, -8);
        pillar.castShadow = true;
        landscapingGroup.add(pillar);
      });
    }

    // Gate
    const gateGeo = new THREE.BoxGeometry(8, isMafiaMansion ? 5.2 : 3.0, 0.15);
    const gateMat = new THREE.MeshStandardMaterial({
      color: isMafiaMansion ? 0x78350f : isMinimalistHouse ? 0x0f172a : 0x1e293b,
      metalness: isMafiaMansion ? 0.85 : 0.6,
      roughness: isMafiaMansion ? 0.25 : 0.4,
    });
    const gateMesh = new THREE.Mesh(gateGeo, gateMat);
    gateMesh.position.set(4.5, (isMafiaMansion ? 5.2 : 3.0) / 2, -7.8);
    landscapingGroup.add(gateMesh);

    // Modern Planter Boxes with Lush Green Foliage & Palms
    const planterMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });

    [-1.5, plotWidth + 1.5].forEach((px) => {
      const planter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.4), planterMat);
      planter.position.set(px, 1.1, -4.5);
      planter.castShadow = true;
      landscapingGroup.add(planter);

      // Shrub sphere
      const bush = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 12), foliageMat);
      bush.position.set(px, 3.2, -4.5);
      bush.castShadow = true;
      landscapingGroup.add(bush);
    });

    // Exterior Architectural Up-lights
    const spotL1 = new THREE.SpotLight(0xffd59e, 1.8, 32, Math.PI / 5, 0.4);
    spotL1.position.set(1, 0.2, -6);
    spotL1.target.position.set(2, 10, 0);
    scene.add(spotL1);
    scene.add(spotL1.target);
    exteriorLights.push(spotL1);

    const spotL2 = new THREE.SpotLight(0xffd59e, 1.8, 32, Math.PI / 5, 0.4);
    spotL2.position.set(plotWidth - 1, 0.2, -6);
    spotL2.target.position.set(plotWidth - 2, 10, 0);
    scene.add(spotL2);
    scene.add(spotL2.target);
    exteriorLights.push(spotL2);

    // G. Realistic 3D Luxury Sedan in Portico / Driveway
    const carGroup = new THREE.Group();
    carGroup.name = "LuxurySedan";

    // Car Body Chassis
    const carBodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.2 });
    const carChassis = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, 11), carBodyMat);
    carChassis.position.set(0, 1.0, 0);
    carChassis.castShadow = true;
    carGroup.add(carChassis);

    // Car Cabin & Glass Greenhouse
    const carGlassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.1, opacity: 0.7, transparent: true });
    const carCabin = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.2, 5.5), carGlassMat);
    carCabin.position.set(0, 2.1, -0.5);
    carCabin.castShadow = true;
    carGroup.add(carCabin);

    // Car Wheels
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.9 });
    const wheelGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.6, 16);
    [-2.6, 2.6].forEach((wx) => {
      [-3.5, 3.5].forEach((wz) => {
        const wheel = new THREE.Mesh(wheelGeo, wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.7, wz);
        wheel.castShadow = true;
        carGroup.add(wheel);
      });
    });

    // Position car in front driveway / portico
    carGroup.position.set(4.5, 0, -4.5);
    landscapingGroup.add(carGroup);

    // G2. In-Ground Resort Swimming Pool & Teak Decking
    const hasPool = model.hasPool || !!model.poolSpec || model.floors.some((f) => f.rooms.some((r) => r.type === "pool"));
    if (hasPool) {
      const poolGroup = new THREE.Group();
      poolGroup.name = "SwimmingPoolComplex";

      const poolW = model.poolSpec?.width || 12;
      const poolD = model.poolSpec?.depth || 20;
      const poolX = model.poolSpec?.x || bldgFp.centerX;
      const poolZ = Math.max(model.poolSpec?.z || 0, bldgFp.maxZ + 4, plotLength + 4);

      // Teak Wood Pool Deck surround
      const poolDeckGeo = new THREE.PlaneGeometry(poolW + 6, poolD + 6);
      const poolDeckMat = new THREE.MeshStandardMaterial({
        color: 0x854d0e,
        map: woodTex || undefined,
        roughness: 0.35,
      });
      const poolDeck = new THREE.Mesh(poolDeckGeo, poolDeckMat);
      poolDeck.rotation.x = -Math.PI / 2;
      poolDeck.position.set(poolX, 0.05, poolZ);
      poolDeck.receiveShadow = true;
      poolGroup.add(poolDeck);

      // Swimming Pool Water Surface (translucent cyan)
      const poolWaterGeo = new THREE.PlaneGeometry(poolW, poolD);
      const poolWaterMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.08,
        metalness: 0.25,
        transparent: true,
        opacity: 0.8,
      });
      const poolWater = new THREE.Mesh(poolWaterGeo, poolWaterMat);
      poolWater.rotation.x = -Math.PI / 2;
      poolWater.position.set(poolX, 0.06, poolZ);
      poolGroup.add(poolWater);

      // White Marble Coping Border
      const copingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
      const borderTop = new THREE.Mesh(new THREE.BoxGeometry(poolW + 1, 0.2, 0.8), copingMat);
      borderTop.position.set(poolX, 0.1, poolZ - poolD / 2 - 0.4);
      poolGroup.add(borderTop);

      const borderBottom = new THREE.Mesh(new THREE.BoxGeometry(poolW + 1, 0.2, 0.8), copingMat);
      borderBottom.position.set(poolX, 0.1, poolZ + poolD / 2 + 0.4);
      poolGroup.add(borderBottom);

      const borderLeft = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, poolD + 1), copingMat);
      borderLeft.position.set(poolX - poolW / 2 - 0.4, 0.1, poolZ);
      poolGroup.add(borderLeft);

      const borderRight = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, poolD + 1), copingMat);
      borderRight.position.set(poolX + poolW / 2 + 0.4, 0.1, poolZ);
      poolGroup.add(borderRight);

      // Modern Sun Loungers flanking pool
      const loungerMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
      [-poolW / 2 - 2, poolW / 2 + 2].forEach((lx) => {
        const lounger = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.8, 6), loungerMat);
        lounger.position.set(poolX + lx, 0.4, poolZ);
        lounger.castShadow = true;
        poolGroup.add(lounger);
      });

      landscapingGroup.add(poolGroup);
    }

    // H. Multi-Floor Architecture Construction
    const floorGroups: THREE.Group[] = [];
    floorGroupsRef.current = floorGroups;
    ceilingMeshesRef.current = [];
    wallMeshesRef.current = [];
    wallMaterialsRef.current = [];
    floorMaterialsRef.current = [];
    frameMaterialsRef.current = [];

    // Shared Architectural Materials
    const initialWallFinish = deriveWallFinish(model);
    const wallColors: Record<WallFinish, number> = {
      white_stucco: 0xf8fafc,
      charcoal_slate: 0x1e293b,
      travertine: 0xe5d5b7,
      terracotta: 0x9a3412,
      red_brick: 0x991b1b,
    };
    const exteriorWallMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(customizations.exterior.mainWallColor || wallColors[initialWallFinish]),
      map: initialWallFinish === "charcoal_slate" ? (slateTex || undefined) : initialWallFinish === "red_brick" ? (brickTex || undefined) : undefined,
      roughness: initialWallFinish === "charcoal_slate" ? 0.4 : 0.5,
      metalness: initialWallFinish === "charcoal_slate" ? 0.2 : 0.05,
    });
    exteriorWallMatRef.current = exteriorWallMat;
    wallMaterialsRef.current.push(exteriorWallMat);
    const stuccoWallMat = exteriorWallMat; // fallback alias

    const interiorWallMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(customizations.interior.wallColor || "#F8FAFC"),
      roughness: 0.6,
      metalness: 0.05,
    });
    interiorWallMatRef.current = interiorWallMat;
    wallMaterialsRef.current.push(interiorWallMat);

    const marbleFloorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(customizations.interior.flooringColor || "#FFFFFF"),
      map: marbleTex || undefined,
      roughness: 0.18,
      metalness: 0.15,
    });
    marbleFloorMatRef.current = marbleFloorMat;
    floorMaterialsRef.current.push(marbleFloorMat);

    const woodFloorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(customizations.interior.flooringColor || "#854d0e"),
      map: woodTex || undefined,
      roughness: 0.35,
      metalness: 0.1,
    });

    const tileFloorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(customizations.interior.bathroomTileColor || "#e2e8f0"),
      map: tileTex || undefined,
      roughness: 0.25,
      metalness: 0.1,
    });

    const windowGlassMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.4,
      roughness: 0.05,
      metalness: 0.9,
      side: THREE.DoubleSide,
    });

    const windowFrameMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(customizations.exterior.windowFrameColor || "#0f172a"),
      roughness: 0.3,
      metalness: 0.8,
    });
    windowFrameMatRef.current = windowFrameMat;
    frameMaterialsRef.current.push(windowFrameMat);

    const teakLouverMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      map: woodTex || undefined,
      roughness: 0.3,
      metalness: 0.1,
    });
    teakLouverMatRef.current = teakLouverMat;

    const darkSlateMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      map: slateTex || undefined,
      roughness: 0.4,
      metalness: 0.2,
    });
    darkSlateMatRef.current = darkSlateMat;

    const plinthSkirtMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      map: slateTex || undefined,
      roughness: 0.7,
      metalness: 0.2,
    });

    const fasciaBandMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(customizations.exterior.secondaryWallColor || "#1e293b"),
      roughness: 0.4,
      metalness: 0.4,
    });
    fasciaBandMatRef.current = fasciaBandMat;

    const parapetCopingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(customizations.exterior.trimAccentColor || "#e2e8f0"),
      roughness: 0.3,
      metalness: 0.1,
    });
    parapetCopingMatRef.current = parapetCopingMat;

    const columnMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.35,
      metalness: 0.3,
    });

    const pivotDoorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(customizations.exterior.doorColor || "#78350f"),
      map: woodTex || undefined,
      roughness: 0.3,
      metalness: 0.1,
    });
    pivotDoorMatRef.current = pivotDoorMat;

    const balconyRailingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(customizations.exterior.balconyRailingColor || "#38bdf8"),
      roughness: 0.25,
      metalness: 0.7,
    });
    balconyRailingMatRef.current = balconyRailingMat;

    const baseCeilingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(customizations.interior.ceilingColor || "#ffffff"),
      roughness: 0.85,
      metalness: 0.02,
    });

    const doorHandleMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.2,
      metalness: 0.9,
    });

    // Helper: Build Wall with Door Opening (Left, Right, Lintel)
    const buildWallWithDoorOpening = (
      group: THREE.Group,
      mat: THREE.Material,
      wallLength: number,
      wallHeight: number,
      wallThickness: number,
      doorStart: number,
      doorWidth: number,
      doorHeight: number,
      originX: number,
      originY: number,
      originZ: number,
      isAlongX: boolean
    ) => {
      const leftW = Math.max(0, doorStart);
      const rightW = Math.max(0, wallLength - (doorStart + doorWidth));
      const lintelH = Math.max(0, wallHeight - doorHeight);

      if (leftW > 0.05) {
        const leftGeo = isAlongX
          ? new THREE.BoxGeometry(leftW, wallHeight, wallThickness)
          : new THREE.BoxGeometry(wallThickness, wallHeight, leftW);
        const leftMesh = new THREE.Mesh(leftGeo, mat);
        leftMesh.position.set(
          isAlongX ? originX + leftW / 2 : originX,
          originY + wallHeight / 2,
          isAlongX ? originZ : originZ + leftW / 2
        );
        leftMesh.castShadow = true;
        leftMesh.receiveShadow = true;
        group.add(leftMesh);
        wallMeshesRef.current.push({ mesh: leftMesh, fullHeight: wallHeight, originY });
      }

      if (rightW > 0.05) {
        const rightGeo = isAlongX
          ? new THREE.BoxGeometry(rightW, wallHeight, wallThickness)
          : new THREE.BoxGeometry(wallThickness, wallHeight, rightW);
        const rightMesh = new THREE.Mesh(rightGeo, mat);
        rightMesh.position.set(
          isAlongX ? originX + doorStart + doorWidth + rightW / 2 : originX,
          originY + wallHeight / 2,
          isAlongX ? originZ : originZ + doorStart + doorWidth + rightW / 2
        );
        rightMesh.castShadow = true;
        rightMesh.receiveShadow = true;
        group.add(rightMesh);
        wallMeshesRef.current.push({ mesh: rightMesh, fullHeight: wallHeight, originY });
      }

      if (lintelH > 0.05) {
        const lintelGeo = isAlongX
          ? new THREE.BoxGeometry(doorWidth, lintelH, wallThickness)
          : new THREE.BoxGeometry(wallThickness, lintelH, doorWidth);
        const lintelMesh = new THREE.Mesh(lintelGeo, mat);
        lintelMesh.position.set(
          isAlongX ? originX + doorStart + doorWidth / 2 : originX,
          originY + doorHeight + lintelH / 2,
          isAlongX ? originZ : originZ + doorStart + doorWidth / 2
        );
        lintelMesh.castShadow = true;
        lintelMesh.receiveShadow = true;
        group.add(lintelMesh);
        wallMeshesRef.current.push({ mesh: lintelMesh, fullHeight: lintelH, originY: originY + doorHeight });
      }
    };

    // Helper: Build Wall with Window Opening
    const buildWallWithWindowOpening = (
      group: THREE.Group,
      mat: THREE.Material,
      wallLength: number,
      wallHeight: number,
      wallThickness: number,
      winStart: number,
      winWidth: number,
      winHeight: number,
      sillHeight: number,
      originX: number,
      originY: number,
      originZ: number,
      isAlongX: boolean
    ) => {
      const leftW = Math.max(0, winStart);
      const rightW = Math.max(0, wallLength - (winStart + winWidth));
      const lintelH = Math.max(0, wallHeight - (sillHeight + winHeight));

      if (leftW > 0.05) {
        const geo = isAlongX
          ? new THREE.BoxGeometry(leftW, wallHeight, wallThickness)
          : new THREE.BoxGeometry(wallThickness, wallHeight, leftW);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(
          isAlongX ? originX + leftW / 2 : originX,
          originY + wallHeight / 2,
          isAlongX ? originZ : originZ + leftW / 2
        );
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        wallMeshesRef.current.push({ mesh, fullHeight: wallHeight, originY });
      }

      if (rightW > 0.05) {
        const geo = isAlongX
          ? new THREE.BoxGeometry(rightW, wallHeight, wallThickness)
          : new THREE.BoxGeometry(wallThickness, wallHeight, rightW);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(
          isAlongX ? originX + winStart + winWidth + rightW / 2 : originX,
          originY + wallHeight / 2,
          isAlongX ? originZ : originZ + winStart + winWidth + rightW / 2
        );
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        wallMeshesRef.current.push({ mesh, fullHeight: wallHeight, originY });
      }

      if (sillHeight > 0.05) {
        const geo = isAlongX
          ? new THREE.BoxGeometry(winWidth, sillHeight, wallThickness)
          : new THREE.BoxGeometry(wallThickness, sillHeight, winWidth);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(
          isAlongX ? originX + winStart + winWidth / 2 : originX,
          originY + sillHeight / 2,
          isAlongX ? originZ : originZ + winStart + winWidth / 2
        );
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        wallMeshesRef.current.push({ mesh, fullHeight: sillHeight, originY });
      }

      if (lintelH > 0.05) {
        const geo = isAlongX
          ? new THREE.BoxGeometry(winWidth, lintelH, wallThickness)
          : new THREE.BoxGeometry(wallThickness, lintelH, winWidth);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(
          isAlongX ? originX + winStart + winWidth / 2 : originX,
          originY + sillHeight + winHeight + lintelH / 2,
          isAlongX ? originZ : originZ + winStart + winWidth / 2
        );
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        wallMeshesRef.current.push({ mesh, fullHeight: lintelH, originY: originY + sillHeight + winHeight });
      }

      // Window Glass & Frame
      const glassGeo = isAlongX
        ? new THREE.BoxGeometry(winWidth - 0.1, winHeight - 0.1, 0.08)
        : new THREE.BoxGeometry(0.08, winHeight - 0.1, winWidth - 0.1);
      const glassMesh = new THREE.Mesh(glassGeo, windowGlassMat);
      glassMesh.position.set(
        isAlongX ? originX + winStart + winWidth / 2 : originX,
        originY + sillHeight + winHeight / 2,
        isAlongX ? originZ : originZ + winStart + winWidth / 2
      );
      group.add(glassMesh);

      const frameGeo = isAlongX
        ? new THREE.BoxGeometry(winWidth + 0.2, winHeight + 0.2, wallThickness + 0.1)
        : new THREE.BoxGeometry(wallThickness + 0.1, winHeight + 0.2, winWidth + 0.2);
      const frameMesh = new THREE.Mesh(frameGeo, windowFrameMat);
      frameMesh.position.set(
        isAlongX ? originX + winStart + winWidth / 2 : originX,
        originY + sillHeight + winHeight / 2,
        isAlongX ? originZ : originZ + winStart + winWidth / 2
      );
      group.add(frameMesh);
    };

    // Construct Floors
    model.floors.forEach((floor, fIdx) => {
      const floorGroup = new THREE.Group();
      floorGroup.name = `Floor_${floor.floorNumber}`;
      floorGroups.push(floorGroup);
      scene.add(floorGroup);

      // Floor Plates map & Furniture Group for real-time dynamic customization
      floorPlatesByFloorRef.current[floor.floorNumber] = [];
      const floorFurnGroup = new THREE.Group();
      floorFurnGroup.name = `Furniture_Floor_${floor.floorNumber}`;
      floorGroup.add(floorFurnGroup);
      furnitureGroupsRef.current[floor.floorNumber] = floorFurnGroup;

      const slabThickness = 0.8;
      const floorHeight = 10;
      // Watertight vertical elevations:
      // Floor 0: slab at [0, 0.8], floor base = 0.8, walls at [0.8, 10.8]
      // Floor 1: slab at [10.8, 11.6], floor base = 11.6, walls at [11.6, 21.6]
      // Floor 2: slab at [21.6, 22.4], floor base = 22.4, walls at [22.4, 32.4]
      const slabBaseY = fIdx * (floorHeight + slabThickness);
      const floorBaseY = slabBaseY + slabThickness;
      const isTerrace = floor.floorNumber === 3 || floor.name.toLowerCase().includes("terrace");

      const floorFp = getFloorFootprint(floor.rooms);

      // Concrete Floor Slab conforming accurately to floor footprint
      if (fIdx === 0) {
        // Ground Floor Plinth Slab & Foundation Skirt (conforming to ground floor footprint with crisp 0.6ft plinth reveal)
        const slabW = floorFp.width + 1.2;
        const slabD = floorFp.depth + 1.2;
        const slabGeo = new THREE.BoxGeometry(slabW, slabThickness, slabD);
        const slabMesh = new THREE.Mesh(slabGeo, plinthSkirtMat);
        slabMesh.position.set(floorFp.centerX, slabBaseY + slabThickness / 2, floorFp.centerZ);
        slabMesh.receiveShadow = true;
        slabMesh.castShadow = true;
        floorGroup.add(slabMesh);

        // Ground Floor Foundation Plinth Skirt Band
        const skirtGeo = new THREE.BoxGeometry(slabW + 0.3, slabThickness, slabD + 0.3);
        const skirtMesh = new THREE.Mesh(skirtGeo, plinthSkirtMat);
        skirtMesh.position.set(floorFp.centerX, slabBaseY + slabThickness / 2, floorFp.centerZ);
        skirtMesh.receiveShadow = true;
        floorGroup.add(skirtMesh);

        // Modern Entrance Porch Canopy & Columns
        const canopyRoom = floor.rooms.find((r) => r.type === "parking" || r.id.includes("parking") || r.id.includes("foyer"));
        const canopyX = canopyRoom ? canopyRoom.x : floorFp.minX;
        const canopyZ = canopyRoom ? canopyRoom.z : floorFp.minZ;
        const canopyW = canopyRoom ? canopyRoom.width : 10;
        const canopyD = canopyRoom ? Math.min(canopyRoom.depth, 7) : 6;
        const canopyGeo = new THREE.BoxGeometry(canopyW + 0.6, 0.45, canopyD + 0.6);
        const canopyMesh = new THREE.Mesh(canopyGeo, fasciaBandMat);
        canopyMesh.position.set(canopyX + canopyW / 2, floorBaseY + floorHeight - 0.25, canopyZ + canopyD / 2);
        canopyMesh.castShadow = true;
        floorGroup.add(canopyMesh);

        // Entrance Columns
        [-canopyW / 2 + 0.8, canopyW / 2 - 0.8].forEach((cx) => {
          const colGeo = new THREE.CylinderGeometry(0.35, 0.35, floorHeight - 0.45, 16);
          const colMesh = new THREE.Mesh(colGeo, columnMat);
          colMesh.position.set(canopyX + canopyW / 2 + cx, floorBaseY + (floorHeight - 0.45) / 2, canopyZ + 0.6);
          colMesh.castShadow = true;
          colMesh.receiveShadow = true;
          floorGroup.add(colMesh);
        });

        // Front Grand Pivot Door with Sleek Metal Handle
        const livingRoom = floor.rooms.find((r) => r.type === "living" || r.id.includes("living"));
        const doorX = livingRoom ? livingRoom.x + 2.5 : floorFp.centerX;
        const doorZ = livingRoom ? livingRoom.z : floorFp.minZ;
        const pivotDoorGroup = new THREE.Group();
        const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 8.0, 0.25), pivotDoorMat);
        doorLeaf.position.set(0, 4.0, 0);
        doorLeaf.castShadow = true;
        pivotDoorGroup.add(doorLeaf);

        const handleGeo = new THREE.CylinderGeometry(0.04, 0.04, 4.5, 12);
        const handleMesh = new THREE.Mesh(handleGeo, doorHandleMat);
        handleMesh.position.set(1.4, 4.2, 0.18);
        pivotDoorGroup.add(handleMesh);

        pivotDoorGroup.position.set(doorX, floorBaseY, doorZ);
        floorGroup.add(pivotDoorGroup);
      } else {
        // Upper Intermediate Floor Slab: snugly supporting upper rooms and lower footprint
        const prevFp = getFloorFootprint(model.floors[fIdx - 1].rooms);
        const minX = Math.min(floorFp.minX, prevFp.minX) - 0.4;
        const maxX = Math.max(floorFp.maxX, prevFp.maxX) + 0.4;
        const minZ = Math.min(floorFp.minZ, prevFp.minZ) - 0.4;
        const maxZ = Math.max(floorFp.maxZ, prevFp.maxZ) + 0.4;
        const slabW = maxX - minX;
        const slabD = maxZ - minZ;
        const slabCenterX = (minX + maxX) / 2;
        const slabCenterZ = (minZ + maxZ) / 2;

        const slabGeo = new THREE.BoxGeometry(slabW, slabThickness, slabD);
        const slabMesh = new THREE.Mesh(slabGeo, stuccoWallMat);
        slabMesh.position.set(slabCenterX, slabBaseY + slabThickness / 2, slabCenterZ);
        slabMesh.receiveShadow = true;
        slabMesh.castShadow = true;
        floorGroup.add(slabMesh);

        // Architectural Fascia Trim Band around Intermediate Slab Edge
        const fasciaGeo = new THREE.BoxGeometry(slabW + 0.1, slabThickness + 0.05, slabD + 0.1);
        const fasciaMesh = new THREE.Mesh(fasciaGeo, fasciaBandMat);
        fasciaMesh.position.set(slabCenterX, slabBaseY + slabThickness / 2, slabCenterZ);
        floorGroup.add(fasciaMesh);
      }

      // Rooms & Partitions (per-floor cloned interior materials for independent floor customization)
      const floorInteriorWallMat = interiorWallMat.clone();
      interiorWallMatsByFloorRef.current[floor.floorNumber] = floorInteriorWallMat;
      const floorMarbleMat = marbleFloorMat.clone();
      const floorWoodMat = woodFloorMat.clone();
      const floorTileMat = tileFloorMat.clone();
      const floorBathroomTileMat = tileFloorMat.clone();
      bathroomTileMatsByFloorRef.current[floor.floorNumber] = floorBathroomTileMat;
      const floorCeilingMat = baseCeilingMat.clone();
      ceilingMatsByFloorRef.current[floor.floorNumber] = floorCeilingMat;

      floor.rooms.forEach((room) => {
        if (room.type === "pool") return; // Outdoor pool is rendered by the dedicated pool complex in the backyard

        const rW = room.width;
        const rD = room.depth;
        const rH = isTerrace
          ? room.name.toLowerCase().includes("mumty") || room.name.toLowerCase().includes("stair")
            ? 8
            : 3.5
          : 10;
        const centerX = room.x + rW / 2;
        const centerZ = room.z + rD / 2;
        const centerY = floorBaseY + rH / 2;

        // Interior Warm Ambient Light
        const pLight = new THREE.PointLight(0xffeedd, 1.2, 18);
        pLight.position.set(centerX, floorBaseY + rH * 0.85, centerZ);
        floorGroup.add(pLight);
        interiorLights.push(pLight);

        // Room Flooring Plate with appropriate procedural texture
        let selectedRoomMat = floorMarbleMat;
        if (room.type === "bedroom") selectedRoomMat = floorWoodMat;
        else if (room.type === "bathroom") selectedRoomMat = floorBathroomTileMat;
        else if (room.type === "kitchen" || room.type === "terrace") selectedRoomMat = floorTileMat;

        const roomFloorGeo = new THREE.PlaneGeometry(rW - 0.2, rD - 0.2);
        const roomFloorMesh = new THREE.Mesh(roomFloorGeo, selectedRoomMat);
        roomFloorMesh.rotation.x = -Math.PI / 2;
        roomFloorMesh.position.set(centerX, floorBaseY + 0.02, centerZ);
        roomFloorMesh.receiveShadow = true;
        floorGroup.add(roomFloorMesh);
        if (floorPlatesByFloorRef.current[floor.floorNumber] && room.type !== "bathroom") {
          floorPlatesByFloorRef.current[floor.floorNumber].push(selectedRoomMat);
        }

        // Room Ceiling Plane (hidden in 2D/3D Plan and Cutaway modes; customizable via ceilingColor)
        if (!isTerrace && room.type !== "balcony" && room.type !== "terrace") {
          const ceilingMesh = new THREE.Mesh(new THREE.PlaneGeometry(rW - 0.2, rD - 0.2), floorCeilingMat);
          ceilingMesh.rotation.x = Math.PI / 2;
          ceilingMesh.position.set(centerX, floorBaseY + rH - 0.04, centerZ);
          floorGroup.add(ceilingMesh);
          ceilingMeshesRef.current.push(ceilingMesh);
        }

        // Wall construction with real openings and exterior/interior separation
        const wallThickness = 0.5;
        const isExtFront = Math.abs(room.z - floorFp.minZ) < 0.3;
        const isExtBack = Math.abs((room.z + rD) - floorFp.maxZ) < 0.3;
        const isExtLeft = Math.abs(room.x - floorFp.minX) < 0.3;
        const isExtRight = Math.abs((room.x + rW) - floorFp.maxX) < 0.3;

        const frontWallMat = isExtFront ? exteriorWallMat : floorInteriorWallMat;
        const backWallMat = isExtBack ? exteriorWallMat : floorInteriorWallMat;
        const leftWallMat = isExtLeft ? exteriorWallMat : floorInteriorWallMat;
        const rightWallMat = isExtRight ? exteriorWallMat : floorInteriorWallMat;

        // Front Wall
        const frontDoor = room.doors?.find((d) => d.wall === "front");
        const frontWin = room.windows?.find((w) => w.wall === "front");
        if (frontDoor) {
          const dStart = (rW - frontDoor.width) / 2;
          buildWallWithDoorOpening(floorGroup, frontWallMat, rW, rH, wallThickness, dStart, frontDoor.width, 7, room.x, floorBaseY, room.z, true);
        } else if (frontWin) {
          const wStart = (rW - frontWin.width) / 2;
          buildWallWithWindowOpening(floorGroup, frontWallMat, rW, rH, wallThickness, wStart, frontWin.width, frontWin.height, 3, room.x, floorBaseY, room.z, true);
        } else {
          const frontWallGeo = new THREE.BoxGeometry(rW, rH, wallThickness);
          const frontWall = new THREE.Mesh(frontWallGeo, frontWallMat);
          frontWall.position.set(centerX, centerY, room.z);
          frontWall.castShadow = true;
          frontWall.receiveShadow = true;
          floorGroup.add(frontWall);
          wallMeshesRef.current.push({ mesh: frontWall, fullHeight: rH, originY: floorBaseY, floorIndex: fIdx });
        }

        // Back Wall
        const backDoor = room.doors?.find((d) => d.wall === "back");
        const backWin = room.windows?.find((w) => w.wall === "back");
        if (backDoor) {
          const dStart = (rW - backDoor.width) / 2;
          buildWallWithDoorOpening(floorGroup, backWallMat, rW, rH, wallThickness, dStart, backDoor.width, 7, room.x, floorBaseY, room.z + rD, true);
        } else if (backWin) {
          const wStart = (rW - backWin.width) / 2;
          buildWallWithWindowOpening(floorGroup, backWallMat, rW, rH, wallThickness, wStart, backWin.width, backWin.height, 3, room.x, floorBaseY, room.z + rD, true);
        } else {
          const backWallGeo = new THREE.BoxGeometry(rW, rH, wallThickness);
          const backWall = new THREE.Mesh(backWallGeo, backWallMat);
          backWall.position.set(centerX, centerY, room.z + rD);
          backWall.castShadow = true;
          backWall.receiveShadow = true;
          floorGroup.add(backWall);
          wallMeshesRef.current.push({ mesh: backWall, fullHeight: rH, originY: floorBaseY, floorIndex: fIdx });
        }

        // Left Wall
        const leftDoor = room.doors?.find((d) => d.wall === "left");
        const leftWin = room.windows?.find((w) => w.wall === "left");
        if (leftDoor) {
          const dStart = (rD - leftDoor.width) / 2;
          buildWallWithDoorOpening(floorGroup, leftWallMat, rD, rH, wallThickness, dStart, leftDoor.width, 7, room.x, floorBaseY, room.z, false);
        } else if (leftWin) {
          const wStart = (rD - leftWin.width) / 2;
          buildWallWithWindowOpening(floorGroup, leftWallMat, rD, rH, wallThickness, wStart, leftWin.width, leftWin.height, 3, room.x, floorBaseY, room.z, false);
        } else {
          const leftWallGeo = new THREE.BoxGeometry(wallThickness, rH, rD);
          const leftWall = new THREE.Mesh(leftWallGeo, leftWallMat);
          leftWall.position.set(room.x, centerY, centerZ);
          leftWall.castShadow = true;
          leftWall.receiveShadow = true;
          floorGroup.add(leftWall);
          wallMeshesRef.current.push({ mesh: leftWall, fullHeight: rH, originY: floorBaseY, floorIndex: fIdx });
        }

        // Right Wall
        const rightDoor = room.doors?.find((d) => d.wall === "right");
        const rightWin = room.windows?.find((w) => w.wall === "right");
        if (rightDoor) {
          const dStart = (rD - rightDoor.width) / 2;
          buildWallWithDoorOpening(floorGroup, rightWallMat, rD, rH, wallThickness, dStart, rightDoor.width, 7, room.x + rW, floorBaseY, room.z, false);
        } else if (rightWin) {
          const wStart = (rD - rightWin.width) / 2;
          buildWallWithWindowOpening(floorGroup, rightWallMat, rD, rH, wallThickness, wStart, rightWin.width, rightWin.height, 3, room.x + rW, floorBaseY, room.z, false);
        } else {
          const rightWallGeo = new THREE.BoxGeometry(wallThickness, rH, rD);
          const rightWall = new THREE.Mesh(rightWallGeo, rightWallMat);
          rightWall.position.set(room.x + rW, centerY, centerZ);
          rightWall.castShadow = true;
          rightWall.receiveShadow = true;
          floorGroup.add(rightWall);
          wallMeshesRef.current.push({ mesh: rightWall, fullHeight: rH, originY: floorBaseY, floorIndex: fIdx });
        }

        // Architectural Balcony Glass Railing & Teak Louver Soffit
        if (room.type === "balcony") {
          const railGeo = new THREE.BoxGeometry(rW, 3.5, 0.1);
          const railMesh = new THREE.Mesh(railGeo, windowGlassMat);
          railMesh.position.set(centerX, floorBaseY + 1.75, room.z);
          floorGroup.add(railMesh);
          wallMeshesRef.current.push({ mesh: railMesh, fullHeight: 3.5, originY: floorBaseY, floorIndex: fIdx });

          const capMesh = new THREE.Mesh(new THREE.BoxGeometry(rW + 0.2, 0.2, 0.28), balconyRailingMat);
          capMesh.position.set(centerX, floorBaseY + 3.5, room.z);
          floorGroup.add(capMesh);

          const soffit = new THREE.Mesh(new THREE.BoxGeometry(rW, 0.25, 3), teakLouverMat);
          soffit.position.set(centerX, floorBaseY + 9.8, room.z + 1.5);
          floorGroup.add(soffit);
        }

        // --- AUTHENTIC PROCEDURAL 3D ARCHITECTURAL FURNITURE ---
        if (showFurniture) {
          const roomFurn = buildRoomFurniture({
            style: customizations.furniture.style,
            primaryColor: customizations.furniture.primaryColor,
            accentColor: customizations.furniture.accentColor,
            woodTone: customizations.furniture.woodTone,
            kitchenCabinetColor: customizations.interior.kitchenCabinetColor,
            roomType: room.type,
            roomX: room.x,
            roomZ: room.z,
            roomWidth: room.width,
            roomDepth: room.depth,
            floorBaseY,
            isMaster: room.id.includes("master") || room.name.toLowerCase().includes("master"),
          });
          floorFurnGroup.add(roomFurn);
        }
      });

      // Cantilevered RCC Dog-Legged Staircase connecting floors
      if (model.staircase && fIdx < model.floors.length - 1) {
        const stairGroup = new THREE.Group();
        const stairX = model.staircase.x ?? 2;
        const stairZ = model.staircase.z ?? 16;
        const stairW = model.staircase.width ?? 6.5;
        const stairD = model.staircase.depth ?? 10;
        const numSteps = 16;
        const totalRise = floorHeight + slabThickness;
        const riserH = totalRise / numSteps;
        const treadD = stairD / (numSteps / 2);

        // Continuous Concrete Structural Waist Slab under Flight 1
        const waistLen = Math.sqrt(Math.pow((numSteps / 2) * treadD, 2) + Math.pow(totalRise / 2, 2));
        const waistAngle = Math.atan2(totalRise / 2, (numSteps / 2) * treadD);
        const waistGeo1 = new THREE.BoxGeometry(stairW / 2 - 0.1, 0.45, waistLen);
        const waistMesh1 = new THREE.Mesh(waistGeo1, plinthSkirtMat);
        waistMesh1.rotation.x = waistAngle;
        waistMesh1.position.set(
          stairX + stairW / 4,
          floorBaseY + totalRise / 4 - 0.25,
          stairZ + ((numSteps / 2) * treadD) / 2
        );
        waistMesh1.castShadow = true;
        stairGroup.add(waistMesh1);

        // Flight 1: Steps rising
        for (let s = 0; s < numSteps / 2; s++) {
          const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(stairW / 2 - 0.1, riserH, treadD), marbleFloorMat);
          stepMesh.position.set(
            stairX + stairW / 4,
            floorBaseY + s * riserH + riserH / 2,
            stairZ + s * treadD + treadD / 2
          );
          stepMesh.castShadow = true;
          stepMesh.receiveShadow = true;
          stairGroup.add(stepMesh);
        }

        // Mid-Landing Slab
        const landingMesh = new THREE.Mesh(new THREE.BoxGeometry(stairW, 0.6, treadD * 2), marbleFloorMat);
        landingMesh.position.set(stairX + stairW / 2, floorBaseY + totalRise / 2 - 0.3, stairZ + stairD - 1);
        landingMesh.castShadow = true;
        stairGroup.add(landingMesh);

        // Continuous Concrete Structural Waist Slab under Flight 2
        const waistGeo2 = new THREE.BoxGeometry(stairW / 2 - 0.1, 0.45, waistLen);
        const waistMesh2 = new THREE.Mesh(waistGeo2, plinthSkirtMat);
        waistMesh2.rotation.x = -waistAngle;
        waistMesh2.position.set(
          stairX + (stairW * 3) / 4,
          floorBaseY + (totalRise * 3) / 4 - 0.25,
          stairZ + stairD - 2 - ((numSteps / 2) * treadD) / 2
        );
        waistMesh2.castShadow = true;
        stairGroup.add(waistMesh2);

        // Flight 2: Steps rising to next floor
        for (let s = 0; s < numSteps / 2; s++) {
          const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(stairW / 2 - 0.1, riserH, treadD), marbleFloorMat);
          stepMesh.position.set(
            stairX + (stairW * 3) / 4,
            floorBaseY + totalRise / 2 + s * riserH + riserH / 2,
            stairZ + stairD - 2 - s * treadD
          );
          stepMesh.castShadow = true;
          stepMesh.receiveShadow = true;
          stairGroup.add(stepMesh);
        }

        // Glass Handrail
        const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.2, stairD), windowGlassMat);
        handrail.position.set(stairX + stairW / 2, floorBaseY + totalRise / 2, stairZ + stairD / 2);
        stairGroup.add(handrail);

        floorGroup.add(stairGroup);
      }
    });

    // Monolithic Roof & Rooftop Terrace Architecture
    const roofGroup = new THREE.Group();
    roofGroup.name = "Roof_Terrace_Structure";
    roofGroupRef.current = roofGroup;
    scene.add(roofGroup);

    const roofSlabThickness = 0.8;
    const roofFloorHeight = 10;
    const numEnclosedFloors = model.floors.length;
    const roofBaseY = numEnclosedFloors * (roofFloorHeight + roofSlabThickness);
    const roofTopY = roofBaseY + roofSlabThickness;

    // 1. Monolithic Roof Slab with 0.8ft Modern Cantilevered Overhang hugging the building footprint
    const roofOverhang = 0.8;
    const roofW = bldgFp.width + roofOverhang * 2;
    const roofD = bldgFp.depth + roofOverhang * 2;
    const roofCenterX = bldgFp.centerX;
    const roofCenterZ = bldgFp.centerZ;

    const roofSlabGeo = new THREE.BoxGeometry(roofW, roofSlabThickness, roofD);
    const roofSlabMesh = new THREE.Mesh(roofSlabGeo, stuccoWallMat);
    roofSlabMatRef.current = stuccoWallMat;
    roofSlabMesh.position.set(roofCenterX, roofBaseY + roofSlabThickness / 2, roofCenterZ);
    roofSlabMesh.castShadow = true;
    roofSlabMesh.receiveShadow = true;
    roofGroup.add(roofSlabMesh);

    // Fascia Band Trim around Roof Slab Edge
    const roofFasciaGeo = new THREE.BoxGeometry(roofW + 0.08, roofSlabThickness + 0.05, roofD + 0.08);
    const roofFasciaMesh = new THREE.Mesh(roofFasciaGeo, fasciaBandMat);
    roofFasciaMesh.position.set(roofCenterX, roofBaseY + roofSlabThickness / 2, roofCenterZ);
    roofGroup.add(roofFasciaMesh);

    // Finished Terrace Floor Plate
    const terraceTileMesh = new THREE.Mesh(new THREE.PlaneGeometry(roofW - 0.4, roofD - 0.4), tileFloorMat);
    terraceTileMesh.rotation.x = -Math.PI / 2;
    terraceTileMesh.position.set(roofCenterX, roofTopY + 0.02, roofCenterZ);
    terraceTileMesh.receiveShadow = true;
    roofGroup.add(terraceTileMesh);

    // 2. Continuous 3.5ft Roof Parapet Wall with Coping Cap
    const parapetH = 3.5;
    const parapetThick = 0.5;
    const parapetCenterY = roofTopY + parapetH / 2;

    const frontZ = bldgFp.minZ - roofOverhang + parapetThick / 2;
    const backZ = bldgFp.maxZ + roofOverhang - parapetThick / 2;
    const leftX = bldgFp.minX - roofOverhang + parapetThick / 2;
    const rightX = bldgFp.maxX + roofOverhang - parapetThick / 2;

    // Front Parapet
    const pFrontGeo = new THREE.BoxGeometry(roofW, parapetH, parapetThick);
    const pFront = new THREE.Mesh(pFrontGeo, stuccoWallMat);
    pFront.position.set(roofCenterX, parapetCenterY, frontZ);
    pFront.castShadow = true;
    roofGroup.add(pFront);

    // Back Parapet
    const pBackGeo = new THREE.BoxGeometry(roofW, parapetH, parapetThick);
    const pBack = new THREE.Mesh(pBackGeo, stuccoWallMat);
    pBack.position.set(roofCenterX, parapetCenterY, backZ);
    pBack.castShadow = true;
    roofGroup.add(pBack);

    // Left Parapet
    const pLeftGeo = new THREE.BoxGeometry(parapetThick, parapetH, roofD);
    const pLeft = new THREE.Mesh(pLeftGeo, stuccoWallMat);
    pLeft.position.set(leftX, parapetCenterY, roofCenterZ);
    pLeft.castShadow = true;
    roofGroup.add(pLeft);

    // Right Parapet
    const pRightGeo = new THREE.BoxGeometry(parapetThick, parapetH, roofD);
    const pRight = new THREE.Mesh(pRightGeo, stuccoWallMat);
    pRight.position.set(rightX, parapetCenterY, roofCenterZ);
    pRight.castShadow = true;
    roofGroup.add(pRight);

    // Parapet Coping Stones (Capping band on top of parapet at Y = 25.9 ft)
    const copingThick = 0.15;
    const copingW = 0.7;
    const copingY = roofTopY + parapetH + copingThick / 2;

    const cFront = new THREE.Mesh(new THREE.BoxGeometry(roofW + 0.2, copingThick, copingW), parapetCopingMat);
    cFront.position.set(roofCenterX, copingY, frontZ);
    roofGroup.add(cFront);

    const cBack = new THREE.Mesh(new THREE.BoxGeometry(roofW + 0.2, copingThick, copingW), parapetCopingMat);
    cBack.position.set(roofCenterX, copingY, backZ);
    roofGroup.add(cBack);

    const cLeft = new THREE.Mesh(new THREE.BoxGeometry(copingW, copingThick, roofD + 0.2), parapetCopingMat);
    cLeft.position.set(leftX, copingY, roofCenterZ);
    roofGroup.add(cLeft);

    const cRight = new THREE.Mesh(new THREE.BoxGeometry(copingW, copingThick, roofD + 0.2), parapetCopingMat);
    cRight.position.set(rightX, copingY, roofCenterZ);
    roofGroup.add(cRight);

    // 3. Staircase Headroom / Mumty Tower on Roof
    const mumtyX = model.staircase?.x ?? 2;
    const mumtyZ = model.staircase?.z ?? 16;
    const mumtyW = (model.staircase?.width ?? 6.5) + 0.6;
    const mumtyD = (model.staircase?.depth ?? 10) + 0.6;
    const mumtyH = 8.0;
    const mumtyBaseY = roofTopY;
    const mumtyCenterY = mumtyBaseY + mumtyH / 2;

    // Mumty Back Wall
    const mumtyBack = new THREE.Mesh(new THREE.BoxGeometry(mumtyW, mumtyH, 0.5), stuccoWallMat);
    mumtyBack.position.set(mumtyX + mumtyW / 2, mumtyCenterY, mumtyZ + mumtyD);
    mumtyBack.castShadow = true;
    roofGroup.add(mumtyBack);

    // Mumty Left Wall
    const mumtyLeft = new THREE.Mesh(new THREE.BoxGeometry(0.5, mumtyH, mumtyD), stuccoWallMat);
    mumtyLeft.position.set(mumtyX, mumtyCenterY, mumtyZ + mumtyD / 2);
    mumtyLeft.castShadow = true;
    roofGroup.add(mumtyLeft);

    // Mumty Right Wall
    const mumtyRight = new THREE.Mesh(new THREE.BoxGeometry(0.5, mumtyH, mumtyD), stuccoWallMat);
    mumtyRight.position.set(mumtyX + mumtyW, mumtyCenterY, mumtyZ + mumtyD / 2);
    mumtyRight.castShadow = true;
    roofGroup.add(mumtyRight);

    // Mumty Front Wall with Weatherproof Access Door
    buildWallWithDoorOpening(roofGroup, stuccoWallMat, mumtyW, mumtyH, 0.5, 0.8, 3.2, 7.0, mumtyX, mumtyBaseY, mumtyZ, true);

    // Mumty Roof Slab
    const mumtyRoofGeo = new THREE.BoxGeometry(mumtyW + 0.8, 0.5, mumtyD + 0.8);
    const mumtyRoofMesh = new THREE.Mesh(mumtyRoofGeo, fasciaBandMat);
    mumtyRoofMesh.position.set(mumtyX + mumtyW / 2, mumtyBaseY + mumtyH + 0.25, mumtyZ + mumtyD / 2);
    mumtyRoofMesh.castShadow = true;
    roofGroup.add(mumtyRoofMesh);

    // Overhead Water Tank on Mumty Roof
    const tankGeo = new THREE.CylinderGeometry(1.6, 1.6, 3.5, 20);
    const tankMesh = new THREE.Mesh(tankGeo, new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }));
    tankMesh.position.set(mumtyX + mumtyW / 2, mumtyBaseY + mumtyH + 0.5 + 1.75, mumtyZ + mumtyD / 2);
    tankMesh.castShadow = true;
    roofGroup.add(tankMesh);

    // 4. Rooftop Modern Teak Pergola Trellis (positioned in open terrace opposite of Mumty)
    const pergolaW = Math.min(12.0, bldgFp.width - mumtyW - 2);
    const pergolaD = Math.min(12.0, bldgFp.depth * 0.4);
    const pergolaX = mumtyX > bldgFp.centerX ? bldgFp.minX + 2 : bldgFp.maxX - pergolaW - 2;
    const pergolaZ = bldgFp.minZ + (bldgFp.depth - pergolaD) / 2;
    const postH = 7.0;

    if (pergolaW > 4 && pergolaD > 4) {
      // 4 Corner Posts anchored solidly into the roof slab
      [
        [pergolaX, pergolaZ],
        [pergolaX + pergolaW, pergolaZ],
        [pergolaX, pergolaZ + pergolaD],
        [pergolaX + pergolaW, pergolaZ + pergolaD],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, postH, 0.4), columnMat);
        post.position.set(px, roofTopY + postH / 2, pz);
        post.castShadow = true;
        roofGroup.add(post);
      });

      // Horizontal Teak Trellis Louvers
      for (let b = 0; b < 6; b++) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(pergolaW + 0.8, 0.3, 0.45), teakLouverMat);
        beam.position.set(pergolaX + pergolaW / 2, roofTopY + postH, pergolaZ + b * (pergolaD / 5));
        beam.castShadow = true;
        roofGroup.add(beam);
      }

      // 5. Rooftop Outdoor Lounge Sectional Sofa & Coffee Table
      const outdoorSofa = new THREE.Mesh(new THREE.BoxGeometry(pergolaW - 2, 1.3, 2.5), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }));
      outdoorSofa.position.set(pergolaX + pergolaW / 2, roofTopY + 0.65, pergolaZ + pergolaD / 2);
      outdoorSofa.castShadow = true;
      roofGroup.add(outdoorSofa);

      const outdoorTable = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.8, 2.0), teakLouverMat);
      outdoorTable.position.set(pergolaX + pergolaW / 2, roofTopY + 0.4, pergolaZ + pergolaD / 2 + 2.5);
      outdoorTable.castShadow = true;
      roofGroup.add(outdoorTable);
    }

    // I. Animation Loop
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      // 1. Cinematic Walkthrough Flight Path
      if (isPlayingWalkthrough && model.cameraWalkthroughPath && model.cameraWalkthroughPath.length > 1) {
        const path = model.cameraWalkthroughPath;
        const totalSteps = path.length;
        const currentStep = path[currentWalkthroughIndex];

        camera.position.lerp(new THREE.Vector3(currentStep.x, currentStep.y, currentStep.z), 0.04);
        camera.lookAt(new THREE.Vector3(currentStep.targetX, currentStep.targetY, currentStep.targetZ));

        if (camera.position.distanceTo(new THREE.Vector3(currentStep.x, currentStep.y, currentStep.z)) < 1.2) {
          setCurrentWalkthroughIndex((prev) => (prev + 1) % totalSteps);
          setWalkthroughProgress(Math.round(((currentWalkthroughIndex + 1) / totalSteps) * 100));
        }
      }

      // 2. Interactive First-Person Walkthrough Movement
      if (viewingModeRef.current === "walkthrough") {
        const speed = 0.38;
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);
        dir.y = 0;
        dir.normalize();

        const side = new THREE.Vector3(-dir.z, 0, dir.x);

        if (keysPressedRef.current["KeyW"] || keysPressedRef.current["ArrowUp"]) {
          fpPositionRef.current.addScaledVector(dir, speed);
        }
        if (keysPressedRef.current["KeyS"] || keysPressedRef.current["ArrowDown"]) {
          fpPositionRef.current.addScaledVector(dir, -speed);
        }
        if (keysPressedRef.current["KeyA"] || keysPressedRef.current["ArrowLeft"]) {
          fpPositionRef.current.addScaledVector(side, -speed);
        }
        if (keysPressedRef.current["KeyD"] || keysPressedRef.current["ArrowRight"]) {
          fpPositionRef.current.addScaledVector(side, speed);
        }

        // Clamp to plot boundaries with buffer (allowing front entrance driveway)
        fpPositionRef.current.x = Math.max(1.0, Math.min(plotWidth - 1.0, fpPositionRef.current.x));
        fpPositionRef.current.z = Math.max(-6.0, Math.min(plotLength + 2.0, fpPositionRef.current.z));

        // Staircase elevation ascending & floor tracking
        const inStairArea = fpPositionRef.current.x > 11 && fpPositionRef.current.x < 19 && fpPositionRef.current.z > 5 && fpPositionRef.current.z < 16;
        if (inStairArea) {
          // If on ground floor entering stair, ascend towards first floor
          const progress = Math.max(0, Math.min(1, (fpPositionRef.current.z - 6) / 8));
          if (fpPositionRef.current.y < 12) {
            fpPositionRef.current.y = 5.5 + progress * 10;
          } else if (fpPositionRef.current.y < 22) {
            fpPositionRef.current.y = 15.5 + progress * 10;
          }
        }

        // Identify current floor by elevation
        let currentFloorNum = 0;
        if (fpPositionRef.current.y >= 28) currentFloorNum = 3;
        else if (fpPositionRef.current.y >= 18) currentFloorNum = 2;
        else if (fpPositionRef.current.y >= 8) currentFloorNum = 1;
        setCurrentWalkthroughFloor(currentFloorNum);

        // Find which room the camera is currently inside
        const activeFloorSpec = model.floors.find((f) => f.floorNumber === currentFloorNum) || model.floors[0];
        let foundRoomName = currentFloorNum === 3 ? "Rooftop Sky Lounge" : "Entrance Foyer & Portico";
        if (activeFloorSpec) {
          for (const rm of activeFloorSpec.rooms) {
            if (
              fpPositionRef.current.x >= rm.x &&
              fpPositionRef.current.x <= rm.x + rm.width &&
              fpPositionRef.current.z >= rm.z &&
              fpPositionRef.current.z <= rm.z + rm.depth
            ) {
              foundRoomName = rm.name;
              break;
            }
          }
        }
        setCurrentWalkthroughRoomName(foundRoomName);

        camera.position.copy(fpPositionRef.current);
        setCurrentFpPos({
          x: Math.round(fpPositionRef.current.x),
          z: Math.round(fpPositionRef.current.z),
          floor: currentFloorNum,
        });
      }

      // 3. Exploded View Vertical Separation
      floorGroups.forEach((fg, idx) => {
        const targetY = (explodedViewOffset / 100) * idx * 12;
        fg.position.y = THREE.MathUtils.lerp(fg.position.y, targetY, 0.1);
      });
      if (roofGroupRef.current) {
        const targetRoofY = (explodedViewOffset / 100) * floorGroups.length * 12;
        roofGroupRef.current.position.y = THREE.MathUtils.lerp(roofGroupRef.current.position.y, targetRoofY, 0.1);
      }

      renderer.render(scene, camera);
    };

    animate();

    // Mouse & Touch Orbit Event Handlers
    const handleMouseDown = (e: MouseEvent) => {
      if (viewingModeRef.current === "walkthrough") {
        if (!isPointerLockedRef.current && canvasRef.current) {
          canvasRef.current.requestPointerLock?.();
        }
        return;
      }
      isDraggingRef.current = true;
      prevMousePosRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (viewingModeRef.current === "walkthrough") {
        if (isPointerLockedRef.current || e.buttons === 1) {
          const movementX = e.movementX || e.clientX - prevMousePosRef.current.x;
          const movementY = e.movementY || e.clientY - prevMousePosRef.current.y;
          fpYawRef.current -= movementX * 0.003;
          fpPitchRef.current = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, fpPitchRef.current - movementY * 0.003));

          const euler = new THREE.Euler(fpPitchRef.current, fpYawRef.current, 0, "YXZ");
          camera.quaternion.setFromEuler(euler);
        }
        prevMousePosRef.current = { x: e.clientX, y: e.clientY };
        return;
      }

      if (!isDraggingRef.current) return;
      const deltaX = e.clientX - prevMousePosRef.current.x;
      const deltaY = e.clientY - prevMousePosRef.current.y;

      cameraAngleRef.current.theta -= deltaX * 0.008;
      cameraAngleRef.current.phi = Math.max(0.1, Math.min(Math.PI / 2 - 0.05, cameraAngleRef.current.phi - deltaY * 0.008));
      updateOrbitCamera();
      prevMousePosRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    const handleWheel = (e: WheelEvent) => {
      if (viewingModeRef.current === "walkthrough") return;
      e.preventDefault();
      cameraAngleRef.current.radius = Math.max(15, Math.min(120, cameraAngleRef.current.radius + e.deltaY * 0.05));
      updateOrbitCamera();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressedRef.current[e.code] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current[e.code] = false;
    };

    const handlePointerLockChange = () => {
      isPointerLockedRef.current = document.pointerLockElement === canvasRef.current;
    };

    const domElement = renderer.domElement;
    domElement.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    domElement.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    document.addEventListener("pointerlockchange", handlePointerLockChange);

    const handleResize = () => {
      if (!mountRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = mountRef.current.clientWidth;
      const h = mountRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    return () => {
      cancelAnimationFrame(animationFrameId);
      ro.disconnect();
      domElement.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      domElement.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      document.removeEventListener("pointerlockchange", handlePointerLockChange);
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [model, updateOrbitCamera]);

  // 2. Adjust Camera & Visibility Based on Selected Viewing Mode
  useEffect(() => {
    if (!cameraRef.current) return;
    const plotWidth = model.plotWidthFt || 20;
    const plotLength = model.plotLengthFt || 25;

    const bldgFp = getBuildingFootprint(model.floors);
    const activeFloor = selectedFloor !== null && selectedFloor !== undefined ? selectedFloor : 0;

    if (viewingMode === "floor_plan_2d") {
      // Direct Top-Down 2D Architectural Plan View
      cameraAngleRef.current = { theta: 0, phi: 0.01, radius: 44 };
      cameraTargetRef.current.set(bldgFp.centerX, activeFloor * 10.8 + 5, bldgFp.centerZ);
      updateOrbitCamera();
      if (roofGroupRef.current) roofGroupRef.current.visible = false;
      ceilingMeshesRef.current.forEach((m) => (m.visible = false));
      // Isolate active floor to prevent overlapping floors
      floorGroupsRef.current.forEach((fg, idx) => {
        fg.visible = idx === activeFloor;
      });
      wallMeshesRef.current.forEach(({ mesh, originY, floorIndex }) => {
        if (floorIndex === activeFloor) {
          mesh.scale.y = 0.4;
          mesh.position.y = originY + 2;
        } else {
          mesh.scale.y = 1;
          mesh.position.y = originY + 5;
        }
      });
    } else if (viewingMode === "floor_plan_3d") {
      // Furnished 3D Floor Plan (Isometric 45° with 3.5ft cutaway walls for complete interior visibility)
      cameraAngleRef.current = { theta: Math.PI / 4, phi: Math.PI / 4, radius: 38 };
      cameraTargetRef.current.set(bldgFp.centerX, activeFloor * 10.8 + 5.4, bldgFp.centerZ);
      updateOrbitCamera();
      if (roofGroupRef.current) roofGroupRef.current.visible = false;
      ceilingMeshesRef.current.forEach((m) => (m.visible = false));
      // Isolate active floor in 3D floor plan mode so upper floors never float in mid-air
      floorGroupsRef.current.forEach((fg, idx) => {
        fg.visible = idx === activeFloor;
      });
      wallMeshesRef.current.forEach(({ mesh, originY, floorIndex }) => {
        if (floorIndex === activeFloor) {
          mesh.scale.y = 0.35; // 3.5 ft cutaway wall height
          mesh.position.y = originY + 1.75;
        } else {
          mesh.scale.y = 1;
          mesh.position.y = originY + 5;
        }
      });
    } else if (viewingMode === "isometric_cutaway") {
      // Multi-Floor Isometric Cutaway or Single-Floor Cutaway if isolated
      if (selectedFloor !== null && selectedFloor !== undefined) {
        cameraAngleRef.current = { theta: Math.PI / 3.8, phi: Math.PI / 3.2, radius: 38 };
        cameraTargetRef.current.set(bldgFp.centerX, selectedFloor * 10.8 + 5.4, bldgFp.centerZ);
        if (roofGroupRef.current) roofGroupRef.current.visible = false;
        floorGroupsRef.current.forEach((fg, idx) => (fg.visible = idx === selectedFloor));
        wallMeshesRef.current.forEach(({ mesh, fullHeight, originY, floorIndex }) => {
          if (floorIndex === selectedFloor) {
            mesh.scale.y = 0.35;
            mesh.position.y = originY + 1.75;
          } else {
            mesh.scale.y = 1;
            mesh.position.y = originY + fullHeight / 2;
          }
        });
      } else {
        cameraAngleRef.current = { theta: Math.PI / 3.8, phi: Math.PI / 3.2, radius: 55 };
        cameraTargetRef.current.set(bldgFp.centerX, 10, bldgFp.centerZ);
        if (roofGroupRef.current) roofGroupRef.current.visible = false;
        floorGroupsRef.current.forEach((fg) => (fg.visible = true));
        const topFloorIdx = model.floors.length - 1;
        wallMeshesRef.current.forEach(({ mesh, fullHeight, originY, floorIndex }) => {
          if (floorIndex === topFloorIdx) {
            mesh.scale.y = 0.35;
            mesh.position.y = originY + 1.75;
          } else {
            mesh.scale.y = 1;
            mesh.position.y = originY + fullHeight / 2;
          }
        });
      }
      updateOrbitCamera();
      ceilingMeshesRef.current.forEach((m) => (m.visible = false));
    } else if (viewingMode === "exterior_3d") {
      // Full Realistic 3D Exterior Architecture: respects floor isolation if a single floor is selected
      if (selectedFloor !== null && selectedFloor !== undefined) {
        cameraAngleRef.current = { theta: Math.PI / 4, phi: Math.PI / 2.6, radius: 38 };
        cameraTargetRef.current.set(bldgFp.centerX, selectedFloor * 10.8 + 5.4, bldgFp.centerZ);
        const isTopFloor = selectedFloor === model.floors.length - 1;
        if (roofGroupRef.current) roofGroupRef.current.visible = isTopFloor;
        floorGroupsRef.current.forEach((fg, idx) => (fg.visible = idx === selectedFloor));
      } else {
        cameraAngleRef.current = { theta: Math.PI / 4, phi: Math.PI / 2.6, radius: 52 };
        cameraTargetRef.current.set(bldgFp.centerX, Math.max(8, (model.floors.length * 10.8) / 2), bldgFp.centerZ);
        if (roofGroupRef.current) roofGroupRef.current.visible = true;
        floorGroupsRef.current.forEach((fg) => (fg.visible = true));
      }
      updateOrbitCamera();
      ceilingMeshesRef.current.forEach((m) => (m.visible = true));
      // Restore full wall height for all walls across all floors
      wallMeshesRef.current.forEach(({ mesh, fullHeight, originY }) => {
        mesh.scale.y = 1;
        mesh.position.y = originY + fullHeight / 2;
      });
    } else if (viewingMode === "interior_room") {
      // Teleport camera inside selected room
      if (roofGroupRef.current) roofGroupRef.current.visible = true;
      floorGroupsRef.current.forEach((fg) => (fg.visible = true));
      ceilingMeshesRef.current.forEach((m) => (m.visible = true));
      wallMeshesRef.current.forEach(({ mesh, fullHeight, originY }) => {
        mesh.scale.y = 1;
        mesh.position.y = originY + fullHeight / 2;
      });
      teleportToRoomByName(selectedRoomId);
    } else if (viewingMode === "walkthrough") {
      // First-Person Walkthrough at front entrance driveway
      if (roofGroupRef.current) roofGroupRef.current.visible = true;
      floorGroupsRef.current.forEach((fg) => (fg.visible = true));
      ceilingMeshesRef.current.forEach((m) => (m.visible = true));
      wallMeshesRef.current.forEach(({ mesh, fullHeight, originY }) => {
        mesh.scale.y = 1;
        mesh.position.y = originY + fullHeight / 2;
      });
      fpPositionRef.current.set(4.5, 5.5, -4);
      fpPitchRef.current = 0;
      fpYawRef.current = 0;
      if (cameraRef.current) {
        cameraRef.current.position.copy(fpPositionRef.current);
        cameraRef.current.rotation.set(0, 0, 0);
      }
    } else if (viewingMode === "panoramic_360") {
      if (roofGroupRef.current) roofGroupRef.current.visible = true;
      floorGroupsRef.current.forEach((fg) => (fg.visible = true));
      ceilingMeshesRef.current.forEach((m) => (m.visible = true));
      wallMeshesRef.current.forEach(({ mesh, fullHeight, originY }) => {
        mesh.scale.y = 1;
        mesh.position.y = originY + fullHeight / 2;
      });
      fpPositionRef.current.set(plotWidth / 2, 5.5, plotLength / 2);
      if (cameraRef.current) {
        cameraRef.current.position.copy(fpPositionRef.current);
      }
    }
  }, [viewingMode, model, updateOrbitCamera, selectedRoomId, selectedFloor]);

  // 3. Teleport Helper for Interior Room Inspection
  const teleportToRoomByName = (roomId: string) => {
    let targetRoom: RoomSpec | null = null;
    let floorElev = 0;

    for (const floor of model.floors) {
      const r = floor.rooms.find((rm) => rm.id === roomId || rm.name.toLowerCase().includes(roomId));
      if (r) {
        targetRoom = r;
        floorElev = floor.elevationYFt;
        break;
      }
    }

    if (!targetRoom && model.floors[0]?.rooms[0]) {
      targetRoom = model.floors[0].rooms[0];
      floorElev = model.floors[0].elevationYFt;
    }

    if (targetRoom) {
      setSelectedRoomId(targetRoom.id);
      if (onRoomSelect) onRoomSelect(targetRoom);

      const rX = targetRoom.x + targetRoom.width / 2;
      const rZ = targetRoom.z + targetRoom.depth / 2;
      const rY = floorElev + 5.5; // Human eye height

      fpPositionRef.current.set(rX, rY, rZ);

      if (cameraRef.current) {
        cameraRef.current.position.copy(fpPositionRef.current);
        cameraRef.current.lookAt(rX, rY, targetRoom.z + targetRoom.depth);
      }
    }
  };

  // 4. Teleport Walkthrough to Specific Floor
  const handleTeleportWalkthroughToFloor = (floorNum: number) => {
    const floor = model.floors.find((f) => f.floorNumber === floorNum) || model.floors[0];
    const elev = floor.elevationYFt;
    const targetRoom = floor.rooms[0];
    const tx = targetRoom ? targetRoom.x + targetRoom.width / 2 : 4.5;
    const tz = targetRoom ? targetRoom.z + targetRoom.depth / 2 : 6;
    fpPositionRef.current.set(tx, elev + 5.5, tz);
    if (cameraRef.current) {
      cameraRef.current.position.copy(fpPositionRef.current);
    }
    setCurrentWalkthroughFloor(floorNum);
    setCurrentWalkthroughRoomName(targetRoom ? targetRoom.name : floor.name);
  };

  // 5. On-Screen Virtual Navigation Controls (For Mobile & Touch Walkthrough)
  const handleVirtualMove = (direction: "forward" | "backward" | "left" | "right") => {
    if (!cameraRef.current) return;
    const speed = 1.2;
    const dir = new THREE.Vector3();
    cameraRef.current.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();

    const side = new THREE.Vector3(-dir.z, 0, dir.x);

    if (direction === "forward") fpPositionRef.current.addScaledVector(dir, speed);
    if (direction === "backward") fpPositionRef.current.addScaledVector(dir, -speed);
    if (direction === "left") fpPositionRef.current.addScaledVector(side, -speed);
    if (direction === "right") fpPositionRef.current.addScaledVector(side, speed);

    cameraRef.current.position.copy(fpPositionRef.current);
  };

  const handleVirtualLook = (yawDelta: number, pitchDelta: number) => {
    if (!cameraRef.current) return;
    fpYawRef.current += yawDelta;
    fpPitchRef.current = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, fpPitchRef.current + pitchDelta));

    const euler = new THREE.Euler(fpPitchRef.current, fpYawRef.current, 0, "YXZ");
    cameraRef.current.quaternion.setFromEuler(euler);
  };

  // 6. Dynamic Lighting Mode Switcher
  useEffect(() => {
    if (!sunLightRef.current || !ambientLightRef.current || !sceneRef.current) return;
    const scene = sceneRef.current;

    if (lightingMode === "day") {
      scene.background = new THREE.Color(0x060b18);
      ambientLightRef.current.color = new THREE.Color(0xffffff);
      ambientLightRef.current.intensity = 0.85;
      sunLightRef.current.color = new THREE.Color(0xfff7ed);
      sunLightRef.current.intensity = 1.6;
      sunLightRef.current.position.set(38, 56, 32);
      interiorLightsRef.current.forEach((l) => (l.intensity = 0.6));
      exteriorLightsRef.current.forEach((l) => (l.intensity = 0.2));
    } else if (lightingMode === "sunset") {
      scene.background = new THREE.Color(0x1a0d18);
      ambientLightRef.current.color = new THREE.Color(0xffeedd);
      ambientLightRef.current.intensity = 0.5;
      sunLightRef.current.color = new THREE.Color(0xff8833);
      sunLightRef.current.intensity = 1.3;
      sunLightRef.current.position.set(45, 14, 25);
      interiorLightsRef.current.forEach((l) => (l.intensity = 1.3));
      exteriorLightsRef.current.forEach((l) => (l.intensity = 1.5));
    } else {
      // Night Mode
      scene.background = new THREE.Color(0x02050c);
      ambientLightRef.current.color = new THREE.Color(0x334466);
      ambientLightRef.current.intensity = 0.25;
      sunLightRef.current.intensity = 0.05;
      interiorLightsRef.current.forEach((l) => (l.intensity = 1.9));
      exteriorLightsRef.current.forEach((l) => (l.intensity = 2.6));
    }
  }, [lightingMode]);

  // 7. Dynamic Material Updates (triggered explicitly by bottom quick-select dropdowns)
  const handleQuickWallFinishChange = (finish: WallFinish) => {
    setWallFinish(finish);
    const wallColors: Record<WallFinish, string> = {
      white_stucco: "#f8fafc",
      charcoal_slate: "#334155",
      travertine: "#e5d5b7",
      terracotta: "#9a3412",
      red_brick: "#8b3a2b",
    };
    handleExteriorColorChange("mainWallColor", wallColors[finish]);
  };

  const handleQuickFlooringFinishChange = (finish: FlooringFinish) => {
    setFlooringFinish(finish);
    const floorColors: Record<FlooringFinish, string> = {
      marble: "#ffffff",
      oak_wood: "#854d0e",
      vitrified_tile: "#e2e8f0",
      granite: "#1e293b",
    };
    handleInteriorColorChange("flooringColor", floorColors[finish]);
  };

  // 8. Video Recording via Canvas Stream
  const handleStartVideoRecording = () => {
    if (!canvasRef.current) return;
    try {
      const stream = canvasRef.current.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
      recordedChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        setRecordedVideoUrl(url);
      };

      recorder.start();
      setIsRecordingVideo(true);

      // Auto stop after 10 seconds
      setTimeout(() => {
        if (recorder.state === "recording") {
          recorder.stop();
          setIsRecordingVideo(false);
        }
      }, 10000);
    } catch (err) {
      console.error("Video recording not supported:", err);
    }
  };

  // 9. Snapshot Export
  const handleCaptureSnapshot = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${model.architecturalStyle.replace(/\s+/g, "_")}_render.png`;
    a.click();
  };

  // Collect all available rooms across all floors for the quick-jump selector
  const allRooms = model.floors.flatMap((f) => f.rooms.map((r) => ({ ...r, floorName: f.name })));

  return (
    <div className={`relative flex flex-col rounded-2xl overflow-hidden glass-panel border border-slate-800 shadow-2xl ${className}`}>
      {/* Floor-by-Floor View Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 bg-slate-950/95 border-b border-slate-800 backdrop-blur-md z-20">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-white tracking-wide uppercase">
            Floor Level:
          </span>
          <span className="text-[11px] font-mono text-cyan-400/80 hidden md:inline">
            {selectedFloor === null ? "Displaying Complete Assembled Building" : `Isolating Floor ${selectedFloor}`}
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
          <button
            type="button"
            onClick={() => handleFloorSelect(null)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedFloor === null
                ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30 font-bold ring-2 ring-cyan-400"
                : "text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-850 border border-slate-800"
            }`}
          >
            <span>All Floors</span>
            {selectedFloor === null && <span className="w-1.5 h-1.5 rounded-full bg-slate-950 animate-pulse" />}
          </button>

          {[
            { num: 0, label: "Ground Floor (G)", short: "G" },
            { num: 1, label: "First Floor (1st)", short: "1st" },
            { num: 2, label: "Second Floor (2nd)", short: "2nd" },
            { num: 3, label: "Third Floor (3rd)", short: "3rd" },
          ].map((fl) => {
            const floorExists = model.floors.some((f) => f.floorNumber === fl.num);
            const isActive = selectedFloor === fl.num;
            return (
              <button
                key={fl.num}
                type="button"
                disabled={!floorExists}
                onClick={() => floorExists && handleFloorSelect(fl.num)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  !floorExists
                    ? "opacity-35 cursor-not-allowed bg-slate-950 text-slate-600 border border-slate-900"
                    : isActive
                    ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30 font-bold ring-2 ring-cyan-400"
                    : "text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-850 border border-slate-800"
                }`}
                title={!floorExists ? `Floor ${fl.num} not present in this building design` : `Isolate ${fl.label}`}
              >
                <span>{fl.label}</span>
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-slate-950 animate-pulse" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Toolbar: Viewing Modes & Quick Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 p-3.5 bg-slate-950/90 border-b border-slate-800 backdrop-blur-md z-20">
        {/* 7 Viewing Modes Selector */}
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5">
          {[
            { id: "floor_plan_2d" as const, label: "2D Plan", icon: LayoutGrid },
            { id: "floor_plan_3d" as const, label: "3D Plan (Furnished)", icon: Layers },
            { id: "isometric_cutaway" as const, label: "Cutaway", icon: Scissors },
            { id: "exterior_3d" as const, label: "Exterior 3D", icon: Box },
            { id: "interior_room" as const, label: "Room View", icon: Sliders },
            { id: "walkthrough" as const, label: "Walkthrough", icon: Navigation },
            { id: "panoramic_360" as const, label: "360° Pan", icon: Compass },
          ].map((mode) => {
            const Icon = mode.icon;
            const isActive = viewingMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewingMode(mode.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25 font-bold"
                    : "text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {mode.label}
              </button>
            );
          })}
        </div>

        {/* Right Action Icons: Lighting, Video, Snapshot */}
        <div className="flex items-center gap-1.5">
          {/* Lighting Mode Selector */}
          <div className="flex items-center rounded-lg bg-slate-900 p-0.5 border border-slate-800">
            <button
              type="button"
              onClick={() => setLightingMode("day")}
              className={`p-1.5 rounded-md text-xs transition-colors ${lightingMode === "day" ? "bg-amber-500/20 text-amber-400" : "text-slate-400 hover:text-white"}`}
              title="Day Sunlight"
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLightingMode("sunset")}
              className={`p-1.5 rounded-md text-xs transition-colors ${lightingMode === "sunset" ? "bg-orange-500/20 text-orange-400" : "text-slate-400 hover:text-white"}`}
              title="Golden Hour Sunset"
            >
              <Sunset className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLightingMode("night")}
              className={`p-1.5 rounded-md text-xs transition-colors ${lightingMode === "night" ? "bg-indigo-500/20 text-indigo-400" : "text-slate-400 hover:text-white"}`}
              title="Ambient Night"
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* AI Textured .glb Generator / Toggle */}
          <button
            type="button"
            onClick={() => (glbUrl && !isGenerating3d ? setUseAiGlb((v) => !v) : handleGenerateAi3d())}
            disabled={isGenerating3d}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              useAiGlb && glbUrl
                ? "bg-violet-500 text-white border-violet-400 shadow-sm shadow-violet-500/30"
                : "bg-slate-900 hover:bg-slate-800 text-violet-300 border-violet-500/40"
            }`}
            title="Generate or toggle textured AI .glb 3D model (Gemini + Tripo3D)"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isGenerating3d ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">
              {isGenerating3d ? `Generating ${gen3dProgress}%` : glbUrl ? (useAiGlb ? "Viewing AI .glb" : "AI .glb Model") : "Generate AI 3D"}
            </span>
          </button>

          {/* Record 10s Video */}
          <button
            type="button"
            onClick={handleStartVideoRecording}
            disabled={isRecordingVideo}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
              isRecordingVideo
                ? "bg-rose-500 text-white border-rose-500 animate-pulse"
                : "bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800"
            }`}
            title="Record 10s WebM Video Tour"
          >
            <Video className="w-3.5 h-3.5 text-rose-400" />
            <span className="hidden sm:inline">{isRecordingVideo ? "Recording..." : "Video Tour"}</span>
          </button>

          {/* Snapshot 4K PNG */}
          <button
            type="button"
            onClick={handleCaptureSnapshot}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors"
            title="Export High-Res PNG Snapshot"
          >
            <Camera className="w-3.5 h-3.5 text-cyan-400" />
          </button>
        </div>
      </div>

      {/* Sub-Bar for Interior Room Inspection: Quick Room Buttons */}
      {viewingMode === "interior_room" && (
        <div className="flex items-center gap-1.5 px-4 py-2 bg-slate-950/70 border-b border-slate-800/80 overflow-x-auto scrollbar-none z-10">
          <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-widest mr-2 flex items-center gap-1">
            <Sliders className="w-3 h-3" /> Select Room:
          </span>
          {allRooms.map((rm) => (
            <button
              key={rm.id}
              type="button"
              onClick={() => teleportToRoomByName(rm.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                selectedRoomId === rm.id
                  ? "bg-cyan-500 text-slate-950 font-bold shadow-sm"
                  : "bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              {rm.name}
            </button>
          ))}
        </div>
      )}

      {/* Sub-Bar for First-Person Walkthrough: Floor Jump & Instructions */}
      {viewingMode === "walkthrough" && (
        <div className="flex items-center justify-between px-4 py-2 bg-slate-950/70 border-b border-slate-800/80 text-xs z-10">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider flex items-center gap-1">
              <Navigation className="w-3 h-3 text-cyan-400" /> Floor:
            </span>
            {[
              { num: 0, label: "Ground Floor" },
              { num: 1, label: "First Floor" },
              { num: 2, label: "Second Floor" },
              { num: 3, label: "Rooftop Terrace" },
            ].map((fl) => (
              <button
                key={fl.num}
                type="button"
                onClick={() => handleTeleportWalkthroughToFloor(fl.num)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                  currentWalkthroughFloor === fl.num
                    ? "bg-cyan-500 text-slate-950 font-bold"
                    : "bg-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                {fl.label}
              </button>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono text-slate-400">
            <span>Click canvas for Mouse Look • Move: <kbd className="px-1 py-0.5 rounded bg-slate-800 text-cyan-300">W</kbd> <kbd className="px-1 py-0.5 rounded bg-slate-800 text-cyan-300">A</kbd> <kbd className="px-1 py-0.5 rounded bg-slate-800 text-cyan-300">S</kbd> <kbd className="px-1 py-0.5 rounded bg-slate-800 text-cyan-300">D</kbd></span>
          </div>
        </div>
      )}

      {/* AI 3D Fallback Notice */}
      {gen3dError && (
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-amber-500/10 border-b border-amber-500/30 text-amber-200 text-xs">
          <span>{gen3dError}</span>
          <button
            type="button"
            onClick={() => setGen3dError(null)}
            className="text-[11px] font-mono underline hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 3D WebGL Canvas Viewport (AI Textured .glb via @react-three/drei or Parametric JSON Scene) */}
      <div className="relative w-full h-[520px] sm:h-[600px]">
        {useAiGlb && glbUrl && (
          <GlbModelViewer
            url={glbUrl}
            onFallbackToJson={(reason) => {
              setUseAiGlb(false);
              if (reason) setGen3dError(`AI .glb load failed (${reason}). Showing parametric JSON 3D scene.`);
            }}
          />
        )}

        <div
          ref={mountRef}
          className={`${useAiGlb && glbUrl ? "hidden" : "relative w-full h-full"} cursor-grab active:cursor-grabbing bg-radial from-slate-900/50 to-slate-950`}
        />

        {isGenerating3d && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center p-6 z-30">
            <div className="w-full max-w-sm p-5 rounded-2xl bg-slate-900/95 border border-violet-500/40 shadow-2xl space-y-3 text-center">
              <div className="w-9 h-9 mx-auto border-2 border-violet-400/30 border-t-violet-400 rounded-full animate-spin" />
              <div className="text-sm font-bold text-white">Generating Textured 3D Model</div>
              <p className="text-xs text-slate-300">{gen3dStatus}</p>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-300"
                  style={{ width: `${gen3dProgress}%` }}
                />
              </div>
              <div className="text-xs font-mono text-cyan-300">{gen3dProgress}%</div>
            </div>
          </div>
        )}
      </div>

      {/* HUD Overlay in Walkthrough Mode: Mini-Map & Current Room Name */}
      {viewingMode === "walkthrough" && (
        <div className="absolute bottom-4 left-4 p-3 rounded-xl bg-slate-950/85 border border-cyan-500/30 backdrop-blur-md shadow-xl z-20 pointer-events-none">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
            <span className="text-xs font-bold text-white">{currentWalkthroughRoomName}</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
            Elevation: +{Math.round(currentFpPos.floor * 10)} ft • Coordinates: ({currentFpPos.x}&apos;, {currentFpPos.z}&apos;)
          </div>
        </div>
      )}

      {/* On-Screen Mobile Touch D-Pad for Walkthrough */}
      {viewingMode === "walkthrough" && (
        <div className="sm:hidden absolute bottom-4 right-4 flex flex-col items-center gap-1 z-20">
          <button
            type="button"
            onClick={() => handleVirtualMove("forward")}
            className="w-10 h-10 rounded-full bg-slate-900/80 border border-slate-700 flex items-center justify-center text-white active:bg-cyan-500 active:text-slate-950"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleVirtualMove("left")}
              className="w-10 h-10 rounded-full bg-slate-900/80 border border-slate-700 flex items-center justify-center text-white active:bg-cyan-500 active:text-slate-950"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => handleVirtualMove("backward")}
              className="w-10 h-10 rounded-full bg-slate-900/80 border border-slate-700 flex items-center justify-center text-white active:bg-cyan-500 active:text-slate-950"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => handleVirtualMove("right")}
              className="w-10 h-10 rounded-full bg-slate-900/80 border border-slate-700 flex items-center justify-center text-white active:bg-cyan-500 active:text-slate-950"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Architectural Design & Customization Studio Panel */}
      <ArchitecturalCustomizerPanel
        customizations={customizations}
        floorsCount={model.floors.length}
        activeFloorNumber={selectedFloor}
        onFloorSelect={handleFloorSelect}
        onExteriorPaletteChange={handleExteriorPaletteChange}
        onExteriorColorChange={handleExteriorColorChange}
        onInteriorThemeChange={handleInteriorThemeChange}
        onInteriorColorChange={handleInteriorColorChange}
        onFurnitureStyleChange={handleFurnitureStyleChange}
        onFurnitureColorChange={handleFurnitureColorChange}
        onResetDefaults={handleResetDefaults}
        onSaveCustomizations={handleSaveCustomizations}
        isSaving={isSavingCustomizations}
      />

      {/* Bottom Material Customizer Bar */}
      <div className="p-3 bg-slate-950/90 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono text-slate-400 uppercase tracking-widest flex items-center gap-1">
            <Palette className="w-3.5 h-3.5 text-cyan-400" /> Facade Finish:
          </span>
          <select
            value={wallFinish}
            onChange={(e) => handleQuickWallFinishChange(e.target.value as WallFinish)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
          >
            <option value="white_stucco">White Stucco & Teak Louvers</option>
            <option value="charcoal_slate">Charcoal Basalt Slate Stone</option>
            <option value="travertine">Roman Vein-Cut Travertine</option>
            <option value="terracotta">Terracotta Sun-Baked Clay</option>
            <option value="red_brick">Red Architectural Exposed Brick</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono text-slate-400 uppercase tracking-widest">
            Flooring:
          </span>
          <select
            value={flooringFinish}
            onChange={(e) => handleQuickFlooringFinishChange(e.target.value as FlooringFinish)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
          >
            <option value="marble">Italian Statuario Marble</option>
            <option value="oak_wood">Natural Teak & Oak Hardwood</option>
            <option value="vitrified_tile">Vitrified Anti-Skid Ceramic</option>
            <option value="granite">Polished Black Granite</option>
          </select>
        </div>

        {/* Video Download Pill (if recorded) */}
        {recordedVideoUrl && (
          <a
            href={recordedVideoUrl}
            download="house_walkthrough_tour.webm"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-semibold hover:bg-emerald-500/30 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Download Video Tour (WebM)
          </a>
        )}
      </div>
    </div>
  );
}
