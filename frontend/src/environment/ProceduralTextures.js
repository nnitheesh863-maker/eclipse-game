import * as THREE from 'three';

function createCanvas(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

/**
 * Generates lite-dark twilight-slate flagstone PBR textures (albedo, bump, roughness)
 * so surface bevels and antique-gold astronomical inlays read crisply at 60 FPS.
 */
export function createCarvedStoneTextures() {
  const size = 512;
  const { canvas: colorCanvas, ctx: cctx } = createCanvas(size);
  const { canvas: bumpCanvas, ctx: bctx } = createCanvas(size);
  const { canvas: roughCanvas, ctx: rctx } = createCanvas(size);

  // Lite-dark moonlit twilight slate base
  cctx.fillStyle = '#182234';
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#848484';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#a8a8a8';
  rctx.fillRect(0, 0, size, size);

  const grid = 128;
  for (let gx = 0; gx < size; gx += grid) {
    for (let gy = 0; gy < size; gy += grid) {
      const tone = 22 + Math.floor(Math.random() * 10);
      cctx.fillStyle = `rgb(${tone}, ${tone + 8}, ${tone + 20})`;
      cctx.fillRect(gx + 3, gy + 3, grid - 6, grid - 6);

      const roughVal = 145 + Math.floor(Math.random() * 50);
      rctx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      rctx.fillRect(gx + 3, gy + 3, grid - 6, grid - 6);
    }
  }

  for (let i = 0; i < 2800; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 2;
    cctx.fillStyle = Math.random() > 0.45 ? 'rgba(200,220,255,0.032)' : 'rgba(6,10,18,0.16)';
    cctx.fillRect(x, y, r, r);
    bctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.14)';
    bctx.fillRect(x, y, r, r);
  }

  cctx.strokeStyle = 'rgba(7, 12, 22, 0.86)';
  cctx.lineWidth = 4;
  bctx.strokeStyle = '#242424';
  bctx.lineWidth = 5;
  rctx.strokeStyle = '#e0e0e0';
  rctx.lineWidth = 5;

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

  // Luminous antique-gold astronomical inlay
  cctx.strokeStyle = 'rgba(215, 181, 109, 0.34)';
  cctx.lineWidth = 2.2;
  cctx.beginPath();
  cctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
  cctx.stroke();

  rctx.strokeStyle = '#4a4a4a';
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

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#96743b');
  grad.addColorStop(0.5, '#d7b56d');
  grad.addColorStop(1, '#785a2a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,240,205,0.05)' : 'rgba(15,10,5,0.05)';
    ctx.fillRect(0, y, size, 1);
  }

  ctx.strokeStyle = 'rgba(26, 18, 8, 0.68)';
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
  grad.addColorStop(0, 'rgba(98, 126, 178, 0.28)');
  grad.addColorStop(0.45, 'rgba(34, 52, 92, 0.14)');
  grad.addColorStop(1, 'rgba(7, 13, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
