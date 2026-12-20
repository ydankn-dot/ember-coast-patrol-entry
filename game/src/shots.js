// Staged stills for the entry screenshots (?shot=cover|cockpit|dusk|debrief).
// Each one parks the real game in a real moment — same renderer, same HUD,
// no editing — so the pictures are exactly what a player sees.

export function stageShot(game, name) {
  if (name === 'cover') {           // dawn, banking toward ring 1 over the coast
    game.startSortie(0);
    Object.assign(game.plane, { x: 260, y: 330, z: -620, yaw: -0.14, pitch: 0.01, roll: 0.26,
      speed: 68, throttle: 0.66, fuel: 88, gear: false, landed: false, airborne: true });
    game.state.elapsed = 96; game.score = 1200; game.screen = 'flying';
    game.message = 'Ring 1 ahead — hold the bank'; game.messageT = 9;
  } else if (name === 'cockpit') {  // noon, final approach over the harbour
    game.startSortie(1);
    Object.assign(game.plane, { x: 26, y: 150, z: -980, yaw: -0.03, pitch: -0.07, roll: -0.06,
      speed: 52, throttle: 0.34, fuel: 57, gear: true, flaps: true, landed: false, airborne: true });
    game.state.ringIndex = 2; game.state.cargoDropped = true; game.state.cargoHit = true;
    game.state.elapsed = 188; game.score = 3400; game.screen = 'flying'; game.view = 'cockpit';
    game.message = 'Crate delivered — land on runway 36'; game.messageT = 9;
  } else if (name === 'dusk') {     // last light on the spine, ring ahead
    game.startSortie(2);
    Object.assign(game.plane, { x: 980, y: 655, z: 2450, yaw: -0.46, pitch: 0.02, roll: -0.34,
      speed: 78, throttle: 0.76, fuel: 41, gear: false, landed: false, airborne: true });
    game.state.ringIndex = 2; game.state.elapsed = 141; game.score = 5200; game.screen = 'flying';
    game.message = 'Crosswind gusting — crab into it'; game.messageT = 9;
  } else if (name === 'debrief') {  // patrol complete over a dawn coast
    game.startSortie(0);
    Object.assign(game.plane, { x: 340, y: 360, z: -760, yaw: -0.2, pitch: 0.01, roll: 0.3,
      speed: 68, throttle: 0.6, fuel: 34, damage: 12, gear: false, landed: false, airborne: true });
    game.sortie = 2; game.score = 7850; game.screen = 'won';
    game.debriefLine = 'All three sorties flown. The coast is quiet tonight.';
  } else if (name === 'title') {
    game.startSortie(0);
    Object.assign(game.plane, { x: -240, y: 260, z: 900, yaw: 0.35, pitch: 0.02, roll: 0.24,
      speed: 70, throttle: 0.65, gear: false, landed: false, airborne: true });
    game.screen = 'title';
  }
  game.refreshGuide();
}
