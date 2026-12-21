// RPG-style dialogue box for easter eggs, plus a tiny chiptune. Text passed to say() is trusted HTML
// written in this codebase (never user data).

let timer;

export function say(html, who = '') {
  const el = document.getElementById('dialogue');
  if (!el) return;
  el.innerHTML = `${who ? `<span class="dialogue__who">${who}</span>` : ''}<span class="dialogue__text">${html}</span><span class="dialogue__next" aria-hidden="true">▼</span>`;
  el.hidden = false;
  el.classList.remove('is-in');
  void el.offsetWidth;
  el.classList.add('is-in');
  clearTimeout(timer);
  timer = setTimeout(() => { el.hidden = true; }, 3600);
}

export function hideDialogue() {
  const el = document.getElementById('dialogue');
  if (el) el.hidden = true;
}

// ---- 8-bit sounds (one shared audio context, created on first use after a user gesture) ----
let ac = null;
function audio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ac) ac = new AC();
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function play(notes, { step = 0.11, len = 0.1, vol = 0.05, type = 'square' } = {}) {
  const a = audio();
  if (!a) return;
  notes.forEach((hz, i) => {
    if (!hz) return;
    const t = a.currentTime + i * step;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + len + 0.02);
  });
}

export const chiptune = () => play([523, 659, 784, 1047, 880, 784, 659, 784, 1047]);
/** Reel tick for the picker. */
export const blip = () => play([1320], { len: 0.025, vol: 0.025 });
/** The picker landed. */
export const ding = () => play([988, 1319], { step: 0.08, len: 0.18, vol: 0.05 });
/** Achievement unlocked. */
export const jingle = () => play([784, 988, 1175, 1568], { step: 0.08, len: 0.12, vol: 0.045 });
/** Level up! */
export const fanfare = () => { play([392, 523, 659, 784, 0, 659, 784], { step: 0.09, len: 0.1, vol: 0.05 }); setTimeout(() => play([1047], { len: 0.45, vol: 0.05 }), 650); };
