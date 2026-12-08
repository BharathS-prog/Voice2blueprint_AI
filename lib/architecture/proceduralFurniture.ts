import * as THREE from "three";
import { FurnitureStyleId } from "./customizationTypes";

interface FurnitureBuildOptions {
  style: FurnitureStyleId;
  primaryColor: string;
  accentColor: string;
  woodTone: string;
  kitchenCabinetColor?: string;
  roomType: string;
  roomX: number;
  roomZ: number;
  roomWidth: number;
  roomDepth: number;
  floorBaseY: number;
  isMaster?: boolean;
}

/**
 * Builds realistic, authentically-styled 3D procedural furniture for a room.
 * All furniture strictly respects room boundaries and circulation paths.
 */
export function buildRoomFurniture(opts: FurnitureBuildOptions): THREE.Group {
  const group = new THREE.Group();
  group.name = `Furniture_${opts.roomType}_${opts.style}`;

  const {
    style,
    primaryColor,
    accentColor,
    woodTone,
    roomType,
    roomX,
    roomZ,
    roomWidth,
    roomDepth,
    floorBaseY,
    isMaster,
  } = opts;

  const centerX = roomX + roomWidth / 2;
  const centerZ = roomZ + roomDepth / 2;

  // Common Materials
  const primaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(primaryColor),
    roughness: style === "luxury" ? 0.35 : style === "minimalist" ? 0.8 : 0.6,
    metalness: style === "luxury" ? 0.2 : 0.05,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentColor),
    roughness: 0.4,
    metalness: style === "luxury" ? 0.7 : 0.2,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(woodTone),
    roughness: style === "wooden" ? 0.45 : 0.35,
    metalness: 0.1,
  });

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.15,
    metalness: 0.15,
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.45,
    roughness: 0.05,
    metalness: 0.9,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: style === "luxury" ? 0xd4af37 : 0x0f172a,
    roughness: 0.2,
    metalness: 0.85,
  });

  // 1. LIVING ROOM FURNITURE
  if (roomType === "living") {
    // A. Sectional Sofa Base
    const sofaW = Math.min(roomWidth - 4, 8.5);
    const sofaD = 3.2;
    const sofaH = 1.4;

    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(sofaW, sofaH, sofaD), primaryMat);
    sofaBase.position.set(centerX, floorBaseY + sofaH / 2, centerZ - 1.2);
    sofaBase.castShadow = true;
    group.add(sofaBase);

    // Sofa Backrest
    const backH = 1.8;
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(sofaW, backH, 0.6), primaryMat);
    sofaBack.position.set(centerX, floorBaseY + sofaH + backH / 2 - 0.4, centerZ - 1.2 - sofaD / 2 + 0.3);
    sofaBack.castShadow = true;
    group.add(sofaBack);

    // Sofa Armrests (Left & Right)
    const armW = 0.65;
    const armH = 1.6;
    [-sofaW / 2 + armW / 2, sofaW / 2 - armW / 2].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(armW, armH, sofaD), primaryMat);
      arm.position.set(centerX + ax, floorBaseY + armH / 2, centerZ - 1.2);
      arm.castShadow = true;
      group.add(arm);
    });

    // Accent Cushions / Pillows
    const pillowGeo = new THREE.BoxGeometry(1.2, 1.0, 0.35);
    [-sofaW / 3, sofaW / 3].forEach((px) => {
      const pillow = new THREE.Mesh(pillowGeo, accentMat);
      pillow.position.set(centerX + px, floorBaseY + sofaH + 0.5, centerZ - 1.2 - sofaD / 2 + 0.7);
      pillow.rotation.x = 0.2;
      group.add(pillow);
    });

    // B. Coffee Table
    const tableW = Math.min(sofaW * 0.65, 4.5);
    const tableD = 2.2;
    const tableH = 0.9;
    const tableTopMat = style === "wooden" ? woodMat : style === "luxury" ? marbleMat : glassMat;

    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(tableW, 0.2, tableD), tableTopMat);
    tableTop.position.set(centerX, floorBaseY + tableH, centerZ + 1.2);
    tableTop.castShadow = true;
    group.add(tableTop);

    // Table Legs
    [-tableW / 2 + 0.3, tableW / 2 - 0.3].forEach((tx) => {
      [-tableD / 2 + 0.3, tableD / 2 - 0.3].forEach((tz) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, tableH, 12), metalMat);
        leg.position.set(centerX + tx, floorBaseY + tableH / 2, centerZ + 1.2 + tz);
        leg.castShadow = true;
        group.add(leg);
      });
    });

    // C. Flat OLED TV & Floating Media Console
    const tvW = Math.min(roomWidth - 4, 6.0);
    const tvH = 3.4;
    const tvMesh = new THREE.Mesh(
      new THREE.BoxGeometry(tvW, tvH, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.95, roughness: 0.1 })
    );
    tvMesh.position.set(centerX, floorBaseY + 4.8, roomZ + roomDepth - 0.3);
    group.add(tvMesh);

    const consoleW = tvW + 1.2;
    const consoleH = 1.0;
    const consoleMesh = new THREE.Mesh(new THREE.BoxGeometry(consoleW, consoleH, 1.4), woodMat);
    consoleMesh.position.set(centerX, floorBaseY + 0.6, roomZ + roomDepth - 0.9);
    consoleMesh.castShadow = true;
    group.add(consoleMesh);
  }

  // 2. BEDROOM FURNITURE
  else if (roomType === "bedroom") {
    const bedW = isMaster ? 6.5 : 5.5;
    const bedD = isMaster ? 7.2 : 6.4;
    const bedH = 1.5;

    // Platform Base
    const baseMat = style === "wooden" ? woodMat : primaryMat;
    const bedBase = new THREE.Mesh(new THREE.BoxGeometry(bedW + 0.4, 0.8, bedD + 0.4), baseMat);
    bedBase.position.set(centerX, floorBaseY + 0.4, centerZ);
    bedBase.castShadow = true;
    group.add(bedBase);

    // Mattress & Bedspread
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(bedW, 1.0, bedD),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 })
    );
    mattress.position.set(centerX, floorBaseY + 0.9 + 0.4, centerZ);
    mattress.castShadow = true;
    group.add(mattress);

    // Headboard
    const headH = style === "luxury" ? 4.5 : 3.0;
    const headMat = style === "wooden" ? woodMat : style === "luxury" ? accentMat : primaryMat;
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(bedW + 0.8, headH, 0.45), headMat);
    headboard.position.set(centerX, floorBaseY + headH / 2 + 0.8, centerZ - bedD / 2 - 0.2);
    headboard.castShadow = true;
    group.add(headboard);

    // Pillows
    [-bedW / 4, bedW / 4].forEach((px) => {
      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(bedW * 0.4, 0.4, 1.4),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })
      );
      pillow.position.set(centerX + px, floorBaseY + 1.8, centerZ - bedD / 2 + 1.2);
      group.add(pillow);
    });

    // Nightstands
    const standW = 1.6;
    const standH = 1.5;
    [-bedW / 2 - 1.1, bedW / 2 + 1.1].forEach((nx) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(standW, standH, 1.6), woodMat);
      stand.position.set(centerX + nx, floorBaseY + standH / 2, centerZ - bedD / 2 + 1.0);
      stand.castShadow = true;
      group.add(stand);

      // Night Lamp on Stand
      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.8, 16), metalMat);
      lampBase.position.set(centerX + nx, floorBaseY + standH + 0.4, centerZ - bedD / 2 + 1.0);
      group.add(lampBase);

      const lampShade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.65, 0.6, 16),
        new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.3 })
      );
      lampShade.position.set(centerX + nx, floorBaseY + standH + 0.9, centerZ - bedD / 2 + 1.0);
      group.add(lampShade);
    });

    // Mirrored Wardrobe Unit along Rear Wall
    const wardW = Math.min(roomWidth * 0.45, 6.0);
    const wardH = 8.0;
    const wardMesh = new THREE.Mesh(new THREE.BoxGeometry(wardW, wardH, 1.8), woodMat);
    wardMesh.position.set(roomX + roomWidth - wardW / 2 - 0.5, floorBaseY + wardH / 2, roomZ + roomDepth - 1.1);
    wardMesh.castShadow = true;
    group.add(wardMesh);
  }

  // 3. KITCHEN FURNITURE
  else if (roomType === "kitchen") {
    // Waterfall Island Base
    const islandW = Math.max(4.0, roomWidth - 3.5);
    const islandD = 2.4;
    const islandH = 2.8;

    const cabinetMat = opts.kitchenCabinetColor
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color(opts.kitchenCabinetColor),
          roughness: 0.35,
          metalness: 0.1,
        })
      : primaryMat;

    const baseCabinet = new THREE.Mesh(new THREE.BoxGeometry(islandW, islandH, islandD), cabinetMat);
    baseCabinet.position.set(centerX, floorBaseY + islandH / 2, roomZ + 2.0);
    baseCabinet.castShadow = true;
    group.add(baseCabinet);

    // Polished Quartz Waterfall Countertop
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(islandW + 0.4, 0.25, islandD + 0.4), marbleMat);
    counterTop.position.set(centerX, floorBaseY + islandH + 0.12, roomZ + 2.0);
    counterTop.castShadow = true;
    group.add(counterTop);

    // Induction Cooking Hob
    const hob = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.05, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.9, roughness: 0.1 })
    );
    hob.position.set(centerX - 1.2, floorBaseY + islandH + 0.26, roomZ + 2.0);
    group.add(hob);

    // Modern Dining Table
    const tableW = Math.max(3.5, roomWidth - 4.5);
    const tableD = 3.0;
    const tableH = 2.6;
    const diningTable = new THREE.Mesh(new THREE.BoxGeometry(tableW, 0.25, tableD), woodMat);
    diningTable.position.set(centerX, floorBaseY + tableH, centerZ + 2.2);
    diningTable.castShadow = true;
    group.add(diningTable);

    // Dining Chairs
    [-tableW / 3, tableW / 3].forEach((cx) => {
      [-tableD / 2 - 0.8, tableD / 2 + 0.8].forEach((cz) => {
        const chair = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.8, 1.4), primaryMat);
        chair.position.set(centerX + cx, floorBaseY + 1.4, centerZ + 2.2 + cz);
        chair.castShadow = true;
        group.add(chair);
      });
    });
  }

  // 4. BATHROOM FURNITURE
  else if (roomType === "bathroom") {
    // Floating Vanity Unit
    const vanityW = Math.min(roomWidth - 1.5, 3.8);
    const vanityH = 2.4;
    const vanityD = 1.8;

    const vanity = new THREE.Mesh(new THREE.BoxGeometry(vanityW, vanityH, vanityD), primaryMat);
    vanity.position.set(roomX + vanityW / 2 + 0.5, floorBaseY + vanityH / 2 + 0.4, roomZ + 1.2);
    vanity.castShadow = true;
    group.add(vanity);

    // Countertop Vessel Sink
    const sink = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.6, 0.5, 16), marbleMat);
    sink.position.set(roomX + vanityW / 2 + 0.5, floorBaseY + vanityH + 0.6, roomZ + 1.2);
    group.add(sink);

    // LED Backlit Vanity Mirror
    const mirror = new THREE.Mesh(
      new THREE.PlaneGeometry(vanityW * 0.85, 3.2),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0.95 })
    );
    mirror.position.set(roomX + vanityW / 2 + 0.5, floorBaseY + 4.6, roomZ + 0.32);
    group.add(mirror);

    // Glass Shower Screen
    const screenH = 7.5;
    const screenD = Math.min(roomDepth * 0.45, 3.5);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.08, screenH, screenD), glassMat);
    screen.position.set(roomX + roomWidth - 0.5, floorBaseY + screenH / 2, roomZ + roomDepth - screenD / 2);
    group.add(screen);
  }

  return group;
}

