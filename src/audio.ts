// Small synthesised sound set on WebAudio; no audio files.

const PENTA = [0, 2, 4, 7, 9];
let ac: AudioContext | null = null, master: GainNode, engOsc: OscillatorNode, engGain: GainNode;

/** Must be called from a user gesture: browsers keep audio suspended until then. */
export function unlock(soundOn: boolean) {
  if (ac) { if (!document.hidden) void ac.resume(); return; }
  ac = new AudioContext();
  master = ac.createGain(); master.gain.value = soundOn ? 1 : 0; master.connect(ac.destination);
  engOsc = ac.createOscillator(); engOsc.type = 'sawtooth';
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 280;
  engGain = ac.createGain(); engGain.gain.value = 0;
  engOsc.connect(f); f.connect(engGain); engGain.connect(master);
  engOsc.start();
}
export function setSound(on: boolean) { if (ac) master.gain.value = on ? 1 : 0; }
export function setSuspended(hidden: boolean) { if (ac) void (hidden ? ac.suspend() : ac.resume()); }
export function engine(running: boolean, speed: number) {
  if (!ac) return;
  engGain.gain.setTargetAtTime(running ? 0.05 : 0, ac.currentTime, 0.05);
  engOsc.frequency.setTargetAtTime(45 + speed * 0.09, ac.currentTime, 0.05);
}

function beep(from: number, to: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, delay = 0) {
  if (!ac) return;
  const o = ac.createOscillator(), gn = ac.createGain(), t = ac.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(gn); gn.connect(master);
  o.start(t); o.stop(t + dur);
}
function noise(dur: number, vol: number) {
  if (!ac) return;
  const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource(), gn = ac.createGain();
  src.buffer = buf; gn.gain.value = vol;
  src.connect(gn); gn.connect(master); src.start();
}

export const sfx = {
  click: () => beep(500, 700, 0.06, 'triangle', 0.08),
  switch: () => beep(260, 180, 0.06, 'triangle', 0.06),
  /** Each orange in a streak climbs a pentatonic scale. */
  orange(streak: number) {
    const n = Math.min(streak - 1, 14), f = 523.25 * 2 ** ((PENTA[n % 5] + 12 * Math.floor(n / 5)) / 12);
    beep(f, f * 1.01, 0.16, 'triangle', 0.16);
  },
  streakLost: () => beep(300, 150, 0.2, 'sine', 0.1),
  near() { noise(0.15, 0.12); beep(900, 300, 0.15, 'sine', 0.08); },
  save() { noise(0.2, 0.3); beep(500, 900, 0.25, 'triangle', 0.2); },
  crash() { noise(0.5, 0.5); beep(220, 40, 0.5, 'sawtooth', 0.25); },
  fanfare: () => [0, 4, 7, 12].forEach((n, i) => beep(523 * 2 ** (n / 12), 523 * 2 ** (n / 12), 0.25, 'triangle', 0.18, i * 0.11)),
};
