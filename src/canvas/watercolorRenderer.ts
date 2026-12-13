import {COLOR_MAP} from '../data/palette';
import type {FlowerItem, PastelColorSpec} from '../types/garden';

/** Deterministic pseudo-random in [0, 1) from seed */
function seeded(seed: number, offset = 0): number {
  const x = Math.sin(seed * 127.1 + offset * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Smooth ease-out cubic/quart for organic petal unfurling */
function easeOutQuart(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 4);
}

function easeOutBackSoft(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

/** Parse hex #RRGGBB to [r, g, b] */
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbaFromHex(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

export interface DriftingPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  color: string;
  alpha: number;
  phase: number;
}

/** Draw warm ivory cold-press paper background with gentle watercolor atmosphere */
export function drawPaperBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  ctx.save();
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, width, height);

  // Delicate ambient watercolor washes in corners for paper warmth
  const washes: Array<{cx: number; cy: number; r: number; color: string}> = [
    {cx: width * 0.14, cy: height * 0.14, r: Math.max(width, height) * 0.42, color: 'rgba(242, 184, 198, 0.085)'},
    {cx: width * 0.86, cy: height * 0.18, r: Math.max(width, height) * 0.4, color: 'rgba(199, 184, 230, 0.085)'},
    {cx: width * 0.82, cy: height * 0.86, r: Math.max(width, height) * 0.45, color: 'rgba(169, 214, 197, 0.085)'},
    {cx: width * 0.18, cy: height * 0.85, r: Math.max(width, height) * 0.42, color: 'rgba(244, 195, 162, 0.085)'},
  ];

  for (const w of washes) {
    const grad = ctx.createRadialGradient(w.cx, w.cy, 0, w.cx, w.cy, w.r);
    grad.addColorStop(0, w.color);
    grad.addColorStop(1, 'rgba(250, 247, 242, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle botanical meadow horizon mist near bottom
  const mist = ctx.createLinearGradient(0, height * 0.72, 0, height);
  mist.addColorStop(0, 'rgba(169, 214, 197, 0)');
  mist.addColorStop(1, 'rgba(169, 214, 197, 0.09)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, height * 0.72, width, height * 0.28);

  // Subtle paper fibers (deterministic, lightweight)
  ctx.fillStyle = 'rgba(140, 122, 104, 0.025)';
  const grainCount = Math.min(180, Math.floor((width * height) / 4800));
  for (let i = 0; i < grainCount; i++) {
    const gx = seeded(i + 11, 1) * width;
    const gy = seeded(i + 11, 2) * height;
    const gw = 1 + seeded(i + 11, 3) * 2.4;
    ctx.fillRect(gx, gy, gw, 1);
  }

  ctx.restore();
}

/** Paint soft wet-on-wet watercolor bleed halo beneath a flower */
function drawWatercolorBleed(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  spec: PastelColorSpec,
  seed: number,
  progress: number,
): void {
  const bloomR = radius * (0.45 + 0.95 * easeOutQuart(progress));
  const opacity = Math.min(1, progress * 1.4);

  // Layered offset wet blots for hand-painted watercolor diffusion
  for (let i = 0; i < 3; i++) {
    const angle = seeded(seed, 10 + i) * Math.PI * 2;
    const dist = radius * (0.12 + seeded(seed, 20 + i) * 0.24) * progress;
    const bx = x + Math.cos(angle) * dist;
    const by = y + Math.sin(angle) * dist;
    const br = bloomR * (0.85 + seeded(seed, 30 + i) * 0.45);

    const grad = ctx.createRadialGradient(bx, by, br * 0.08, bx, by, br);
    grad.addColorStop(0, rgbaFromHex(spec.base, 0.22 * opacity));
    grad.addColorStop(0.58, rgbaFromHex(spec.light, 0.14 * opacity));
    grad.addColorStop(0.84, rgbaFromHex(spec.base, 0.07 * opacity));
    grad.addColorStop(1, rgbaFromHex(spec.base, 0));

    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(
      bx,
      by,
      br,
      br * (0.86 + seeded(seed, 40 + i) * 0.26),
      seeded(seed, 50 + i) * Math.PI,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();
  }

  // Delicate expanding pigment ripple ring during initial 950ms bloom
  if (progress < 0.98) {
    const ringAlpha = (1 - progress) * 0.26;
    const ringR = radius * (0.55 + progress * 1.35);
    ctx.save();
    ctx.strokeStyle = rgbaFromHex(spec.deep, ringAlpha);
    ctx.lineWidth = Math.max(0.8, 2.2 * (1 - progress));
    ctx.beginPath();
    ctx.arc(x, y, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/** Draw hand-drawn watercolor stem & leaves anchored below the flower */
function drawStemAndLeaves(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  seed: number,
  stemFactor: number,
  swayOffset: number,
  progress: number,
): void {
  const stemP = easeOutQuart(Math.min(1, progress * 1.25));
  if (stemP <= 0.02) return;

  const stemLen = size * stemFactor * stemP;
  const curveDir = seeded(seed, 60) > 0.5 ? 1 : -1;
  const bend = size * (0.28 + seeded(seed, 61) * 0.32) * curveDir;

  const baseX = x - swayOffset * 0.9;
  const baseY = y + stemLen;
  const ctrlX = (x + baseX) * 0.5 + bend;
  const ctrlY = y + stemLen * 0.52;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft watercolor wash along stem
  ctx.strokeStyle = 'rgba(134, 169, 145, 0.24)';
  ctx.lineWidth = Math.max(2.6, size * 0.11);
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, x, y + size * 0.12);
  ctx.stroke();

  // Crisp fine botanical stem ink stroke
  ctx.strokeStyle = 'rgba(116, 148, 125, 0.72)';
  ctx.lineWidth = Math.max(1.15, size * 0.048);
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, x, y + size * 0.12);
  ctx.stroke();

  // 1 or 2 delicate translucent leaves
  const leafCount = seeded(seed, 62) > 0.35 ? 2 : 1;
  const leafGrow = easeOutQuart(Math.max(0, (progress - 0.18) / 0.82));
  if (leafGrow > 0.05) {
    for (let i = 0; i < leafCount; i++) {
      const t = i === 0 ? 0.52 : 0.72;
      const lx = (1 - t) * (1 - t) * baseX + 2 * (1 - t) * t * ctrlX + t * t * x;
      const ly = (1 - t) * (1 - t) * baseY + 2 * (1 - t) * t * ctrlY + t * t * (y + size * 0.12);
      const side = i === 0 ? -curveDir : curveDir;
      const leafLen = size * (0.44 + seeded(seed, 64 + i) * 0.22) * leafGrow;
      const leafWid = leafLen * 0.34;
      const leafAngle = side * (0.58 + seeded(seed, 66 + i) * 0.28) - Math.PI / 2;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(leafAngle);

      const lg = ctx.createLinearGradient(0, 0, leafLen, 0);
      lg.addColorStop(0, 'rgba(139, 178, 152, 0.52)');
      lg.addColorStop(1, 'rgba(169, 214, 197, 0.24)');

      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(leafLen * 0.45, -leafWid, leafLen, 0);
      ctx.quadraticCurveTo(leafLen * 0.45, leafWid, 0, 0);
      ctx.fill();

      ctx.strokeStyle = 'rgba(110, 145, 122, 0.42)';
      ctx.lineWidth = Math.max(0.75, size * 0.025);
      ctx.stroke();

      // Delicate midrib vein
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(leafLen * 0.76, 0);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawDaisy(
  ctx: CanvasRenderingContext2D,
  r: number,
  spec: PastelColorSpec,
  seed: number,
): void {
  const petalCount = 12 + Math.floor(seeded(seed, 70) * 3);
  for (let i = 0; i < petalCount; i++) {
    const baseAngle = (i / petalCount) * Math.PI * 2 + (seeded(seed, 71 + i) - 0.5) * 0.12;
    const pLen = r * (0.9 + seeded(seed, 85 + i) * 0.18);
    const pWid = r * (0.17 + seeded(seed, 99 + i) * 0.05);

    ctx.save();
    ctx.rotate(baseAngle);

    const grad = ctx.createLinearGradient(0, 0, pLen, 0);
    grad.addColorStop(0, rgbaFromHex(spec.base, 0.82));
    grad.addColorStop(0.55, rgbaFromHex(spec.light, 0.92));
    grad.addColorStop(1, rgbaFromHex(spec.base, 0.64));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(r * 0.14, 0);
    ctx.bezierCurveTo(pLen * 0.35, -pWid, pLen * 0.88, -pWid * 0.88, pLen, 0);
    ctx.bezierCurveTo(pLen * 0.88, pWid * 0.88, pLen * 0.35, pWid, r * 0.14, 0);
    ctx.fill();

    ctx.strokeStyle = rgbaFromHex(spec.deep, 0.36);
    ctx.lineWidth = Math.max(0.7, r * 0.024);
    ctx.stroke();
    ctx.restore();
  }

  // Warm stippled daisy center
  const centerR = r * 0.27;
  const cg = ctx.createRadialGradient(-centerR * 0.2, -centerR * 0.2, 0, 0, 0, centerR);
  cg.addColorStop(0, '#FCE9B0');
  cg.addColorStop(0.75, spec.center);
  cg.addColorStop(1, '#C9964D');

  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(0, 0, centerR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(176, 130, 62, 0.45)';
  ctx.lineWidth = Math.max(0.8, r * 0.028);
  ctx.stroke();

  // Pollen dots
  ctx.fillStyle = 'rgba(155, 110, 48, 0.45)';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + seeded(seed, 120 + i);
    const d = centerR * (0.25 + seeded(seed, 130 + i) * 0.48);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, Math.max(0.7, r * 0.026), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRose(
  ctx: CanvasRenderingContext2D,
  r: number,
  spec: PastelColorSpec,
  seed: number,
): void {
  // Outer ruffled watercolor petals (3 concentric layers)
  const layers = [
    {count: 6, radius: r * 0.94, width: r * 0.62, alpha: 0.66, color: spec.light},
    {count: 5, radius: r * 0.68, width: r * 0.5, alpha: 0.78, color: spec.base},
    {count: 4, radius: r * 0.44, width: r * 0.36, alpha: 0.88, color: spec.deep},
  ];

  layers.forEach((layer, li) => {
    for (let i = 0; i < layer.count; i++) {
      const a = (i / layer.count) * Math.PI * 2 + li * 0.68 + seeded(seed, 140 + li * 10 + i) * 0.22;
      ctx.save();
      ctx.rotate(a);

      const grad = ctx.createRadialGradient(0, -layer.radius * 0.3, 0, 0, -layer.radius * 0.35, layer.radius * 0.8);
      grad.addColorStop(0, rgbaFromHex(spec.deep, layer.alpha * 0.52));
      grad.addColorStop(0.6, rgbaFromHex(layer.color, layer.alpha));
      grad.addColorStop(1, rgbaFromHex(spec.light, layer.alpha * 0.85));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -layer.radius * 0.08);
      ctx.bezierCurveTo(
        -layer.width,
        -layer.radius * 0.25,
        -layer.width * 0.92,
        -layer.radius * 1.04,
        0,
        -layer.radius * 0.98,
      );
      ctx.bezierCurveTo(
        layer.width * 0.92,
        -layer.radius * 1.04,
        layer.width,
        -layer.radius * 0.25,
        0,
        -layer.radius * 0.08,
      );
      ctx.fill();

      ctx.strokeStyle = rgbaFromHex(spec.deep, 0.34 + li * 0.08);
      ctx.lineWidth = Math.max(0.75, r * 0.024);
      ctx.stroke();
      ctx.restore();
    }
  });

  // Hand-drawn rose spiral heart
  ctx.save();
  ctx.strokeStyle = rgbaFromHex(spec.deep, 0.65);
  ctx.lineWidth = Math.max(0.95, r * 0.032);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let t = 0; t <= Math.PI * 3.1; t += 0.16) {
    const sr = (t / (Math.PI * 3.1)) * r * 0.28;
    const sx = Math.cos(t + seed) * sr;
    const sy = Math.sin(t + seed) * sr;
    if (t === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.restore();
}

function drawTulip(
  ctx: CanvasRenderingContext2D,
  r: number,
  spec: PastelColorSpec,
  seed: number,
): void {
  const jitter = (seeded(seed, 190) - 0.5) * 0.08;
  ctx.save();
  ctx.translate(0, r * 0.18);
  ctx.rotate(jitter);

  // Back center upright petal
  const backGrad = ctx.createLinearGradient(0, r * 0.2, 0, -r * 1.15);
  backGrad.addColorStop(0, rgbaFromHex(spec.deep, 0.62));
  backGrad.addColorStop(0.55, rgbaFromHex(spec.base, 0.82));
  backGrad.addColorStop(1, rgbaFromHex(spec.light, 0.92));

  ctx.fillStyle = backGrad;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.18);
  ctx.bezierCurveTo(-r * 0.54, -r * 0.06, -r * 0.44, -r * 0.95, 0, -r * 1.14);
  ctx.bezierCurveTo(r * 0.44, -r * 0.95, r * 0.54, -r * 0.06, 0, r * 0.18);
  ctx.fill();
  ctx.strokeStyle = rgbaFromHex(spec.deep, 0.4);
  ctx.lineWidth = Math.max(0.8, r * 0.026);
  ctx.stroke();

  // Left and right embracing cup petals
  for (const dir of [-1, 1]) {
    ctx.save();
    const grad = ctx.createLinearGradient(0, r * 0.22, dir * r * 0.5, -r * 1.0);
    grad.addColorStop(0, rgbaFromHex(spec.deep, 0.48));
    grad.addColorStop(0.45, rgbaFromHex(spec.base, 0.84));
    grad.addColorStop(1, rgbaFromHex(spec.light, 0.92));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.2);
    ctx.bezierCurveTo(
      dir * r * 0.72,
      r * 0.16,
      dir * r * 0.76,
      -r * 0.66,
      dir * r * 0.34,
      -r * 1.02,
    );
    ctx.bezierCurveTo(
      dir * r * 0.08,
      -r * 0.64,
      dir * r * 0.04,
      -r * 0.12,
      0,
      r * 0.2,
    );
    ctx.fill();

    ctx.strokeStyle = rgbaFromHex(spec.deep, 0.44);
    ctx.lineWidth = Math.max(0.85, r * 0.026);
    ctx.stroke();
    ctx.restore();
  }

  // Soft golden inner blush at base of cup
  const blush = ctx.createRadialGradient(0, r * 0.08, 0, 0, r * 0.08, r * 0.34);
  blush.addColorStop(0, rgbaFromHex(spec.center, 0.42));
  blush.addColorStop(1, rgbaFromHex(spec.center, 0));
  ctx.fillStyle = blush;
  ctx.beginPath();
  ctx.arc(0, r * 0.08, r * 0.34, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCosmos(
  ctx: CanvasRenderingContext2D,
  r: number,
  spec: PastelColorSpec,
  seed: number,
): void {
  const petalCount = 8;
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2 + (seeded(seed, 210 + i) - 0.5) * 0.1;
    const pLen = r * (0.94 + seeded(seed, 220 + i) * 0.14);
    const pWid = r * 0.36;

    ctx.save();
    ctx.rotate(a);

    const grad = ctx.createLinearGradient(0, 0, pLen, 0);
    grad.addColorStop(0, rgbaFromHex(spec.deep, 0.58));
    grad.addColorStop(0.35, rgbaFromHex(spec.base, 0.8));
    grad.addColorStop(1, rgbaFromHex(spec.light, 0.86));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(r * 0.1, 0);
    ctx.bezierCurveTo(pLen * 0.34, -pWid * 0.66, pLen * 0.78, -pWid, pLen * 0.96, -pWid * 0.45);
    // Scalloped notched cosmos edge
    ctx.quadraticCurveTo(pLen * 1.04, -pWid * 0.18, pLen * 0.92, -pWid * 0.08);
    ctx.quadraticCurveTo(pLen * 1.04, 0, pLen * 0.92, pWid * 0.08);
    ctx.quadraticCurveTo(pLen * 1.04, pWid * 0.18, pLen * 0.96, pWid * 0.45);
    ctx.bezierCurveTo(pLen * 0.78, pWid, pLen * 0.34, pWid * 0.66, r * 0.1, 0);
    ctx.fill();

    ctx.strokeStyle = rgbaFromHex(spec.deep, 0.36);
    ctx.lineWidth = Math.max(0.7, r * 0.022);
    ctx.stroke();

    // Fine botanical petal veins
    ctx.strokeStyle = rgbaFromHex(spec.deep, 0.22);
    ctx.lineWidth = Math.max(0.55, r * 0.016);
    ctx.beginPath();
    ctx.moveTo(r * 0.16, 0);
    ctx.lineTo(pLen * 0.72, -pWid * 0.14);
    ctx.moveTo(r * 0.16, 0);
    ctx.lineTo(pLen * 0.76, 0);
    ctx.moveTo(r * 0.16, 0);
    ctx.lineTo(pLen * 0.72, pWid * 0.14);
    ctx.stroke();

    ctx.restore();
  }

  // Luminous golden disc center
  const cR = r * 0.21;
  ctx.fillStyle = spec.center;
  ctx.beginPath();
  ctx.arc(0, 0, cR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(180, 134, 62, 0.5)';
  ctx.lineWidth = Math.max(0.8, r * 0.026);
  ctx.stroke();
}

function drawHeartFlower(
  ctx: CanvasRenderingContext2D,
  r: number,
  spec: PastelColorSpec,
  seed: number,
): void {
  // Four delicate heart-shaped watercolor petals arranged like a warm clover blossom
  const count = 4;
  const offset = (seeded(seed, 250) - 0.5) * 0.2;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.PI / 4 + offset;
    const pLen = r * (0.94 + seeded(seed, 260 + i) * 0.09);

    ctx.save();
    ctx.rotate(a);

    const grad = ctx.createRadialGradient(0, -pLen * 0.35, 0, 0, -pLen * 0.55, pLen * 0.72);
    grad.addColorStop(0, rgbaFromHex(spec.deep, 0.54));
    grad.addColorStop(0.55, rgbaFromHex(spec.base, 0.84));
    grad.addColorStop(1, rgbaFromHex(spec.light, 0.9));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.06);
    ctx.bezierCurveTo(-pLen * 0.58, -pLen * 0.32, -pLen * 0.58, -pLen * 1.02, 0, -pLen * 0.78);
    ctx.bezierCurveTo(pLen * 0.58, -pLen * 1.02, pLen * 0.58, -pLen * 0.32, 0, -r * 0.06);
    ctx.fill();

    ctx.strokeStyle = rgbaFromHex(spec.deep, 0.42);
    ctx.lineWidth = Math.max(0.8, r * 0.025);
    ctx.stroke();
    ctx.restore();
  }

  // Tiny center heart gem
  const cR = r * 0.18;
  ctx.fillStyle = '#FCECC0';
  ctx.beginPath();
  ctx.arc(0, 0, cR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgbaFromHex(spec.deep, 0.45);
  ctx.lineWidth = Math.max(0.75, r * 0.024);
  ctx.stroke();
}

function drawCherryBlossom(
  ctx: CanvasRenderingContext2D,
  r: number,
  spec: PastelColorSpec,
  seed: number,
): void {
  const petalCount = 5;
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2 - Math.PI / 2 + (seeded(seed, 280 + i) - 0.5) * 0.09;
    const pLen = r * (0.95 + seeded(seed, 290 + i) * 0.1);
    const pWid = r * 0.44;

    ctx.save();
    ctx.rotate(a);

    const grad = ctx.createLinearGradient(0, 0, pLen, 0);
    grad.addColorStop(0, rgbaFromHex(spec.deep, 0.62));
    grad.addColorStop(0.32, rgbaFromHex(spec.base, 0.82));
    grad.addColorStop(1, rgbaFromHex(spec.light, 0.92));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(r * 0.08, 0);
    ctx.bezierCurveTo(pLen * 0.3, -pWid * 0.85, pLen * 0.82, -pWid * 0.92, pLen, -pWid * 0.24);
    // Classic sakura V-notch at tip
    ctx.lineTo(pLen * 0.84, 0);
    ctx.lineTo(pLen, pWid * 0.24);
    ctx.bezierCurveTo(pLen * 0.82, pWid * 0.92, pLen * 0.3, pWid * 0.85, r * 0.08, 0);
    ctx.fill();

    ctx.strokeStyle = rgbaFromHex(spec.deep, 0.38);
    ctx.lineWidth = Math.max(0.75, r * 0.023);
    ctx.stroke();
    ctx.restore();
  }

  // Delicate sakura stamen filaments
  const stamenCount = 10;
  for (let i = 0; i < stamenCount; i++) {
    const a = (i / stamenCount) * Math.PI * 2 + seeded(seed, 310 + i) * 0.25;
    const len = r * (0.24 + seeded(seed, 320 + i) * 0.14);
    ctx.strokeStyle = rgbaFromHex(spec.deep, 0.55);
    ctx.lineWidth = Math.max(0.65, r * 0.018);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();

    ctx.fillStyle = '#E8BE68';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * len, Math.sin(a) * len, Math.max(1.1, r * 0.036), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = rgbaFromHex(spec.deep, 0.65);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
}

export interface RenderGardenOptions {
  now: number;
  swayIntensity?: number;
  reducedMotion?: boolean;
  skipAnimation?: boolean;
}

/** Render a single flower with watercolor wash, stem, and botanical petals */
export function drawFlower(
  ctx: CanvasRenderingContext2D,
  flower: FlowerItem,
  width: number,
  height: number,
  options: RenderGardenOptions,
): void {
  const {now, swayIntensity = 1, reducedMotion = false, skipAnimation = false} = options;
  const spec = COLOR_MAP[flower.colorId] ?? COLOR_MAP.sakura;

  const elapsed = skipAnimation ? 2000 : Math.max(0, now - flower.createdAt);
  const bloomDuration = reducedMotion ? 160 : 920;
  const progress = Math.min(1, elapsed / bloomDuration);

  // Base responsive flower radius scaled cleanly across phone & desktop
  const minDim = Math.min(width, height);
  const baseRadius = Math.max(20, Math.min(44, minDim * 0.068)) * flower.scale;

  // Organic gentle breeze oscillation
  const phase = seeded(flower.seed, 5) * Math.PI * 2;
  const speed = 0.00115 + seeded(flower.seed, 6) * 0.00045;
  const wave = reducedMotion ? 0 : Math.sin(now * speed + phase + flower.x * 2.8);
  const swayPx = wave * baseRadius * 0.14 * swayIntensity;
  const swayRot = wave * 0.055 * swayIntensity;

  const fx = flower.x * width + swayPx;
  const fy = flower.y * height;

  // 1. Watercolor bleed wash underneath
  drawWatercolorBleed(ctx, fx, fy, baseRadius * 1.15, spec, flower.seed, progress);

  // 2. Delicate stem & leaves
  if (!flower.isBud || flower.stemFactor > 0.4) {
    drawStemAndLeaves(ctx, fx, fy, baseRadius, flower.seed, flower.stemFactor, swayPx, progress);
  }

  // 3. Unfurling botanical petals
  const petalScale = skipAnimation ? 1 : easeOutBackSoft(Math.max(0, (progress - 0.06) / 0.94));
  if (petalScale <= 0.01) return;

  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(flower.rotation + swayRot + (1 - easeOutQuart(progress)) * 0.25);
  ctx.scale(petalScale, petalScale);
  ctx.globalAlpha = Math.min(1, progress * 1.6);

  if (flower.isBud) {
    // Soft tiny companion watercolor bud
    const r = baseRadius * 0.66;
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, rgbaFromHex(spec.deep, 0.72));
    grad.addColorStop(0.6, rgbaFromHex(spec.base, 0.85));
    grad.addColorStop(1, rgbaFromHex(spec.light, 0.8));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.2, r * 0.56, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgbaFromHex(spec.deep, 0.42);
    ctx.lineWidth = Math.max(0.7, r * 0.05);
    ctx.stroke();
  } else {
    switch (flower.type) {
      case 'daisy':
        drawDaisy(ctx, baseRadius, spec, flower.seed);
        break;
      case 'rose':
        drawRose(ctx, baseRadius, spec, flower.seed);
        break;
      case 'tulip':
        drawTulip(ctx, baseRadius, spec, flower.seed);
        break;
      case 'cosmos':
        drawCosmos(ctx, baseRadius, spec, flower.seed);
        break;
      case 'heart':
        drawHeartFlower(ctx, baseRadius, spec, flower.seed);
        break;
      case 'cherry':
        drawCherryBlossom(ctx, baseRadius, spec, flower.seed);
        break;
    }
  }

  ctx.restore();
}

export function drawDriftingPetals(
  ctx: CanvasRenderingContext2D,
  petals: DriftingPetal[],
): void {
  for (const p of petals) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -p.size * 0.5);
    ctx.bezierCurveTo(p.size * 0.7, -p.size * 0.4, p.size * 0.7, p.size * 0.5, 0, p.size * 0.65);
    ctx.bezierCurveTo(-p.size * 0.7, p.size * 0.5, -p.size * 0.7, -p.size * 0.4, 0, -p.size * 0.5);
    ctx.fill();
    ctx.restore();
  }
}

/** Render entire garden (background + blooms) */
export function renderGardenCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  flowers: FlowerItem[],
  options: RenderGardenOptions,
): void {
  drawPaperBackground(ctx, width, height);
  // Sort slightly by y so lower stems/flowers layer naturally like a botanical meadow
  const ordered = [...flowers].sort((a, b) => a.y - b.y || a.createdAt - b.createdAt);
  for (const flower of ordered) {
    drawFlower(ctx, flower, width, height, options);
  }
}

/** Generate high-resolution keepsake PNG Blob, including 1800x3200 portrait */
export async function exportGardenToPngBlob(params: {
  flowers: FlowerItem[];
  dateLabel: string;
  note?: string;
  includeStamp?: boolean;
  aspectRatio?: number;
}): Promise<Blob> {
  const {flowers, dateLabel, note, includeStamp = true, aspectRatio = 3 / 4} = params;

  const exportWidth = 1800;
  const clampedRatio = Math.max(9 / 16, Math.min(1.45, aspectRatio));
  const exportHeight = Math.round(exportWidth / clampedRatio);

  const canvas = document.createElement('canvas');
  canvas.width = exportWidth;
  canvas.height = exportHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('캔버스를 초기화할 수 없습니다.');
  }

  renderGardenCanvas(ctx, exportWidth, exportHeight, flowers, {
    now: Date.now() + 5000,
    swayIntensity: 0,
    reducedMotion: true,
    skipAnimation: true,
  });

  // Subtle fine paper mat frame
  ctx.save();
  const inset = 44;
  ctx.strokeStyle = 'rgba(190, 174, 156, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(inset, inset, exportWidth - inset * 2, exportHeight - inset * 2);

  if (includeStamp) {
    // Soft bottom ivory gradient for crisp typography readability
    const footerH = 260;
    const footerGrad = ctx.createLinearGradient(0, exportHeight - footerH, 0, exportHeight);
    footerGrad.addColorStop(0, 'rgba(250, 247, 242, 0)');
    footerGrad.addColorStop(0.45, 'rgba(250, 247, 242, 0.76)');
    footerGrad.addColorStop(1, 'rgba(250, 247, 242, 0.94)');
    ctx.fillStyle = footerGrad;
    ctx.fillRect(0, exportHeight - footerH, exportWidth, footerH);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#3A332E';
    ctx.font = '700 44px "Gowun Batang", Georgia, serif';
    ctx.fillText('꽃자리', exportWidth / 2, exportHeight - 134);

    ctx.fillStyle = '#6D625A';
    ctx.font = '400 28px "Gowun Batang", Georgia, serif';
    const subtitle = note?.trim()
      ? note.trim().slice(0, 42)
      : '마음이 머문 자리에 꽃이 피어납니다.';
    ctx.fillText(subtitle, exportWidth / 2, exportHeight - 88);

    ctx.fillStyle = '#92857B';
    ctx.font = '400 22px "Noto Sans KR", sans-serif';
    ctx.fillText(`${dateLabel}  ·  오늘 하루, 꽃 한 송이`, exportWidth / 2, exportHeight - 48);
  }
  ctx.restore();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('이미지 생성에 실패했습니다.'));
      },
      'image/png',
      1.0,
    );
  });
}
