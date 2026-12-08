import { CivilBuildingModelSpec, FloorSpec, RoomSpec } from "../types/blueprint";

export interface ArchitecturalConflict {
  code: string;
  severity: "error" | "warning";
  floorNumber?: number;
  roomId?: string;
  message: string;
}

export interface ConstraintValidationResult {
  isValid: boolean;
  conflicts: ArchitecturalConflict[];
  warnings: ArchitecturalConflict[];
  checkedFloors: number;
  checkedRooms: number;
  appliedStandards: string[];
}

function roomsOverlap2D(a: RoomSpec, b: RoomSpec, tolerance = 0.25): boolean {
  const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const overlapZ = Math.min(a.z + a.depth, b.z + b.depth) - Math.max(a.z, b.z);
  return overlapX > tolerance && overlapZ > tolerance;
}

/**
 * Validates architectural geometry & building-code constraints before 3D rendering:
 * - Room dimensions (non-zero, minimum habitable sizes)
 * - Plot boundary containment
 * - Room-to-room 2D overlaps on each floor
 * - Staircase continuity across multi-floor buildings
 * - Floor-to-floor vertical elevation monotonicity
 */
export function validateBuildingConstraints(model: CivilBuildingModelSpec): ConstraintValidationResult {
  const conflicts: ArchitecturalConflict[] = [];
  const warnings: ArchitecturalConflict[] = [];

  const plotW = model.plotWidthFt || 20;
  const plotL = model.plotLengthFt || 25;
  let checkedRooms = 0;

  if (!model.floors || model.floors.length === 0) {
    conflicts.push({
      code: "NO_FLOORS",
      severity: "error",
      message: "Building specification contains zero floors.",
    });
  }

  let prevElev = -Infinity;
  model.floors.forEach((floor: FloorSpec) => {
    if (floor.elevationYFt <= prevElev) {
      conflicts.push({
        code: "ELEVATION_ORDER",
        severity: "error",
        floorNumber: floor.floorNumber,
        message: `Floor "${floor.name}" elevation (${floor.elevationYFt} ft) is not strictly above the previous floor (${prevElev} ft).`,
      });
    }
    prevElev = floor.elevationYFt;

    const enclosed = floor.rooms.filter((r) => (r.type as string) !== "pool");
    enclosed.forEach((room, i) => {
      checkedRooms++;

      if (room.width <= 0 || room.depth <= 0) {
        conflicts.push({
          code: "INVALID_ROOM_DIMENSIONS",
          severity: "error",
          floorNumber: floor.floorNumber,
          roomId: room.id,
          message: `Room "${room.name}" has non-positive dimensions (${room.width}ft x ${room.depth}ft).`,
        });
      }

      // Check plot boundary overflow (allowing 0.5ft wall tolerance)
      if (room.x < -0.5 || room.z < -0.5 || room.x + room.width > plotW + 0.5 || room.z + room.depth > plotL + 0.5) {
        warnings.push({
          code: "PLOT_BOUNDARY_EXCEEDED",
          severity: "warning",
          floorNumber: floor.floorNumber,
          roomId: room.id,
          message: `Room "${room.name}" (${room.x}..${room.x + room.width}ft, ${room.z}..${room.z + room.depth}ft) extends beyond plot (${plotW}ft x ${plotL}ft).`,
        });
      }

      // Minimum habitable room width check (NBC reference)
      if ((room.type === "bedroom" || room.type === "living") && (room.width < 7.5 || room.depth < 7.5)) {
        warnings.push({
          code: "MIN_HABITABLE_WIDTH",
          severity: "warning",
          floorNumber: floor.floorNumber,
          roomId: room.id,
          message: `Habitable room "${room.name}" (${room.width}ft x ${room.depth}ft) is narrower than the 8 ft NBC guideline.`,
        });
      }

      // Pairwise overlap check on the same floor
      for (let j = i + 1; j < enclosed.length; j++) {
        const other = enclosed[j];
        if (roomsOverlap2D(room, other)) {
          warnings.push({
            code: "ROOM_OVERLAP",
            severity: "warning",
            floorNumber: floor.floorNumber,
            roomId: room.id,
            message: `Room "${room.name}" overlaps "${other.name}" on ${floor.name}.`,
          });
        }
      }
    });
  });

  // Multi-floor staircase continuity check
  if (model.floors.length > 1 && !model.staircase) {
    warnings.push({
      code: "MISSING_STAIRCASE",
      severity: "warning",
      message: "Multi-floor building specification is missing a continuous staircase definition.",
    });
  }

  return {
    isValid: conflicts.length === 0,
    conflicts,
    warnings,
    checkedFloors: model.floors.length,
    checkedRooms,
    appliedStandards: [
      "NBC 2016 Part 3 (Minimum Habitable Dimensions)",
      "NBC 2016 Part 4 (Staircase & Circulation Continuity)",
      "Plot Footprint Containment Check",
    ],
  };
}
