// Musique et petits sons. Un téléphone n'autorise le son qu'après un premier appui.
const KEY = 'midwife-son';
let muted = false;
try { muted = localStorage.getItem(KEY) === 'non'; } catch { /* stockage bloqué */ }
let music, chime, context, started = false;

export const isMuted = () => muted;

export function startAudio(track) {
  if (started) return;
  started = true;
  music = new Audio(new URL(`audio/${track}.mp3`, import.meta.url));
  music.loop = true;
  music.volume = 0.25;
  chime = new Audio(new URL('audio/carillon.mp3', import.meta.url));
  try { context = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* pas de sons courts */ }
  if (!muted) music.play().catch(() => {});
}

export function toggleSound() {
  muted = !muted;
  try { localStorage.setItem(KEY, muted ? 'non' : 'oui'); } catch { /* rien */ }
  if (music) muted ? music.pause() : music.play().catch(() => {});
  return muted;
}

document.addEventListener('visibilitychange', () => {
  if (!music || muted) return;
  document.hidden ? music.pause() : music.play().catch(() => {});
});

function note(freq, at, length, volume = 0.08, type = 'sine') {
  const o = context.createOscillator(), g = context.createGain(), t = context.currentTime + at;
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(context.destination);
  o.start(t);
  o.stop(t + length + 0.05);
}

const TUNES = {
  tap: [[620, 0, 0.09, 0.04]],
  good: [[523, 0, 0.16], [659, 0.09, 0.16], [784, 0.18, 0.3]],
  soft: [[392, 0, 0.2, 0.06], [349, 0.13, 0.3, 0.06]],
  star: [[784, 0, 0.18, 0.06], [1047, 0.08, 0.35, 0.06]],
  travel: [[262, 0, 0.4, 0.05], [330, 0.15, 0.4, 0.05], [392, 0.3, 0.4, 0.05], [523, 0.45, 0.5, 0.05], [659, 0.6, 0.6, 0.05], [784, 0.75, 0.9, 0.05]],
};

export function sound(name) {
  if (muted || !started) return;
  if (name === 'chime') { chime.currentTime = 0; chime.play().catch(() => {}); return; }
  if (!context) return;
  if (context.state === 'suspended') context.resume();
  TUNES[name].forEach(n => note(...n));
}
