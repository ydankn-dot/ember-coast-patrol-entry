// Three sorties, three different jobs, three times of day. Each mission is
// plain data: where the rings hang, where the cargo goes, what "done" means.

export const MISSIONS = [
  {
    id: 'ring-run', name: 'Sortie 1 · Dawn Ring Run', palette: 'dawn',
    brief: 'Thread all 8 survey rings over the coast, then land back at Ember Field.',
    rings: [
      [0, 190, 1500], [-520, 250, 2150], [-1250, 330, 2600], [-1500, 430, 3450],
      [-700, 520, 4200], [350, 470, 4450], [1150, 360, 3750], [900, 240, 2500],
    ],
    cargo: null, wind: 2.5, par: 210,
  },
  {
    id: 'cargo', name: 'Sortie 2 · Lighthouse Cargo', palette: 'noon',
    brief: 'Carry the crate to the lighthouse buoy and drop it with SPACE inside the marker, then land.',
    rings: [[-350, 220, 1300], [-800, 260, 600]],
    cargo: { x: -1080, z: -760, radius: 190 },
    wind: 4.5, par: 240,
  },
  {
    id: 'dusk-patrol', name: 'Sortie 3 · Dusk Patrol', palette: 'dusk',
    brief: 'Last light over the spine: 6 rings in a crosswind, low fuel, land before dark.',
    rings: [
      [250, 300, 1800], [900, 520, 2800], [300, 680, 3900],
      [-650, 620, 4300], [-1200, 420, 3300], [-450, 260, 2100],
    ],
    cargo: null, wind: 7.5, par: 260, startFuel: 62,
  },
];

export function freshMissionState(mission) {
  return {
    mission, ringIndex: 0, cargoDropped: false, cargoHit: false,
    elapsed: 0, finished: false,
  };
}

export function objectiveText(state) {
  const m = state.mission;
  if (state.finished) return 'Sortie complete — well flown.';
  if (state.ringIndex < m.rings.length)
    return `Ring ${state.ringIndex + 1} of ${m.rings.length} — fly through the glowing hoop`;
  if (m.cargo && !state.cargoDropped) return 'Over the buoy marker? Press SPACE to drop the crate';
  if (m.cargo && !state.cargoHit) return 'Crate missed the marker — land, re-load, try again';
  return 'All objectives done — land on runway 36 at Ember Field (gear down: G)';
}

// Where the guidance arrow points, or null when it is time to land.
export function objectivePoint(state) {
  const m = state.mission;
  if (state.ringIndex < m.rings.length) {
    const [x, y, z] = m.rings[state.ringIndex];
    return { x, y, z, label: 'RING' };
  }
  if (m.cargo && !state.cargoDropped) return { x: m.cargo.x, y: 60, z: m.cargo.z, label: 'DROP' };
  return { x: 0, y: 40, z: 180, label: 'RWY 36' };
}
