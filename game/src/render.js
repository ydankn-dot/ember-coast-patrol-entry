// Software 3D on a 2D canvas: a projected height-field island, painter's
// order, fog to the horizon, and a chase or cockpit camera that banks with
// the aeroplane but never fights the pilot.

import { RUNWAY, clamp, lerp, hash2 } from './config.js';
import { terrainHeight, facetColour, scenery } from './terrain.js';

const SCENERY = scenery();
let W = 1280, H = 720;

export function resize(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

// Camera basis from yaw/pitch; roll is applied to the screen at draw time.
export function makeCamera(plane, view, time) {
  const back = view === 'cockpit' ? 0 : 46, up = view === 'cockpit' ? 3.4 : 13;
  const cy = Math.cos(plane.yaw), sy = Math.sin(plane.yaw);
  const cam = {
    x: plane.x - sy * back, y: plane.y + up, z: plane.z - cy * back,
    yaw: plane.yaw, pitch: plane.pitch * 0.72 - (view === 'cockpit' ? 0.02 : 0.045),
    roll: plane.roll * (view === 'cockpit' ? 0.92 : 0.55),
  };
  cam.fwd = [Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)];
  cam.right = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)];
  cam.up = [ // fwd × right points at the sky
    cam.fwd[1] * cam.right[2] - cam.fwd[2] * cam.right[1],
    cam.fwd[2] * cam.right[0] - cam.fwd[0] * cam.right[2],
    cam.fwd[0] * cam.right[1] - cam.fwd[1] * cam.right[0],
  ];
  cam.focal = H * 0.92;
  cam.time = time;
  return cam;
}

export function project(cam, x, y, z) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const cz = dx * cam.fwd[0] + dy * cam.fwd[1] + dz * cam.fwd[2];
  if (cz < 4) return null;
  const cx = dx * cam.right[0] + dy * cam.right[1] + dz * cam.right[2];
  const cy = dx * cam.up[0] + dy * cam.up[1] + dz * cam.up[2];
  let sx = cx / cz * cam.focal, sy = -cy / cz * cam.focal;
  const cr = Math.cos(cam.roll), sr = Math.sin(cam.roll);   // bank the horizon
  const rx = sx * cr - sy * sr, ry = sx * sr + sy * cr;
  return { x: W / 2 + rx, y: H / 2 + ry, depth: cz, scale: cam.focal / cz };
}

function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

function shadeColour(rgb, f) {
  const m = rgb.match(/\d+/g).map(Number);
  return `rgb(${Math.min(255, m[0] * f) | 0},${Math.min(255, m[1] * f) | 0},${Math.min(255, m[2] * f) | 0})`;
}
function mixFog(hex, fogHex, t) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(fogHex.slice(1), 16);
  const r = lerp(a >> 16, b >> 16, t), g = lerp((a >> 8) & 255, (b >> 8) & 255, t), bl = lerp(a & 255, b & 255, t);
  return `rgb(${r | 0},${g | 0},${bl | 0})`;
}

export function drawSky(ctx, cam, pal) {
  const horizon = H / 2 + Math.tan(-cam.pitch) * cam.focal * 0.55;
  const grad = ctx.createLinearGradient(0, 0, 0, Math.max(H, horizon + 200));
  grad.addColorStop(0, pal.skyTop); grad.addColorStop(0.45, pal.skyMid);
  grad.addColorStop(0.72, pal.skyLow); grad.addColorStop(1, pal.fog);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.rotate(cam.roll); ctx.translate(-W / 2, -H / 2);
  ctx.fillStyle = grad; ctx.fillRect(-W * 0.4, -H * 0.6, W * 1.8, H * 2.2);
  // Sun low over the sea, with a halo.
  const sun = project({ ...cam, roll: 0 }, cam.x - 2600, cam.y + 620, cam.z + 5200);
  if (sun) {
    const halo = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 260);
    halo.addColorStop(0, pal.sun); halo.addColorStop(0.18, pal.skyLow); halo.addColorStop(1, 'rgba(255,200,140,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sun.x, sun.y, 260, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff8e6'; ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, 7); ctx.fill();
  }
  ctx.restore();
  // Drifting cloud banks, placed by hash so they hold still between frames.
  ctx.fillStyle = pal.cloud;
  for (let i = 0; i < 42; i++) {
    const a = hash2(i, 31) * Math.PI * 2, r = 1700 + hash2(i, 37) * 2400;
    const p = project(cam, cam.x + Math.sin(a) * r, 470 + hash2(i, 41) * 330, cam.z + Math.cos(a) * r);
    if (!p || p.x < -300 || p.x > W + 300) continue;
    const s = clamp(p.scale * 200, 14, 118);
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse(p.x + (k - 1.5) * s * 0.55, p.y + Math.sin(k * 2.1 + i) * s * 0.1, s * (0.62 - k * 0.07), s * 0.2, 0, 0, 7);
      ctx.fill();
    }
  }
}

export function drawTerrain(ctx, cam, pal) {
  const step = 84, radius = 2500;
  const gx = Math.round(cam.x / step) * step, gz = Math.round(cam.z / step) * step;
  const quads = [];
  for (let x = gx - radius; x < gx + radius; x += step) {
    for (let z = gz - radius; z < gz + radius; z += step) {
      const cx = x + step / 2, cz = z + step / 2;
      const d = Math.hypot(cx - cam.x, cz - cam.z);
      if (d > radius) continue;
      const h = [terrainHeight(x, z), terrainHeight(x + step, z), terrainHeight(x + step, z + step), terrainHeight(x, z + step)];
      quads.push({ x, z, h, d, mid: (h[0] + h[1] + h[2] + h[3]) / 4 });
    }
  }
  quads.sort((a, b) => b.d - a.d);
  for (const q of quads) {
    const pts = [
      project(cam, q.x, Math.max(0, q.h[0]), q.z), project(cam, q.x + step, Math.max(0, q.h[1]), q.z),
      project(cam, q.x + step, Math.max(0, q.h[2]), q.z + step), project(cam, q.x, Math.max(0, q.h[3]), q.z + step),
    ];
    if (pts.some(p => !p)) continue;
    const slope = (Math.max(...q.h) - Math.min(...q.h)) / step;
    let colour = facetColour(q.mid, slope, q.x, q.z, pal);
    if (q.mid < 2.5 && hash2(q.x / step, q.z / step) > 0.86) colour = pal.waterHi; // sun glitter
    const fogT = clamp((q.d - 1400) / 2600, 0, 0.55);
    const shade = clamp(0.82 + (q.h[2] - q.h[0]) / step * 0.55 + hash2(q.x, q.z) * 0.14, 0.62, 1.22);
    poly(ctx, pts, shadeColour(mixFog(colour, pal.fog, fogT), shade));
  }
  drawRunway(ctx, cam, pal);
  drawScenery(ctx, cam, pal);
}

function drawRunway(ctx, cam, pal) {
  const y = RUNWAY.elevation + 0.4, hw = RUNWAY.halfWidth;
  const corners = [[-hw, RUNWAY.zNear], [hw, RUNWAY.zNear], [hw, RUNWAY.zFar], [-hw, RUNWAY.zFar]]
    .map(([x, z]) => project(cam, x, y, z));
  if (corners.some(p => !p)) return;
  poly(ctx, corners, '#3c4048');
  // Threshold bars, centreline dashes and edge lights.
  const mark = (x, z, w, l, colour) => {
    const pts = [[x - w, z], [x + w, z], [x + w, z + l], [x - w, z + l]].map(([a, b]) => project(cam, a, y + 0.3, b));
    if (pts.every(Boolean)) poly(ctx, pts, colour);
  };
  for (let i = -3; i <= 3; i++) mark(i * 8, RUNWAY.zNear + 26, 2.2, 42, '#f5f2e8');
  for (let z = RUNWAY.zNear + 120; z < RUNWAY.zFar - 60; z += 90) mark(0, z, 1.6, 44, '#f5f2e8');
  ctx.fillStyle = pal.accent;
  for (let z = RUNWAY.zNear; z <= RUNWAY.zFar; z += 75) for (const sx of [-hw - 4, hw + 4]) {
    const p = project(cam, sx, y + 2, z);
    if (p) { ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.scale * 1.6, 1, 5), 0, 7); ctx.fill(); }
  }
}

function drawScenery(ctx, cam, pal) {
  const near = SCENERY
    .map(s => ({ s, d: Math.hypot(s.x - cam.x, s.z - cam.z) }))
    .filter(o => o.d < 2400).sort((a, b) => b.d - a.d);
  for (const { s, d } of near) {
    const base = project(cam, s.x, s.y, s.z);
    if (!base || base.x < -80 || base.x > W + 80) continue;
    const fogT = clamp((d - 1000) / 2400, 0, 0.6);
    if (s.kind === 'pine') {
      const hgt = Math.min(120, 26 * s.s * base.scale), wid = Math.min(42, 9 * s.s * base.scale);
      if (hgt < 3) continue;
      ctx.fillStyle = mixFog(pal.forest, pal.fog, fogT);
      ctx.beginPath();
      ctx.moveTo(base.x, base.y - hgt); ctx.lineTo(base.x - wid, base.y); ctx.lineTo(base.x + wid, base.y);
      ctx.closePath(); ctx.fill();
    } else if (s.kind === 'house') {
      const w = Math.min(90, 22 * s.s * base.scale), hgt = Math.min(52, 13 * s.s * base.scale);
      if (w < 3) continue;
      ctx.fillStyle = mixFog(s.hue > 0.5 ? '#e8dcc4' : '#d9b48f', pal.fog, fogT);
      ctx.fillRect(base.x - w / 2, base.y - hgt, w, hgt);
      ctx.fillStyle = mixFog('#a34a38', pal.fog, fogT);
      ctx.beginPath(); ctx.moveTo(base.x - w * 0.62, base.y - hgt);
      ctx.lineTo(base.x, base.y - hgt * 1.55); ctx.lineTo(base.x + w * 0.62, base.y - hgt);
      ctx.closePath(); ctx.fill();
    } else if (s.kind === 'lighthouse') {
      const hgt = Math.min(230, 120 * base.scale), w = Math.min(26, 13 * base.scale);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#c33f2e' : '#f4efe4';
        ctx.fillRect(base.x - w / 2, base.y - hgt * (i + 1) / 5, w, hgt / 5);
      }
      const lamp = project(cam, s.x, s.y + 126, s.z);
      if (lamp) {
        const glow = ctx.createRadialGradient(lamp.x, lamp.y, 2, lamp.x, lamp.y, 60 * base.scale + 12);
        glow.addColorStop(0, 'rgba(255,240,190,0.95)'); glow.addColorStop(1, 'rgba(255,240,190,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lamp.x, lamp.y, 60 * base.scale + 12, 0, 7); ctx.fill();
      }
    } else if (s.kind === 'tower') {
      const hgt = Math.min(150, 64 * base.scale), w = Math.min(46, 20 * base.scale);
      ctx.fillStyle = mixFog('#cfd6da', pal.fog, fogT);
      ctx.fillRect(base.x - w / 2, base.y - hgt, w, hgt);
      ctx.fillStyle = '#22303c'; ctx.fillRect(base.x - w * 0.7, base.y - hgt - 12 * base.scale, w * 1.4, 12 * base.scale);
    } else if (s.kind === 'hangar') {
      const w = Math.min(210, 90 * base.scale), hgt = Math.min(70, 30 * base.scale);
      ctx.fillStyle = mixFog('#7d8a8f', pal.fog, fogT);
      ctx.beginPath(); ctx.ellipse(base.x, base.y, w / 2, hgt, 0, Math.PI, 0); ctx.fill();
    }
  }
}

// The next ring glows and pulses; later rings wait dim; done rings vanish.
export function drawRings(ctx, cam, state, time) {
  const rings = state.mission.rings;
  for (let i = rings.length - 1; i >= state.ringIndex; i--) {
    const [x, y, z] = rings[i];
    const active = i === state.ringIndex;
    const radius = 46, pts = [];
    for (let k = 0; k <= 28; k++) {
      const a = k / 28 * Math.PI * 2;
      pts.push(project(cam, x + Math.cos(a) * radius, y + Math.sin(a) * radius, z));
    }
    if (pts.some(p => !p)) continue;
    ctx.beginPath();
    pts.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.strokeStyle = active ? '#ffd24d' : 'rgba(255,210,77,0.35)';
    ctx.lineWidth = active ? 7 + Math.sin(time * 4) * 1.6 : 3;
    ctx.shadowColor = active ? '#ffb454' : 'transparent'; ctx.shadowBlur = active ? 22 : 0;
    ctx.stroke(); ctx.shadowBlur = 0;
    if (active) { // chevrons point the way through
      const c = project(cam, x, y, z);
      if (c) {
        ctx.fillStyle = '#fff3c4'; ctx.font = `700 ${clamp(c.scale * 22, 12, 30)}px system-ui`;
        ctx.textAlign = 'center'; ctx.fillText('▼', c.x, c.y - radius * c.scale - 14);
      }
    }
  }
  const cargo = state.mission.cargo;
  if (cargo && !state.cargoDropped) { // buoy marker: a lit circle on the sea
    const pts = [];
    for (let k = 0; k <= 30; k++) {
      const a = k / 30 * Math.PI * 2;
      pts.push(project(cam, cargo.x + Math.cos(a) * cargo.radius, 2, cargo.z + Math.sin(a) * cargo.radius));
    }
    if (pts.every(Boolean)) {
      ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      ctx.strokeStyle = '#ffdf6b'; ctx.lineWidth = 5; ctx.setLineDash([16, 10]); ctx.stroke(); ctx.setLineDash([]);
    }
  }
}
