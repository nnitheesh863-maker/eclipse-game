import * as THREE from 'three';

function createCanvas(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

export function createCarvedStoneTextures() {
  const size = 512;
  const { canvas: colorCanvas, ctx: cctx } = createCanvas(size);
  const { canvas: bumpCanvas, ctx: bctx } = createCanvas(size);

  // Base deep slate-blue stone
  cctx.fillStyle = '#152238';
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Subtle stone grain
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 2.5;
    const shade = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(4,10,20,0.09)';
    cctx.fillStyle = shade;
    cctx.fillRect(x, y, r, r);
    bctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)';
    bctx.fillRect(x, y, r, r);
  }

  // Flagstone grid & astronomical circle engraving
  const grid = 128;
  cctx.strokeStyle = 'rgba(7, 20, 38, 0.72)';
  cctx.lineWidth = 4;
  bctx.strokeStyle = '#303030';
  bctx.lineWidth = 5;

  for (let p = 0; p <= size; p += grid) {
    cctx.beginPath();
    cctx.moveTo(p, 0);
    cctx.lineTo(p, size);
    cctx.stroke();

    cctx.beginPath();
    cctx.moveTo(0, p);
    cctx.lineTo(size, p);
    cctx.stroke();

    bctx.beginPath();
    bctx.moveTo(p, 0);
    bctx.lineTo(p, size);
    bctx.stroke();

    bctx.beginPath();
    bctx.moveTo(0, p);
    bctx.lineTo(size, p);
    bctx.stroke();
  }

  // Subtle inlaid brass ring engraving in center
  cctx.strokeStyle = 'rgba(215, 181, 109, 0.22)';
  cctx.lineWidth = 2;
  cctx.beginPath();
  cctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
  cctx.stroke();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

export function createBrassTexture() {
  const size = 512;
  const { canvas, ctx } = createCanvas(size);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#c69e54');
  grad.addColorStop(0.5, '#e6c883');
  grad.addColorStop(1, '#a9823c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Degree tick marks along edges for astrolabe rings
  ctx.strokeStyle = 'rgba(40, 26, 8, 0.6)';
  for (let x = 0; x < size; x += 16) {
    const h = x % 64 === 0 ? 28 : 14;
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
  return tex;
}

export function createCloudSpriteTexture() {
  const size = 256;
  const { canvas, ctx } = createCanvas(size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(146, 176, 224, 0.34)');
  grad.addColorStop(0.45, 'rgba(60, 88, 140, 0.16)');
  grad.addColorStop(1, 'rgba(7, 20, 38, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
