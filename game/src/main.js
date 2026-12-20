// Ember Coast Patrol — main loop and game state. Screens: title, flying,
// sortie debrief, patrol complete, crashed. Score rewards rings, the cargo
// drop, gentle landings and beating par; fuel and hull make it a decision.

import { PALETTES, clamp } from './config.js';
import { MISSIONS, freshMissionState, objectivePoint } from './missions.js';
import { freshPlane, stepFlight, atAirfield } from './flight.js';
import { resize, makeCamera, project, drawSky, drawTerrain, drawRings } from './render.js';
import { drawAircraft, drawCockpit } from './aircraft.js';
import { drawHud, drawGuide, drawTitle, drawDebrief } from './hud.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
let ctx = resize(canvas);
window.addEventListener('resize', () => { ctx = resize(canvas); });
const input = makeInput(canvas);
const audio = makeAudio();

const game = {
  screen: 'title', sortie: 0, score: 0, time: 0, view: 'chase',
  plane: freshPlane(), state: freshMissionState(MISSIONS[0]),
  message: '', messageT: 0, debriefLine: '', guide: null, crate: null, paused: false,

  startSortie(index) {
    this.sortie = index;
    const mission = MISSIONS[index];
    this.state = freshMissionState(mission);
    this.plane = freshPlane(mission.startFuel ?? 100);
    this.crate = null; this.view = 'chase'; this.paused = false;
    this.say(`${mission.name} — ${mission.brief}`, 6);
    this.refreshGuide();
  },
  say(s, seconds = 4) { this.message = s; this.messageT = seconds; },
  refreshGuide() { this.guide = objectivePoint(this.state); },
};
game.startSortie(0);
// Title backdrop: already airborne over the dawn coast.
Object.assign(game.plane, { x: -240, y: 260, z: 900, yaw: 0.35, roll: 0.24, speed: 70, throttle: 0.65, gear: false, landed: false });

const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) stageShot(game, shotName);

function handleActions() {
  for (const action of input.actions.splice(0)) {
    audio.start();
    if (action === 'confirm') {
      if (game.screen === 'title') { game.score = 0; game.startSortie(0); game.screen = 'flying'; }
      else if (game.screen === 'debrief') { game.startSortie(game.sortie + 1); game.screen = 'flying'; }
      else if (game.screen === 'won' || game.screen === 'crashed') { game.score = 0; game.startSortie(0); game.screen = 'flying'; }
    }
    if (game.screen !== 'flying') continue;
    const p = game.plane;
    if (action === 'gear') { p.gear = !p.gear; game.say(p.gear ? 'Gear down' : 'Gear up', 2); }
    if (action === 'flaps') { p.flaps = !p.flaps; game.say(p.flaps ? 'Flaps down — slower, steadier' : 'Flaps up', 2); }
    if (action === 'camera') game.view = game.view === 'chase' ? 'cockpit' : 'chase';
    if (action === 'mute') game.say(audio.toggleMute() ? 'Sound off' : 'Sound on', 2);
    if (action === 'pause') { game.paused = !game.paused; game.say(game.paused ? 'Paused — P to resume' : 'Flying', 2); }
    if (action === 'restart') { game.startSortie(game.sortie); }
    if (action === 'drop') dropCrate();
  }
}

function dropCrate() {
  const m = game.state.mission, p = game.plane;
  if (!m.cargo || game.state.cargoDropped || p.landed) return;
  game.state.cargoDropped = true;
  game.crate = { x: p.x, y: p.y, z: p.z, vx: Math.sin(p.yaw) * p.speed, vz: Math.cos(p.yaw) * p.speed, vy: 0 };
  audio.drop(); game.say('Crate away!', 3); game.refreshGuide();
}

function update(dt) {
  game.time += dt;
  if (game.messageT > 0) game.messageT -= dt;
  if (game.screen === 'title') { // slow scenic bank behind the title
    game.plane.yaw += dt * 0.05; game.plane.x += Math.sin(game.plane.yaw) * 40 * dt;
    game.plane.z += Math.cos(game.plane.yaw) * 40 * dt;
    return;
  }
  if (game.screen !== 'flying' || game.paused) return;
  const p = game.plane, state = game.state;
  state.elapsed += dt;
  const events = stepFlight(p, input.poll(), dt, state.mission.wind);
  audio.update(p);
  for (const e of events) {
    if (e === 'takeoff') game.say('Airborne — gear up with G', 3);
    if (e === 'touchdown') { audio.thud(); game.say('Touchdown. Brake with B, stop to refuel', 4); }
    if (e === 'field-landing') { audio.thud(); game.say('Off-strip landing — hull took a knock', 4); }
    if (e === 'hard') game.say('Hard arrival! Ease the sink rate next time', 4);
    if (e === 'crash' || e === 'belly' || e === 'broke-up') {
      game.screen = 'crashed';
      game.debriefLine = e === 'belly' ? 'Gear-up landing. The strip crew is not amused.'
        : e === 'broke-up' ? 'The airframe gave up. Overspeed and damage add up.'
        : 'You met the island the fast way. Watch sink, bank and speed.';
      audio.thud();
    }
  }

  // Rings: crossing the hoop plane near its centre counts.
  if (state.ringIndex < state.mission.rings.length) {
    const [rx, ry, rz] = state.mission.rings[state.ringIndex];
    if (Math.hypot(p.x - rx, p.y - ry, p.z - rz) < 52) {
      state.ringIndex++; game.score += 400; audio.ring();
      game.say(`Ring ${state.ringIndex} of ${state.mission.rings.length} — +400`, 3);
      game.refreshGuide();
    }
  }
  // Falling crate with a parachute drag.
  if (game.crate) {
    const c = game.crate;
    c.vy = Math.max(-16, c.vy - 22 * dt); c.vx *= 1 - dt * 0.7; c.vz *= 1 - dt * 0.7;
    c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
    if (c.y <= 2) {
      const m = state.mission;
      state.cargoHit = Math.hypot(c.x - m.cargo.x, c.z - m.cargo.z) < m.cargo.radius;
      game.crate = null;
      if (state.cargoHit) { game.score += 900; audio.ring(); game.say('Crate on the buoy — +900. Land at Ember Field', 5); }
      else game.say('Crate missed. Land, re-load, drop again', 5);
      game.refreshGuide();
    }
  }
  // Stopping at the airfield: finish, re-load, or refuel and repair.
  if (atAirfield(p) && state.elapsed > 20) {
    const done = state.ringIndex >= state.mission.rings.length &&
      (!state.mission.cargo || state.cargoHit);
    if (done) {
      const timeBonus = Math.max(0, Math.round((state.mission.par - state.elapsed) * 6));
      const gentle = Math.round((100 - p.damage) * 4) + Math.round(p.fuel * 3);
      game.score += 600 + timeBonus + gentle;
      audio.fanfare();
      if (game.sortie >= MISSIONS.length - 1) {
        game.screen = 'won';
        game.debriefLine = 'All three sorties flown. The coast is quiet tonight.';
      } else {
        game.screen = 'debrief';
        game.debriefLine = `${state.mission.name} done — landing 600, time +${timeBonus}, care +${gentle}.`;
      }
    } else if (state.mission.cargo && state.cargoDropped && !state.cargoHit) {
      state.cargoDropped = false; p.fuel = 100; p.damage = Math.max(0, p.damage - 40);
      game.say('New crate loaded, tanks full. Off you go', 4); game.refreshGuide();
    } else if (p.fuel < 99 || p.damage > 1) {
      p.fuel = 100; p.damage = 0; game.score = Math.max(0, game.score - 150);
      game.say('Refuelled and repaired (−150). The job is not done yet', 4);
    }
  }
  if (p.fuel <= 0 && !p.landed && game.messageT <= 0) game.say('Tanks dry — glide for the strip!', 4);
}

function draw() {
  const W = canvas.clientWidth, H = canvas.clientHeight;
  const pal = PALETTES[game.state.mission.palette];
  const cam = makeCamera(game.plane, game.view, game.time);
  drawSky(ctx, cam, pal);
  drawTerrain(ctx, cam, pal);
  drawRings(ctx, cam, game.state, game.time);
  if (game.crate) { // crate under its parachute
    const c = project(cam, game.crate.x, game.crate.y, game.crate.z);
    if (c) {
      ctx.fillStyle = '#e8e2d4';
      ctx.beginPath(); ctx.ellipse(c.x, c.y - 26 * c.scale, 30 * c.scale, 12 * c.scale, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#a9713d'; ctx.fillRect(c.x - 11 * c.scale, c.y - 9 * c.scale, 22 * c.scale, 18 * c.scale);
    }
  }
  if (game.view === 'cockpit' && game.screen !== 'title') drawCockpit(ctx, game.plane, W, H);
  else drawAircraft(ctx, game.plane, game.time, W, H);
  if (game.screen === 'title') drawTitle(ctx, game, W, H);
  else if (game.screen === 'flying') { drawGuide(ctx, game, cam, project, W, H); drawHud(ctx, game, W, H); }
  else { drawHud(ctx, game, W, H); drawDebrief(ctx, game, W, H); }
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  handleActions();
  if (!shotName) update(dt); else game.time += dt; // staged stills hold their moment
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
