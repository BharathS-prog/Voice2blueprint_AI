import * as THREE from "three";

/**
 * Procedural Architectural Texture Generator for Three.js.
 * Generates high-resolution PBR-compatible texture maps directly via HTML5 Canvas.
 * 100% offline, zero network dependencies, instant loading.
 */

// Helper to safely create an off-screen canvas (supports browser environment)
function getCanvas(width = 512, height = 512): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  return { canvas, ctx };
}

/**
 * 1. Italian Statuario Marble Texture
 * Polished luminous white/cream background with organic soft branching veins.
 */
export function getProceduralMarbleTexture(): THREE.CanvasTexture | null {
  const bundle = getCanvas(1024, 1024);
  if (!bundle) return null;
  const { canvas, ctx } = bundle;

  // Base luminous marble gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 1024, 1024);
  bgGrad.addColorStop(0, "#fcfcfd");
  bgGrad.addColorStop(0.5, "#f6f8fb");
  bgGrad.addColorStop(1, "#f1f5f9");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Soft subtle cloudy shading
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const r = 80 + Math.random() * 160;
    const grad = ctx.createRadialGradient(x, y, 10, x, y, r);
    grad.addColorStop(0, "rgba(226, 232, 240, 0.45)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Branching organic veins
  ctx.strokeStyle = "rgba(100, 116, 139, 0.35)";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const drawVein = (startX: number, startY: number, length: number, angle: number) => {
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    let curX = startX;
    let curY = startY;
    let curAngle = angle;

    for (let step = 0; step < length; step += 12) {
      curAngle += (Math.random() - 0.5) * 0.4;
      curX += Math.cos(curAngle) * 12;
      curY += Math.sin(curAngle) * 12;
      ctx.lineTo(curX, curY);

      // Branch
      if (Math.random() < 0.08) {
        ctx.stroke();
        ctx.save();
        ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(curX, curY);
        let bX = curX;
        let bY = curY;
        let bAngle = curAngle + (Math.random() > 0.5 ? 0.7 : -0.7);
        for (let b = 0; b < 5; b++) {
          bX += Math.cos(bAngle) * 10;
          bY += Math.sin(bAngle) * 10;
          ctx.lineTo(bX, bY);
        }
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(curX, curY);
      }
    }
    ctx.stroke();
  };

  drawVein(100, 0, 800, 0.85);
  drawVein(350, 0, 950, 0.95);
  drawVein(700, 200, 600, 1.1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

/**
 * 2. Natural Teak / Oak Hardwood Planks
 * Distinct wood planks with horizontal grooves and fine linear wood grain.
 */
export function getProceduralWoodTexture(): THREE.CanvasTexture | null {
  const bundle = getCanvas(1024, 1024);
  if (!bundle) return null;
  const { canvas, ctx } = bundle;

  // Base warm wood tone
  ctx.fillStyle = "#8a5327";
  ctx.fillRect(0, 0, 1024, 1024);

  const plankHeight = 128; // 8 planks vertically
  for (let p = 0; p < 8; p++) {
    const y = p * plankHeight;
    const toneVariation = (Math.random() - 0.5) * 18;
    ctx.fillStyle = `rgb(${142 + toneVariation}, ${88 + toneVariation}, ${44 + toneVariation})`;
    ctx.fillRect(0, y, 1024, plankHeight);

    // Fine wood grain lines inside plank
    ctx.strokeStyle = "rgba(78, 42, 18, 0.25)";
    ctx.lineWidth = 1.2;
    for (let g = 0; g < 24; g++) {
      const lineY = y + (g / 24) * plankHeight + (Math.random() - 0.5) * 4;
      ctx.beginPath();
      ctx.moveTo(0, lineY);
      let curX = 0;
      let curY = lineY;
      while (curX < 1024) {
        curX += 40;
        curY += (Math.random() - 0.5) * 2;
        ctx.lineTo(curX, curY);
      }
      ctx.stroke();
    }

    // Plank seam / bevel groove (shadow + highlight)
    ctx.strokeStyle = "rgba(40, 20, 8, 0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, y + plankHeight - 1.5);
    ctx.lineTo(1024, y + plankHeight - 1.5);
    ctx.stroke();

    ctx.strokeStyle = "rgba(215, 160, 110, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y + 1);
    ctx.lineTo(1024, y + 1);
    ctx.stroke();

    // Vertical plank staggered joints
    const vJoint1 = ((p % 3) * 340 + 150) % 1024;
    ctx.strokeStyle = "rgba(40, 20, 8, 0.8)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(vJoint1, y);
    ctx.lineTo(vJoint1, y + plankHeight);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

/**
 * 3. Vitrified Ceramic Floor Tile (600x600mm)
 * Clean polished grey/beige tile with neat grout lines.
 */
export function getProceduralTileTexture(): THREE.CanvasTexture | null {
  const bundle = getCanvas(512, 512);
  if (!bundle) return null;
  const { canvas, ctx } = bundle;

  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, 0, 512, 512);

  // Soft mottled surface
  for (let i = 0; i < 200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.4)" : "rgba(203,213,225,0.4)";
    ctx.beginPath();
    ctx.arc(x, y, 4 + Math.random() * 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4x4 Grid Grout Lines
  ctx.strokeStyle = "rgba(100, 116, 139, 0.55)";
  ctx.lineWidth = 3.5;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  return texture;
}

/**
 * 4. Exterior Red Brick Facade
 * Running bond brickwork with recessed light mortar.
 */
export function getProceduralBrickTexture(): THREE.CanvasTexture | null {
  const bundle = getCanvas(1024, 1024);
  if (!bundle) return null;
  const { canvas, ctx } = bundle;

  // Mortar base
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(0, 0, 1024, 1024);

  const rowH = 64;
  const brickW = 128;
  const mortar = 6;

  for (let row = 0; row < 16; row++) {
    const y = row * rowH;
    const isShifted = row % 2 === 1;
    const startX = isShifted ? -brickW / 2 : 0;

    for (let x = startX; x < 1024 + brickW; x += brickW) {
      // Brick tone variation
      const tone = (Math.random() - 0.5) * 30;
      const r = Math.min(255, Math.max(120, Math.round(180 + tone)));
      const g = Math.min(255, Math.max(50, Math.round(75 + tone * 0.5)));
      const b = Math.min(255, Math.max(40, Math.round(65 + tone * 0.4)));

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + mortar / 2, y + mortar / 2, brickW - mortar, rowH - mortar);

      // Fine brick grain
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      for (let dot = 0; dot < 8; dot++) {
        ctx.fillRect(
          x + mortar + Math.random() * (brickW - mortar * 2),
          y + mortar + Math.random() * (rowH - mortar * 2),
          2 + Math.random() * 4,
          1 + Math.random() * 3
        );
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  return texture;
}

/**
 * 5. Charcoal Slate & Basalt Stone Texture
 * Dark textured architectural facade cladding with horizontal stone layers.
 */
export function getProceduralSlateTexture(): THREE.CanvasTexture | null {
  const bundle = getCanvas(512, 512);
  if (!bundle) return null;
  const { canvas, ctx } = bundle;

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal stone bands
  for (let i = 0; i < 512; i += 32) {
    const tone = (Math.random() - 0.5) * 20;
    ctx.fillStyle = `rgb(${30 + tone}, ${41 + tone}, ${59 + tone})`;
    ctx.fillRect(0, i, 512, 30);

    // Highlights on stone edges
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, i + 1);
    ctx.lineTo(512, i + 1);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

/**
 * 6. Manicured Emerald Grass Lawn
 * Fine multi-tonal green turf blades.
 */
export function getProceduralGrassTexture(): THREE.CanvasTexture | null {
  const bundle = getCanvas(512, 512);
  if (!bundle) return null;
  const { canvas, ctx } = bundle;

  ctx.fillStyle = "#15803d";
  ctx.fillRect(0, 0, 512, 512);

  // Grass blades noise
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = Math.random() > 0.5 ? "#166534" : "#22c55e";
    ctx.strokeStyle = shade;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y - (4 + Math.random() * 6));
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 6);
  return texture;
}

/**
 * 7. Interlocking Paved Cobblestone Driveway
 */
export function getProceduralPaverTexture(): THREE.CanvasTexture | null {
  const bundle = getCanvas(512, 512);
  if (!bundle) return null;
  const { canvas, ctx } = bundle;

  ctx.fillStyle = "#334155";
  ctx.fillRect(0, 0, 512, 512);

  const blockW = 64;
  const blockH = 32;
  ctx.strokeStyle = "rgba(15, 23, 42, 0.75)";
  ctx.lineWidth = 2.5;

  for (let r = 0; r < 512 / blockH; r++) {
    const y = r * blockH;
    const offsetX = (r % 2) * (blockW / 2);
    for (let c = -blockW; c < 512 + blockW; c += blockW) {
      const x = c + offsetX;
      const shade = (Math.random() - 0.5) * 16;
      ctx.fillStyle = `rgb(${71 + shade}, ${85 + shade}, ${105 + shade})`;
      ctx.fillRect(x + 1, y + 1, blockW - 2, blockH - 2);
      ctx.strokeRect(x, y, blockW, blockH);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  return texture;
}

