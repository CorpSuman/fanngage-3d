// Dark (full black, the default) and light themes. The toggle sits top right; the choice is remembered.
// `theme.light` (0..1) is tweened so the WebGL layers can blend their colours with the page.
import { gsap } from 'gsap';

export const theme = { light: 0 };
const KEY = 'fanngage-theme';

export function initTheme({ reduced }) {
  const root = document.documentElement;
  const btn = document.querySelector('.theme-toggle');
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage blocked */ }
  const apply = (name, animate) => {
    root.dataset.theme = name;
    const light = name === 'light';
    btn?.setAttribute('aria-pressed', String(light));
    btn?.setAttribute('aria-label', light ? 'Dark theme' : 'Light theme');
    gsap.to(theme, { light: light ? 1 : 0, duration: animate && !reduced ? 0.6 : 0, ease: 'power2.inOut', overwrite: true });
  };
  apply(saved === 'light' ? 'light' : 'dark', false);
  btn?.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(KEY, next); } catch { /* storage blocked */ }
    apply(next, true);
  });
}
