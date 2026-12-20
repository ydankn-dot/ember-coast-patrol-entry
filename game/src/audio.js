// Procedural sound, no files: engine note follows throttle, wind follows
// speed, and little chimes mark rings, drops and touchdowns. Starts only
// after a user gesture, as browsers require; M mutes.

export function makeAudio() {
  let ctx = null, engine, engineGain, windGain, muted = false;
  function start() {
    if (ctx) { ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 55;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engine.connect(filter).connect(engineGain).connect(ctx.destination);
      engine.start();
      const noise = ctx.createBufferSource();
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      noise.buffer = buf; noise.loop = true;
      const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 900;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      noise.connect(band).connect(windGain).connect(ctx.destination);
      noise.start();
    } catch { ctx = null; }
  }
  function chime(freq, when = 0, dur = 0.35) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    const t = ctx.currentTime + when;
    g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  return {
    start,
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    update(plane) {
      if (!ctx || muted) return;
      engine.frequency.value = 48 + plane.throttle * 85 + plane.speed * 0.22;
      engineGain.gain.value = plane.crashed ? 0 : 0.028 + plane.throttle * 0.05;
      windGain.gain.value = Math.min(0.07, plane.speed / 1600);
    },
    ring() { chime(880); chime(1318, 0.12); },
    drop() { chime(520, 0, 0.2); chime(392, 0.16, 0.4); },
    thud() { chime(90, 0, 0.5); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => chime(f, i * 0.16, 0.55)); },
  };
}
