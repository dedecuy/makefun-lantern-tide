// Synthesised sound: no audio files. A tiny WebAudio kit — cast whoosh,
// splash, nibble ticks, the bite bell, reel clicks, catch chime, coins,
// and a soft water loop under everything. Starts on first input.

let ctx = null;
let master = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startWater();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, filterFreq, delay = 0, sweepTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

function startWater() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  cast: () => noise(0.45, 0.16, 500, 0, 2400),
  splash: (big = false) => { noise(big ? 0.5 : 0.28, big ? 0.3 : 0.18, 900, 0, 300); tone(320, 0.18, 'sine', 0.08, 140); },
  nibble: () => tone(880, 0.07, 'triangle', 0.1),
  bite: () => { tone(1318, 0.35, 'sine', 0.22); tone(1975, 0.3, 'sine', 0.12, null, 0.02); },
  hook: () => { noise(0.2, 0.2, 1600, 0, 500); tone(520, 0.15, 'triangle', 0.14, 780); },
  reelClick: () => tone(1500 + Math.random() * 500, 0.03, 'square', 0.03),
  surge: () => noise(0.4, 0.14, 700, 0, 1800),
  snap: () => { tone(1400, 0.12, 'sawtooth', 0.16, 200); noise(0.15, 0.16, 3000); },
  escape: () => tone(600, 0.4, 'sine', 0.12, 240),
  caught: (rare = 0) => {
    const base = [523, 659, 784, 1046];
    base.forEach((f, i) => tone(f, 0.32, 'triangle', 0.16, null, i * 0.09));
    if (rare >= 2) [1318, 1568, 2093].forEach((f, i) => tone(f, 0.4, 'sine', 0.14, null, 0.38 + i * 0.1));
  },
  coin: () => { tone(1568, 0.1, 'square', 0.07); tone(2093, 0.22, 'square', 0.07, null, 0.07); },
  buy: () => { tone(784, 0.12, 'triangle', 0.14); tone(1175, 0.2, 'triangle', 0.14, null, 0.08); },
  error: () => tone(220, 0.2, 'square', 0.08, 180),
  quest: () => [659, 880, 1318].forEach((f, i) => tone(f, 0.3, 'triangle', 0.15, null, i * 0.1)),
};
