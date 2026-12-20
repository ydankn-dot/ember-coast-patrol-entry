// Keyboard and mouse, folded into one small input state the flight model
// reads each frame. One-shot actions queue up for the main loop to drain.

export function makeInput(canvas) {
  const keys = new Set();
  const input = {
    pitch: 0, roll: 0, rudder: 0, throttle: 0, brake: false, actions: [],
  };
  const held = (...codes) => codes.some(c => keys.has(c));

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'KeyG') input.actions.push('gear');
      if (e.code === 'KeyF') input.actions.push('flaps');
      if (e.code === 'KeyC') input.actions.push('camera');
      if (e.code === 'Space') input.actions.push('drop');
      if (e.code === 'Enter') input.actions.push('confirm');
      if (e.code === 'KeyR') input.actions.push('restart');
      if (e.code === 'KeyM') input.actions.push('mute');
      if (e.code === 'KeyP') input.actions.push('pause');
    }
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', () => input.actions.push('confirm'));

  // Dragging the mouse banks and pitches, like holding a stick.
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    input.mouseRoll = Math.max(-1, Math.min(1, (e.clientX - drag.x) / 160));
    input.mousePitch = Math.max(-1, Math.min(1, (drag.y - e.clientY) / 160));
  });
  window.addEventListener('pointerup', () => { drag = null; input.mouseRoll = 0; input.mousePitch = 0; });

  input.poll = () => {
    input.pitch = (held('ArrowUp') ? 1 : 0) - (held('ArrowDown') ? 1 : 0) + (input.mousePitch || 0);
    input.roll = (held('ArrowRight') ? 1 : 0) - (held('ArrowLeft') ? 1 : 0) + (input.mouseRoll || 0);
    input.rudder = (held('KeyD') ? 1 : 0) - (held('KeyA') ? 1 : 0);
    input.throttle = (held('KeyW', 'ShiftLeft', 'ShiftRight') ? 1 : 0) - (held('KeyS', 'ControlLeft') ? 1 : 0);
    input.brake = held('KeyB');
    input.pitch = Math.max(-1, Math.min(1, input.pitch));
    input.roll = Math.max(-1, Math.min(1, input.roll));
    return input;
  };
  return input;
}
