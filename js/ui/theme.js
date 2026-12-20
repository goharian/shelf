// Visual theme preference ('modern' is the default; 'classic' is the original look).
// index.html applies the saved theme before first paint; this module only reads and changes it.

const KEY = 'shelf.theme';
const LABELS = { modern: 'מודרני', classic: 'קלאסי' };

export function getTheme() {
  return document.documentElement.dataset.theme === 'classic' ? 'classic' : 'modern';
}

export function themeLabel(theme = getTheme()) {
  return LABELS[theme];
}

export function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(KEY, theme); } catch { /* preference just won't persist */ }
}

export function toggleTheme() {
  setTheme(getTheme() === 'modern' ? 'classic' : 'modern');
}
