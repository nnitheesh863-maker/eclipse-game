import * as THREE from 'three';

function createCanvas(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

/**
 * Generates dark obsidian-basalt flagstone PBR textures (albedo, bump, roughness)
 * with etched antique-gold astronomical inlay lines.
 */
export function createCarvedStoneTextures() {
  const size = 512;
  const { canvas: colorCanvas, ctx: cctx } = createCanvas(size);
  const { canvas: bumpCanvas, ctx: bctx } = createCanvas(size);
  const { canvas: roughCanvas, ctx: rctx } = createCanvas(size);

  // Deep obsidian basalt base
  cctx.fillStyle = '#0d121d';
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#848484';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#b8b8b8';
  rctx.fillRect(0, 0, size, size);

  // Subtle dark slab variation per tile cell
  const grid = 128;
  for (let gx = 0; gx < size; gx += grid) {
    for (let gy = 0; gy < size; gy += grid) {
      const tone = 11 + Math.floor(Math.random() * 8);
      cctx.fillStyle = `rgb(${tone}, ${tone + 5}, ${tone + 14})`;
      cctx.fillRect(gx + 3, gy + 3, grid - 6, grid - 6);

      const roughVal = 155 + Math.floor(Math.random() * 55);
      rctx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      rctx.fillRect(gx + 3, gy + 3, grid - 6, grid - 6);
    }
  }

  // Fine mineral grain & micro-pitting
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 2.2;
    cctx.fillStyle = Math.random() > 0.45 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.22)';
    cctx.fillRect(x, y, r, r);
    bctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.16)';
    bctx.fillRect(x, y, r, r);
  }

  // Deep recessed mortar seams
  cctx.strokeStyle = 'rgba(2, 5, 10, 0.92)';
  cctx.lineWidth = 5;
  bctx.strokeStyle = '#181818';
  bctx.lineWidth = 6;
  rctx.strokeStyle = '#ececec';
  rctx.lineWidth = 6;

  for (let p = 0; p <= size; p += grid) {
    for (const ctx of [cctx, bctx, rctx]) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
  }

  // Tarnished gold astronomical circle engraving
  cctx.strokeStyle = 'rgba(182, 142, 74, 0.28)';
  cctx.lineWidth = 2.2;
  cctx.beginPath();
  cctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
  cctx.stroke();

  rctx.strokeStyle = '#555555'; // Polished metallic inlay reflects more light
  rctx.lineWidth = 2.5;
  rctx.beginPath();
  rctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
  rctx.stroke();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap, roughnessMap };
}

export function createBrassTexture() {
  const size = 512;
  const { canvas, ctx } = createCanvas(size);

  // Dark aged bronze-brass patina
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#785a2c');
  grad.addColorStop(0.5, '#b8924e');
  grad.addColorStop(1, '#5c431f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Brushed metal streaks
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,235,190,0.04)' : 'rgba(10,8,4,0.06)';
    ctx.fillRect(0, y, size, 1);
  }

  // Engraved vernier degree tick marks
  ctx.strokeStyle = 'rgba(22, 15, 6, 0.72)';
  for (let x = 0; x < size; x += 16) {
    const h = x % 64 === 0 ? 30 : 14;
    ctx.lineWidth = x % 64 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.moveTo(x, size);
    ctx.lineTo(x, size - h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export function createCloudSpriteTexture() {
  const size = 256;
  const { canvas, ctx } = createCanvas(size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(72, 92, 134, 0.28)');
  grad.addColorStop(0.45, 'rgba(22, 34, 62, 0.14)');
  grad.addColorStop(1, 'rgba(4, 7, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
