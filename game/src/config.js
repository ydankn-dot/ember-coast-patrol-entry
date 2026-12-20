// Ember Coast Patrol — shared constants: palettes for the three times of day,
// aircraft limits, and the runway the whole island is built around.

export const RUNWAY = {
  // A north-south strip on the flat south shore. Heading 360 lands on it.
  x: 0, zNear: -260, zFar: 640, halfWidth: 34, elevation: 14,
};

export const PLANE = {
  minSpeed: 0, maxSpeed: 118,        // metres per second
  stallSpeed: 34, rotateSpeed: 42,
  maxPitch: 0.62, maxRoll: 1.15,     // radians
  turnRate: 0.62, climbRate: 0.55,
  fuelBurn: 0.55,                    // percent per second at full throttle
};

export const PALETTES = {
  dawn: {
    skyTop: '#2c4a7c', skyMid: '#7fa6c9', skyLow: '#f6c177', sun: '#ffe3a3',
    fog: '#cdb49b', water: '#2e6f8e', waterHi: '#7fc4c9', sand: '#e8cf9e',
    grass: '#6f9e57', forest: '#3f6b46', rock: '#8a7a68', snow: '#f4ede2',
    cloud: 'rgba(255,238,220,0.85)', accent: '#ffb454',
  },
  noon: {
    skyTop: '#2f6fb8', skyMid: '#79b5e0', skyLow: '#d9eef5', sun: '#fff6d8',
    fog: '#cfe4ec', water: '#1f7a9c', waterHi: '#8fd8dd', sand: '#eed9a4',
    grass: '#74a854', forest: '#40704a', rock: '#93826e', snow: '#ffffff',
    cloud: 'rgba(255,255,255,0.9)', accent: '#ffcf4d',
  },
  dusk: {
    skyTop: '#2a2a5e', skyMid: '#7a4a7e', skyLow: '#f08a4b', sun: '#ffb36b',
    fog: '#a97a72', water: '#2c4a72', waterHi: '#e08a5a', sand: '#d9b384',
    grass: '#5d7d4c', forest: '#35543e', rock: '#7a6658', snow: '#f2d8c8',
    cloud: 'rgba(255,205,170,0.8)', accent: '#ff9a3d',
  },
};

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const headingDeg = (yaw) => ((Math.round(yaw * 180 / Math.PI) % 360) + 360) % 360;

// Deterministic hash noise: same seed, same island, every run and screenshot.
export function hash2(x, z) {
  let n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
