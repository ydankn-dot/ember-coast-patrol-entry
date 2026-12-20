// The island: one analytic height field, so physics, rendering and the
// minimap all agree on where the ground is. A flat south shore holds the
// runway; hills rise to a snowy spine in the north; sea all around.

import { RUNWAY, clamp, hash2 } from './config.js';

export function terrainHeight(x, z) {
  const d = Math.hypot(x * 0.82, (z - 900) * 0.62);      // island falloff
  const coast = clamp(1 - d / 2650, 0, 1);
  let h = Math.pow(coast, 1.6) * 115;
  h += Math.max(0, Math.sin(x * 0.0011 + 1.7) * Math.cos(z * 0.0009 - 0.6)) * 195 * coast;
  h += Math.max(0, Math.sin(x * 0.00045 - z * 0.0008)) * 255 * coast * coast; // north spine
  h += Math.sin(x * 0.004) * Math.cos(z * 0.0034) * 22 * coast;              // detail
  h += Math.abs(Math.sin(x * 0.0016 + z * 0.0011)) * 55 * coast * coast;     // ridges
  h += Math.sin(x * 0.011 + z * 0.007) * 6 * coast;                          // texture
  h += (hash2(Math.floor(x / 90), Math.floor(z / 90)) - 0.5) * 7 * coast;
  // Flatten the airfield apron around the runway.
  const ax = Math.abs(x - RUNWAY.x), az = z > RUNWAY.zNear - 260 && z < RUNWAY.zFar + 260;
  if (az && ax < 320) {
    const t = clamp((ax - 90) / 230, 0, 1);
    h = RUNWAY.elevation * (1 - t) + h * t;
  }
  return h - 6; // sea level is y = 0, shore sits just above it
}

export function groundAt(x, z) {
  return Math.max(0, terrainHeight(x, z));
}

export function onRunway(x, z) {
  return Math.abs(x - RUNWAY.x) < RUNWAY.halfWidth && z > RUNWAY.zNear && z < RUNWAY.zFar;
}

// Colour of one terrain facet from its height, slope and a stable dither.
export function facetColour(h, slope, x, z, pal) {
  if (h < 2.5) return pal.water;
  if (h < 9) return pal.sand;
  const dither = hash2(Math.floor(x / 130), Math.floor(z / 130));
  if (h > 330) return pal.snow;
  if (slope > 0.85 || h > 250) return dither > 0.5 ? pal.rock : pal.forest;
  if (h > 120) return dither > 0.45 ? pal.forest : pal.grass;
  return dither > 0.6 ? pal.forest : pal.grass;
}

// Fixed scenery: pine clusters, the harbour village and the lighthouse.
// Positions come from the hash, so they never move between runs.
export function scenery() {
  const items = [];
  for (let i = 0; i < 900; i++) {
    const x = (hash2(i, 7) - 0.5) * 5600, z = hash2(i, 13) * 5600 - 1400;
    const h = terrainHeight(x, z);
    if (h > 12 && h < 240 && Math.abs(x) > 150) items.push({ kind: 'pine', x, z, y: h, s: 0.8 + hash2(i, 3) * 0.9 });
  }
  for (let i = 0; i < 26; i++) { // village east of the airfield
    const x = 420 + (hash2(i, 21) - 0.5) * 520, z = -60 + hash2(i, 23) * 620;
    const h = terrainHeight(x, z);
    if (h > 4) items.push({ kind: 'house', x, z, y: h, s: 0.8 + hash2(i, 5) * 0.7, hue: hash2(i, 9) });
  }
  items.push({ kind: 'lighthouse', x: -980, z: -520, y: Math.max(4, terrainHeight(-980, -520)), s: 1 });
  items.push({ kind: 'tower', x: 150, z: 120, y: RUNWAY.elevation, s: 1 });
  items.push({ kind: 'hangar', x: -170, z: 300, y: RUNWAY.elevation, s: 1 });
  return items;
}
