// The aeroplane itself: a built-looking little patrol plane drawn from
// polygons in chase view, and a lit instrument panel in cockpit view.

import { clamp } from './config.js';

export function drawAircraft(ctx, plane, time, W, H) {
  const cx = W / 2, cy = H * 0.62 + Math.sin(time * 2.1) * 3;
  const s = Math.min(W, H) / 620;                     // overall size unit
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(plane.roll * 0.82);
  ctx.scale(s, s);
  const body = '#e8e2d4', shade = '#b9b0a0', trim = '#c33f2e', dark = '#2c3540';

  // Tailplane and fin, behind the fuselage.
  ctx.fillStyle = trim;
  ctx.beginPath(); ctx.moveTo(-58, 26); ctx.lineTo(58, 26); ctx.lineTo(44, 40); ctx.lineTo(-44, 40); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-6, 30); ctx.lineTo(0, -34); ctx.lineTo(10, 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3c4'; ctx.font = '700 17px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('EC', 1, 8);

  // Main wing with ailerons, dihedral tips and navigation lights.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-215, -6); ctx.lineTo(-52, 14); ctx.lineTo(52, 14); ctx.lineTo(215, -6);
  ctx.lineTo(208, 12); ctx.lineTo(46, 30); ctx.lineTo(-46, 30); ctx.lineTo(-208, 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(-215, -6, 34, 15); ctx.fillRect(181, -6, 34, 15);
  ctx.fillStyle = shade; ctx.fillRect(-150, 8, 62, 5); ctx.fillRect(88, 8, 62, 5);
  const blink = (time % 1.2) < 0.12;
  ctx.fillStyle = '#ff4444'; ctx.beginPath(); ctx.arc(-214, 2, 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#33dd77'; ctx.beginPath(); ctx.arc(214, 2, 5, 0, 7); ctx.fill();
  if (blink) { ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(0, -30, 6, 0, 7); ctx.fill(); }

  // Fuselage tapering to the tail, canopy glass, exhaust stacks.
  const grad = ctx.createLinearGradient(0, -40, 0, 46);
  grad.addColorStop(0, '#f7f2e4'); grad.addColorStop(0.55, body); grad.addColorStop(1, shade);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 52); ctx.bezierCurveTo(-30, 44, -34, 6, -26, -22);
  ctx.bezierCurveTo(-20, -44, -8, -54, 0, -54);
  ctx.bezierCurveTo(8, -54, 20, -44, 26, -22);
  ctx.bezierCurveTo(34, 6, 30, 44, 0, 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = trim; ctx.fillRect(-27, 20, 54, 7);
  const glass = ctx.createLinearGradient(0, -46, 0, -6);
  glass.addColorStop(0, '#bfe6f2'); glass.addColorStop(1, '#3d6a86');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -26, 17, 24, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-6, -36, 6, 11, -0.4, 0, 7); ctx.fill();
  ctx.fillStyle = dark; ctx.fillRect(-30, -14, 7, 16); ctx.fillRect(23, -14, 7, 16);

  // Propeller tips just peek past the cowling from behind.
  ctx.strokeStyle = 'rgba(40,44,52,0.5)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-58, -50); ctx.lineTo(-30, -54); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, -54); ctx.lineTo(58, -50); ctx.stroke();

  if (plane.gear) { // legs and wheels, only when the gear is down
    ctx.strokeStyle = dark; ctx.lineWidth = 6;
    for (const sx of [-52, 52]) {
      ctx.beginPath(); ctx.moveTo(sx * 0.6, 30); ctx.lineTo(sx, 62); ctx.stroke();
      ctx.fillStyle = '#1c1f24'; ctx.beginPath(); ctx.ellipse(sx, 70, 11, 15, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#9aa4ac'; ctx.beginPath(); ctx.arc(sx, 70, 5, 0, 7); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(0, 66); ctx.stroke();
    ctx.fillStyle = '#1c1f24'; ctx.beginPath(); ctx.ellipse(0, 73, 8, 11, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// Cockpit: glareshield, six lit gauges, stick, and the nose over the panel.
export function drawCockpit(ctx, plane, W, H) {
  const base = H * 0.72;
  ctx.save();
  // Nose and cowling ahead.
  ctx.fillStyle = '#c33f2e';
  ctx.beginPath();
  ctx.moveTo(W * 0.4, base); ctx.lineTo(W * 0.465, H * 0.645); ctx.lineTo(W * 0.535, H * 0.645);
  ctx.lineTo(W * 0.6, base); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(40,44,52,0.18)';
  ctx.beginPath(); ctx.ellipse(W / 2, H * 0.645, W * 0.07, 8, 0, 0, 7); ctx.fill();
  // Panel
  const panel = ctx.createLinearGradient(0, base, 0, H);
  panel.addColorStop(0, '#39424e'); panel.addColorStop(1, '#161c24');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, base + 30);
  ctx.quadraticCurveTo(W / 2, base - 46, W, base + 30);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0c0f14'; ctx.lineWidth = 3; ctx.stroke();

  const gauge = (x, y, r, label, frac, colour = '#ffd24d') => {
    ctx.fillStyle = '#10151c'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6b7684'; ctx.lineWidth = 2.5; ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
      ctx.strokeStyle = '#c8d2dc'; ctx.lineWidth = i % 5 ? 1.4 : 2.6;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
      ctx.lineTo(x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94);
      ctx.stroke();
    }
    const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
    ctx.strokeStyle = colour; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); ctx.stroke();
    ctx.fillStyle = '#e8eef4'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
    ctx.font = `600 ${Math.max(10, r * 0.3)}px system-ui`; ctx.textAlign = 'center';
    ctx.fillStyle = '#aeb9c6'; ctx.fillText(label, x, y + r * 0.62);
  };
  const gy = base + (H - base) * 0.52, r = Math.min(W, H) * 0.062;
  gauge(W * 0.3, gy, r, 'KNOTS', plane.speed * 1.94 / 240);
  gauge(W * 0.415, gy - r * 0.25, r * 1.12, 'ALT', (plane.y * 3.28 % 1000) / 1000);
  // Artificial horizon
  const hx = W * 0.53, hy = gy - r * 0.25;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, r * 1.12, 0, 7); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(plane.roll);
  ctx.fillStyle = '#4a90c4'; ctx.fillRect(-r * 1.4, -r * 1.4 + plane.pitch * r * 1.6, r * 2.8, r * 1.4);
  ctx.fillStyle = '#8a6a48'; ctx.fillRect(-r * 1.4, plane.pitch * r * 1.6, r * 2.8, r * 1.4);
  ctx.restore();
  ctx.strokeStyle = '#6b7684'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(hx, hy, r * 1.12, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(hx - r * 0.62, hy); ctx.lineTo(hx - r * 0.16, hy);
  ctx.lineTo(hx, hy + r * 0.14); ctx.lineTo(hx + r * 0.16, hy); ctx.lineTo(hx + r * 0.62, hy); ctx.stroke();
  gauge(W * 0.645, gy - r * 0.25, r * 1.12, 'RPM', plane.throttle);
  gauge(W * 0.76, gy, r, 'FUEL', plane.fuel / 100, plane.fuel < 20 ? '#ff5544' : '#7dd87d');
  // Warning lamps
  const lamp = (x, label, on, colour) => {
    ctx.fillStyle = on ? colour : '#2a323c';
    ctx.beginPath(); ctx.roundRect(x - 34, base + 14, 68, 22, 5); ctx.fill();
    ctx.fillStyle = on ? '#14181e' : '#5c6774';
    ctx.font = '700 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(label, x, base + 29);
  };
  lamp(W * 0.36, 'STALL', plane.stall, '#ff5544');
  lamp(W * 0.44, 'GEAR', plane.gear, '#7dd87d');
  lamp(W * 0.52, 'FLAPS', plane.flaps, '#ffd24d');
  lamp(W * 0.6, 'FUEL LOW', plane.fuel < 20, '#ffb454');
  // Stick, leaning with the roll input.
  ctx.strokeStyle = '#0c0f14'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(W / 2, H + 6);
  ctx.lineTo(W / 2 + plane.roll * 46, H * 0.9 - plane.pitch * 40); ctx.stroke();
  ctx.fillStyle = '#232a34';
  ctx.beginPath(); ctx.arc(W / 2 + plane.roll * 46, H * 0.9 - plane.pitch * 40, 17, 0, 7); ctx.fill();
  ctx.restore();
}
