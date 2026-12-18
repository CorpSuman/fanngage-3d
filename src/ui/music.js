// Background theme: public/audio/theme.mp3 ("Where the Shore Ends", the original 192 kbps MP3, not re-encoded: any other
// format would be larger or lose quality) looping at VOLUME (25 %). Browsers only allow sound after a click, tap or key,
// so it starts on the visitor's first one and fades in (FADE s). The header's sound button (.sound-toggle) turns it off and
// on; the choice is remembered (localStorage 'music'). It pauses while the tab is hidden.
const SRC = '/audio/theme.mp3';
const VOLUME = 0.25;
const FADE = 2.5;

export function initMusic() {
  const btn = document.querySelector('.sound-toggle');
  const audio = new Audio();
  audio.src = SRC;
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 0;
  let want = localStorage.getItem('music') !== 'off';
  let raf = 0;

  const show = (on) => {
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Mute music' : 'Play music');
    btn.classList.toggle('is-on', on);
  };
  const fade = (to, done) => {
    cancelAnimationFrame(raf);
    const from = audio.volume, t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / (FADE * 1000));
      audio.volume = from + (to - from) * k * k * (3 - 2 * k);
      if (k < 1) raf = requestAnimationFrame(step); else done?.();
    };
    raf = requestAnimationFrame(step);
  };
  const play = () => {
    audio.play().then(() => { show(true); fade(VOLUME); }).catch(() => show(false));
  };
  const stop = () => { show(false); fade(0, () => audio.pause()); };

  // the first click / tap / key anywhere starts it (not the sound button itself: it decides on its own)
  const first = (e) => {
    if (btn && btn.contains(e.target)) return;
    off();
    if (want) play();
  };
  const evs = ['pointerdown', 'keydown', 'touchend'];
  const off = () => evs.forEach((n) => window.removeEventListener(n, first, true));
  evs.forEach((n) => window.addEventListener(n, first, true));

  btn?.addEventListener('click', () => {
    off();
    want = !btn.classList.contains('is-on');
    localStorage.setItem('music', want ? 'on' : 'off');
    want ? play() : stop();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause();
    else if (want && btn?.classList.contains('is-on')) audio.play().catch(() => {});
  });
  show(false);
}
