// Sonidos (Web Audio) y voz (speechSynthesis), sin archivos externos.
// iOS exige un gesto del usuario para habilitar el audio: llamar a
// unlockAudio() dentro del handler del botón "Empezar".

let ctx = null;
let voice = null;

export const AUDIO_MODES = ['voz', 'pitidos', 'silencio'];

export function unlockAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC && !ctx) ctx = new AC();
    if (ctx?.state === 'suspended') ctx.resume();
    if (ctx) {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    }
  } catch { /* sin audio */ }
  if ('speechSynthesis' in window) {
    pickVoice();
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
  }
}

function tone(freq, start, dur, gain = 0.22) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

const PATTERNS = {
  tick: [[880, 0, 0.12]],
  go: [[1320, 0, 0.35]],
  half: [[990, 0, 0.1], [990, 0.16, 0.1]],
  done: [[660, 0, 0.18], [880, 0.16, 0.18], [1320, 0.32, 0.4]],
};

export function beep(kind) {
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const t0 = ctx.currentTime + 0.01;
  for (const [f, at, dur] of PATTERNS[kind] || []) tone(f, t0 + at, dur);
  if (kind === 'go' && navigator.vibrate) navigator.vibrate(60);
}

function pickVoice() {
  const voices = speechSynthesis.getVoices();
  const es = voices.filter(v => v.lang?.toLowerCase().startsWith('es'));
  const pref = ['es-ar', 'es-419', 'es-mx', 'es-us', 'es-es'];
  voice = pref.map(p => es.find(v => v.lang.toLowerCase() === p)).find(Boolean) || es[0] || null;
}
if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', pickVoice);

export function say(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice?.lang || 'es-AR';
  if (voice) u.voice = voice;
  u.rate = 1.05;
  speechSynthesis.speak(u);
}

export function stopVoice() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
