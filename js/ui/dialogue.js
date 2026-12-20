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

export function chiptune() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ac = new AC();
  const notes = [523, 659, 784, 1047, 880, 784, 659, 784, 1047];
  notes.forEach((hz, i) => {
    const t = ac.currentTime + i * 0.11;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'square';
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + 0.11);
  });
  setTimeout(() => ac.close(), 1600);
}
