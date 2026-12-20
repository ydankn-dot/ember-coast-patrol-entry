// Heads-up display: speed and altitude tapes, heading ribbon, mission card,
// guidance arrow, minimap, and the title / debrief screens.

import { clamp, headingDeg } from './config.js';
import { terrainHeight } from './terrain.js';
import { objectiveText } from './missions.js';

const FONT = 'system-ui, sans-serif';
function card(ctx, x, y, w, h, alpha = 0.55) {
  ctx.fillStyle = `rgba(10,18,28,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,77,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
}
function text(ctx, s, x, y, size, colour = '#f2f6fa', weight = 600, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align;
  ctx.fillStyle = colour; ctx.fillText(s, x, y);
}

export function drawHud(ctx, game, W, H) {
  const p = game.plane;
  // Heading ribbon across the top.
  card(ctx, W / 2 - 190, 14, 380, 44);
  const hdg = headingDeg(p.yaw);
  for (let mark = Math.floor((hdg - 60) / 10) * 10; mark <= hdg + 60; mark += 10) {
    const d = mark - hdg;
    const val = ((mark % 360) + 360) % 360, x = W / 2 + d * 2.9;
    const label = val === 0 ? 'N' : val === 90 ? 'E' : val === 180 ? 'S' : val === 270 ? 'W' : val % 30 === 0 ? String(val / 10).padStart(2, '0') : '·';
    text(ctx, label, x, 42, val % 90 === 0 ? 17 : 12, val % 90 === 0 ? '#ffd24d' : '#c8d2dc', 700, 'center');
  }
  ctx.fillStyle = '#ffd24d';
  ctx.beginPath(); ctx.moveTo(W / 2 - 7, 58); ctx.lineTo(W / 2 + 7, 58); ctx.lineTo(W / 2, 68); ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${String(hdg).padStart(3, '0')}°`, W / 2, 84, 13, '#e8eef4', 700, 'center');

  // Speed tape (left) and altitude tape (right): the instruments that matter.
  tape(ctx, 26, H * 0.3, 'KNOTS', Math.round(p.speed * 1.94), 12, p.stall ? '#ff5544' : '#7dd87d');
  tape(ctx, W - 116, H * 0.3, 'ALT FT', Math.round(p.y * 3.28), 200, '#ffd24d');
  const vs = Math.round(p.vy * 197);
  text(ctx, `${vs >= 0 ? '▲' : '▼'} ${Math.abs(vs)} fpm`, W - 71, H * 0.3 + 196, 13, vs < -900 ? '#ff5544' : '#c8d2dc', 700, 'center');

  // Mission card, top left.
  card(ctx, 22, 18, 348, 118);
  text(ctx, game.state.mission.name.toUpperCase(), 40, 48, 16, '#ffd24d', 800);
  wrap(ctx, objectiveText(game.state), 40, 74, 316, 15, '#f2f6fa');
  const t = game.state.elapsed;
  text(ctx, `⏱ ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}   ★ ${game.score}`, 40, 122, 15, '#aeb9c6', 700);

  // Fuel and hull bars, bottom left; throttle beside them.
  card(ctx, 22, H - 118, 250, 96);
  bar(ctx, 40, H - 92, 214, 'FUEL', p.fuel / 100, p.fuel < 20 ? '#ff5544' : '#7dd87d');
  bar(ctx, 40, H - 62, 214, 'HULL', 1 - p.damage / 100, p.damage > 55 ? '#ff5544' : '#ffd24d');
  bar(ctx, 40, H - 32, 214, 'THR', p.throttle, '#7fc4e8');

  drawMinimap(ctx, game, W - 176, H - 196, 154);
  if (p.stall) banner(ctx, W, H, 'STALL — nose down, add power', '#ff5544');
  else if (game.screen === 'flying' && game.message && game.messageT > 0) banner(ctx, W, H, game.message, '#ffd24d');
  text(ctx, 'W/S throttle · ←→↑↓ fly · G gear · F flaps · C camera · SPACE drop', W / 2, H - 16, 13, 'rgba(242,246,250,0.85)', 600, 'center');
}

function tape(ctx, x, y, label, value, step, colour) {
  card(ctx, x, y, 90, 168);
  text(ctx, label, x + 45, y + 20, 12, '#aeb9c6', 800, 'center');
  for (let i = -2; i <= 2; i++) {
    const v = value + i * step;
    text(ctx, String(Math.max(0, v)), x + 45, y + 96 - i * 28, i ? 13 : 21, i ? '#8b98a8' : colour, 800, 'center');
  }
  ctx.strokeStyle = colour; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x + 8, y + 68, 74, 34, 6); ctx.stroke();
}

function bar(ctx, x, y, w, label, frac, colour) {
  text(ctx, label, x, y + 4, 11, '#aeb9c6', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x + 44, y - 7, w - 44, 13, 6); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.roundRect(x + 44, y - 7, Math.max(6, (w - 44) * clamp(frac, 0, 1)), 13, 6); ctx.fill();
}

function banner(ctx, W, H, s, colour) {
  ctx.font = `800 26px ${FONT}`;
  const w = ctx.measureText(s).width + 56;
  card(ctx, W / 2 - w / 2, H * 0.16, w, 52, 0.68);
  text(ctx, s, W / 2, H * 0.16 + 36, 26, colour, 800, 'center');
}

function wrap(ctx, s, x, y, maxW, size, colour) {
  ctx.font = `600 ${size}px ${FONT}`;
  const words = s.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      text(ctx, line, x, yy, size, colour); line = ''; yy += size + 5;
    }
    line += word + ' ';
  }
  text(ctx, line.trim(), x, yy, size, colour);
}

// Guidance arrow + distance to the objective, clamped to the screen edge.
export function drawGuide(ctx, game, cam, project, W, H) {
  const target = game.guide;
  if (!target) return;
  const p = project(cam, target.x, target.y, target.z);
  const dist = Math.hypot(target.x - game.plane.x, target.z - game.plane.z);
  let x, y;
  if (p && p.x > 60 && p.x < W - 60 && p.y > 90 && p.y < H - 90) { x = p.x; y = p.y - 96; }
  else {
    const bearing = Math.atan2(target.x - game.plane.x, target.z - game.plane.z);
    let rel = bearing - game.plane.yaw;
    rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    x = clamp(W / 2 + Math.sin(rel) * W * 0.38, 70, W - 70);
    y = Math.abs(rel) > 2.4 ? H - 150 : 130;
  }
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#ffd24d'; ctx.strokeStyle = 'rgba(20,16,4,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(-13, -8); ctx.lineTo(0, -2); ctx.lineTo(13, -8); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
  text(ctx, `${target.label} ${(dist / 1000).toFixed(1)} km`, x, y + 36, 14, '#ffd24d', 800, 'center');
}

function drawMinimap(ctx, game, x, y, size) {
  card(ctx, x, y, size, size, 0.62);
  const cell = 7, span = 6400;
  for (let i = 0; i < size / cell; i++) for (let j = 0; j < size / cell; j++) {
    const wx = (i * cell / size - 0.5) * span, wz = (0.62 - j * cell / size) * span;
    const h = terrainHeight(wx, wz);
    ctx.fillStyle = h < 2 ? '#1f5a78' : h < 90 ? '#5d8a4c' : h < 240 ? '#7a7a58' : '#cbbfa8';
    ctx.fillRect(x + i * cell, y + j * cell, cell, cell);
  }
  const px = x + (game.plane.x / span + 0.5) * size;
  const py = y + (0.62 - game.plane.z / span) * size;
  ctx.save(); ctx.translate(px, py); ctx.rotate(game.plane.yaw);
  ctx.fillStyle = '#ffd24d';
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-5, 6); ctx.lineTo(5, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (game.guide) {
    const gx = x + (game.guide.x / span + 0.5) * size;
    const gy = y + (0.62 - game.guide.z / span) * size;
    ctx.strokeStyle = '#ffdf6b'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(clamp(gx, x + 6, x + size - 6), clamp(gy, y + 6, y + size - 6), 6, 0, 7); ctx.stroke();
  }
  text(ctx, 'EMBER COAST', x + size / 2, y + 16, 10, 'rgba(242,246,250,0.9)', 800, 'center');
}

export function drawTitle(ctx, game, W, H) {
  ctx.fillStyle = 'rgba(8,14,24,0.34)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'EMBER COAST', W / 2, H * 0.24, 84, '#fff6e0', 900, 'center');
  text(ctx, 'P A T R O L', W / 2, H * 0.24 + 58, 40, '#ffd24d', 900, 'center');
  text(ctx, 'Three sorties over one island — rings, cargo, and last light.', W / 2, H * 0.24 + 104, 20, '#e8eef4', 600, 'center');
  card(ctx, W / 2 - 330, H * 0.52, 660, 196, 0.72);
  const lines = [
    ['W / S', 'throttle'], ['← → ↑ ↓ or drag mouse', 'bank and pitch'],
    ['A / D', 'rudder'], ['G gear · F flaps · B brake', 'landing kit'],
    ['SPACE', 'drop cargo'], ['C', 'cockpit / chase camera'],
  ];
  lines.forEach(([k, v], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    text(ctx, k, W / 2 - 300 + col * 340, H * 0.52 + 48 + row * 52, 17, '#ffd24d', 800);
    text(ctx, v, W / 2 - 300 + col * 340, H * 0.52 + 72 + row * 52, 15, '#c8d2dc', 600);
  });
  const pulse = 0.75 + Math.sin(game.time * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER or click to fly Sortie 1', W / 2, H * 0.88, 26, '#fff6e0', 900, 'center');
  ctx.globalAlpha = 1;
}

export function drawDebrief(ctx, game, W, H) {
  ctx.fillStyle = 'rgba(8,14,24,0.52)'; ctx.fillRect(0, 0, W, H);
  const won = game.screen === 'won';
  text(ctx, won ? 'PATROL COMPLETE' : game.screen === 'crashed' ? 'AIRCRAFT DOWN' : 'SORTIE COMPLETE',
    W / 2, H * 0.3, 58, won ? '#7dd87d' : game.screen === 'crashed' ? '#ff7a5c' : '#ffd24d', 900, 'center');
  text(ctx, game.debriefLine, W / 2, H * 0.3 + 48, 20, '#e8eef4', 600, 'center');
  card(ctx, W / 2 - 230, H * 0.44, 460, 176, 0.78);
  const rows = [
    ['Score', String(game.score)], ['Sorties flown', `${game.sortie + (won ? 1 : 0)} of 3`],
    ['Fuel remaining', `${Math.round(game.plane.fuel)}%`], ['Hull', `${100 - Math.round(game.plane.damage)}%`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, W / 2 - 190, H * 0.44 + 46 + i * 38, 18, '#aeb9c6', 700);
    text(ctx, v, W / 2 + 190, H * 0.44 + 46 + i * 38, 20, '#fff6e0', 900, 'right');
  });
  text(ctx, won || game.screen === 'crashed' ? 'Press ENTER to fly the patrol again' : 'Press ENTER for the next sortie',
    W / 2, H * 0.82, 24, '#ffd24d', 900, 'center');
}
