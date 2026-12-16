// Tiny WebAudio synth: soft piano-ish plucks, no audio files.
// Everything is created lazily on the first user gesture.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.12) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime + at;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export const sound = {
  get muted() { return muted; },
  toggleMute() { muted = !muted; return muted; },
  found(streak) {
    const base = 523.25 * Math.pow(2, Math.min(streak, 8) / 12);
    tone(base, 0, 0.34, 'triangle', 0.14);
    tone(base * 1.5, 0.07, 0.3, 'sine', 0.1);
  },
  miss() { tone(146.8, 0, 0.22, 'sine', 0.1); tone(138.6, 0.09, 0.26, 'sine', 0.09); },
  hint() { tone(880, 0, 0.3, 'sine', 0.08); tone(1174.7, 0.12, 0.34, 'sine', 0.07); },
  click() { tone(659.3, 0, 0.1, 'triangle', 0.06); },
  win() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.13, 0.5, 'triangle', 0.13)); },
  lose() { [392, 329.6, 261.6].forEach((f, i) => tone(f, i * 0.16, 0.44, 'sine', 0.11)); },
};
