/* =========================================================
   Light / dark switch
   The <head> script has already chosen the theme before first paint. This file keeps the button in
   sync, fetches css/dark.css only when dark is wanted, and cross-fades between the two looks.
   ========================================================= */
(() => {
  const root = document.documentElement;
  const btn = document.getElementById('themeToggle');
  if (!btn) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDark = () => root.dataset.theme === 'dark';

  // Identity colours as seen in dark mode: the same hues, lighter so they read on a dark page
  // (main.js asks for them through window.__tone)
  const TONE = {
    '#2563eb': '#60a5fa',
    '#7c3aed': '#a78bfa',
    '#ea580c': '#fb923c',
    '#059669': '#34d399',
    '#e11d48': '#fb7185',
    '#18181b': '#f4f4f5',
  };
  window.__tone = (c) => (isDark() ? TONE[String(c).toLowerCase()] || c : c);

  /* ---------- Loading the dark stylesheet on demand ---------- */
  let cssReady = null;
  const loadCss = () =>
    (cssReady ||= new Promise((resolve) => {
      let link = document.getElementById('darkCss');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'css/dark.css';
        link.id = 'darkCss';
        document.head.append(link);
      }
      if (link.sheet) return resolve();
      link.addEventListener('load', resolve, { once: true });
      link.addEventListener('error', resolve, { once: true });
    }));
  ['pointerenter', 'focus', 'touchstart'].forEach((t) => btn.addEventListener(t, loadCss, { once: true, passive: true }));

  /* ---------- Applying a theme ---------- */
  const sync = () => {
    const dark = isDark();
    btn.setAttribute('aria-pressed', String(dark));
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0d0d0f' : '#fafafa');
  };

  async function apply(theme) {
    if (theme === 'dark') await loadCss();
    root.dataset.theme = theme;
    sync();
    window.dispatchEvent(new Event('themechange'));
  }

  // A cross-fade where the browser supports it, an instant switch otherwise
  async function switchTo(theme) {
    if (!document.startViewTransition || reduceMotion) return apply(theme);
    if (theme === 'dark') await loadCss(); // so the snapshot of the new look is complete
    const t = document.startViewTransition(() => apply(theme));
    await t.finished.catch(() => {});
  }

  let busy = false;
  btn.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    const to = isDark() ? 'light' : 'dark';
    try {
      localStorage.setItem('theme', to);
    } catch (e) {}
    try {
      await switchTo(to);
    } finally {
      busy = false;
    }
  });

  // With no saved choice the page follows the system setting, live
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener?.('change', (e) => {
    let saved = null;
    try {
      saved = localStorage.getItem('theme');
    } catch (err) {}
    if (saved === 'light' || saved === 'dark') return;
    switchTo(e.matches ? 'dark' : 'light');
  });

  /* ---------- First load ---------- */
  sync();
  if (isDark()) window.dispatchEvent(new Event('themechange'));
})();
