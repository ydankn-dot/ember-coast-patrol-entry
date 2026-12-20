// Arcade flight model with discipline: throttle, pitch and roll answer at
// every speed, but stall, overspeed, fuel and hard arrivals all bite.

import { PLANE, RUNWAY, clamp, lerp, wrapAngle } from './config.js';
import { groundAt, onRunway } from './terrain.js';

export function freshPlane(startFuel = 100) {
  return {
    x: 0, y: RUNWAY.elevation + 3, z: -160,      // lined up on runway 36
    yaw: 0, pitch: 0, roll: 0, speed: 0, throttle: 0,
    fuel: startFuel, damage: 0, gear: true, flaps: false,
    airborne: false, landed: true, crashed: false, stall: false,
    vy: 0, windPhase: 0,
  };
}

export function stepFlight(p, input, dt, wind) {
  if (p.crashed) return [];
  const events = [];
  p.windPhase += dt;
  const gust = Math.sin(p.windPhase * 0.7) * wind + Math.sin(p.windPhase * 2.3) * wind * 0.35;

  // Throttle and speed: thrust chases a target, gravity trades height for speed.
  p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0, 1);
  if (p.fuel <= 0) p.throttle = 0;
  const thrustTarget = p.throttle * PLANE.maxSpeed * (p.flaps ? 0.82 : 1);
  p.speed += (thrustTarget - p.speed) * dt * 0.35;
  p.speed -= Math.sin(p.pitch) * 26 * dt;                       // climb bleeds speed
  if (input.brake && p.landed) p.speed = Math.max(0, p.speed - 30 * dt);
  p.speed = clamp(p.speed, 0, PLANE.maxSpeed + 25);
  p.fuel = Math.max(0, p.fuel - PLANE.fuelBurn * p.throttle * dt);

  // Controls bite harder with airflow; on the ground only the rudder works.
  const authority = clamp(p.speed / 55, 0, 1);
  if (!p.landed) {
    p.pitch = clamp(p.pitch + input.pitch * dt * 0.85 * authority, -PLANE.maxPitch, PLANE.maxPitch);
    p.pitch = lerp(p.pitch, 0, dt * 0.25);                      // gentle stability
    p.roll = clamp(p.roll + input.roll * dt * 2.4 * authority, -PLANE.maxRoll, PLANE.maxRoll);
    if (!input.roll) p.roll = lerp(p.roll, 0, dt * 1.6);        // wings level themselves
    p.yaw = wrapAngle(p.yaw - Math.sin(p.roll) * PLANE.turnRate * dt * clamp(p.speed / 60, 0.4, 1.3));
  } else {
    p.roll = lerp(p.roll, 0, dt * 4);
    p.pitch = lerp(p.pitch, p.speed > PLANE.rotateSpeed ? clamp(input.pitch, 0, 1) * 0.3 : 0, dt * 3);
    if (p.speed > 4) p.yaw = wrapAngle(p.yaw + input.rudder * dt * 0.35);
  }
  p.yaw = wrapAngle(p.yaw + input.rudder * dt * 0.22 * authority);

  // Vertical: pitch climbs, a stall drops the nose and the aeroplane.
  const stallAt = PLANE.stallSpeed - (p.flaps ? 7 : 0);
  p.stall = !p.landed && p.speed < stallAt;
  let climb = Math.sin(p.pitch) * p.speed * PLANE.climbRate * 1.7;
  if (p.stall) { climb -= (stallAt - p.speed) * 0.55; p.pitch = lerp(p.pitch, -0.3, dt * 1.4); }
  p.vy = lerp(p.vy, climb, dt * 2.2);

  const vx = Math.sin(p.yaw) * Math.cos(p.pitch) * p.speed + gust * 0.55;
  const vz = Math.cos(p.yaw) * Math.cos(p.pitch) * p.speed;
  p.x += vx * dt; p.z += vz * dt; p.y += p.vy * dt;

  // Ground contact decides landing, bounce, damage or crash.
  const ground = groundAt(p.x, p.z) + 3;
  if (p.y <= ground) {
    const sink = -p.vy, bank = Math.abs(p.roll);
    const strip = onRunway(p.x, p.z);
    if (!p.gear && p.speed > 18) { p.crashed = true; events.push('belly'); }
    else if (sink > 13 || bank > 0.75 || (!strip && p.speed > 46)) { p.crashed = true; events.push('crash'); }
    else {
      if (!p.landed) {
        events.push(strip ? 'touchdown' : 'field-landing');
        if (sink > 6.5) { p.damage = clamp(p.damage + (sink - 6.5) * 7, 0, 100); events.push('hard'); }
        if (!strip) p.damage = clamp(p.damage + 12, 0, 100);
      }
      p.y = ground; p.vy = 0; p.landed = true; p.airborne = false;
    }
  } else if (p.y > ground + 6 && p.speed > PLANE.rotateSpeed * 0.8) {
    if (p.landed) events.push('takeoff');
    p.landed = false; p.airborne = true;
  }
  if (p.speed > PLANE.maxSpeed + 12) p.damage = clamp(p.damage + dt * 4, 0, 100);
  if (p.damage >= 100 && !p.crashed) { p.crashed = true; events.push('broke-up'); }
  p.x = clamp(p.x, -5200, 5200); p.z = clamp(p.z, -3200, 7600); p.y = Math.min(p.y, 1600);
  return events;
}

// Landing back at Ember Field with the job done ends the sortie; stopping
// there any time refuels and repairs, at a small score cost handled by main.
export function atAirfield(p) {
  return p.landed && onRunway(p.x, p.z) && p.speed < 3;
}
