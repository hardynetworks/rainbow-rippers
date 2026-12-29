// Every sound is made on the fly with Web Audio, so there are no audio files.
let ctx = null,
  out = null;
export const sound = { on: true, vol: 0.7 };
const boot = e => {
  if (!ctx) {
    if (!e) return false;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createGain();
      out.connect(ctx.destination);
    } catch {
      return false;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  out.gain.value = sound.on ? sound.vol : 0;
  return ctx.state !== 'closed';
};
addEventListener('pointerup', boot, { passive: true });
export const setVol = () => {
  if (out) out.gain.value = sound.on ? sound.vol : 0;
};
const noiseBuf = () => {
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};
function tone(f, t, len, g = 0.2, type = 'sine', to = f) {
  const o = ctx.createOscillator(),
    a = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(g, t + 0.012);
  a.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(a).connect(out);
  o.start(t);
  o.stop(t + len + 0.02);
}
function hiss(t, len, f, g = 0.15, q = 1, to = f) {
  const n = ctx.createBufferSource(),
    b = ctx.createBiquadFilter(),
    a = ctx.createGain();
  n.buffer = noiseBuf();
  b.type = 'bandpass';
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  b.frequency.exponentialRampToValueAtTime(to, t + len);
  a.gain.setValueAtTime(g, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + len);
  n.connect(b).connect(a).connect(out);
  n.start(t);
  n.stop(t + len);
}
/** A toot: a buzzing saw wave whose flutter slows down. Bigger n means longer and lower. */
function toot(n) {
  const t = ctx.currentTime,
    len = 0.28 + n * 0.2 + Math.random() * 0.15,
    o = ctx.createOscillator(),
    f = ctx.createBiquadFilter(),
    a = ctx.createGain(),
    l = ctx.createOscillator(),
    lg = ctx.createGain(),
    base = 150 - n * 17 + Math.random() * 30;
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(base * 1.25, t);
  for (let i = 1; i <= 8; i++) o.frequency.linearRampToValueAtTime(base * (1.1 - i * 0.05 + (Math.random() - 0.5) * 0.28), t + (len * i) / 8);
  l.type = 'square';
  l.frequency.setValueAtTime(34, t);
  l.frequency.linearRampToValueAtTime(13 + Math.random() * 6, t + len);
  lg.gain.value = 0.32;
  f.type = 'lowpass';
  f.frequency.value = 760;
  f.Q.value = 5;
  a.gain.setValueAtTime(0.0001, t);
  a.gain.linearRampToValueAtTime(0.42, t + 0.02);
  a.gain.setValueAtTime(0.42, t + len * 0.7);
  a.gain.linearRampToValueAtTime(0.0001, t + len);
  const m = ctx.createGain();
  m.gain.value = 0.62;
  l.connect(lg).connect(m.gain);
  o.connect(f).connect(m).connect(a).connect(out);
  o.start(t);
  l.start(t);
  o.stop(t + len);
  l.stop(t + len);
  hiss(t, len, 420, 0.09, 0.8, 180);
}
export function play(k, n = 1) {
  if (!sound.on || !boot() || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  if (k === 'toot') toot(Math.min(5, n));
  else if (k === 'squeak') tone(520, t, 0.16, 0.12, 'sawtooth', 840);
  else if (k === 'deal') hiss(t, 0.07, 2600, 0.1, 0.7, 1400);
  else if (k === 'land') {
    hiss(t, 0.09, 900, 0.16, 0.8, 300);
    tone(150, t, 0.09, 0.14, 'sine', 80);
  } else if (k === 'splash') {
    hiss(t, 0.5, 1800, 0.28, 0.6, 500);
    tone(300, t + 0.05, 0.18, 0.12, 'sine', 900);
  } else if (k === 'lucky') [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.07, 0.25, 0.13, 'triangle'));
  else if (k === 'set') [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.08, 0.4, 0.13, 'triangle'));
  else if (k === 'turn') [660, 880].forEach((f, i) => tone(f, t + i * 0.11, 0.3, 0.15, 'sine'));
  else if (k === 'win')
    [523, 523, 523, 698, 880, 784, 880, 1047].forEach((f, i) => tone(f, t + [0, 0.12, 0.24, 0.36, 0.5, 0.64, 0.76, 0.9][i], 0.34, 0.15, 'triangle'));
  else if (k === 'tap') tone(620, t, 0.06, 0.08, 'sine', 760);
}
