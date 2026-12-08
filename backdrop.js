/* Orgram backdrop: faint orbital-instrument spheres behind section content, all pages.
   Draws with window.Orbital (orbital.js, unchanged). Light surfaces are tinted to the
   surface's text colour with source-in. Each sphere is drawn once (redrawn on resize or
   theme change); motion is a CSS rotation at 12 steps/s, only while on screen. */
(() => {
  'use strict';
  const O = window.Orbital;
  if (!O || !window.IntersectionObserver || !window.ResizeObserver) return;

  // [side, y (of host height), radius (of host width), bleed past edge (in radii), kind, strength]
  const L = [
    ['r', .38, .27, -.15, 'x', .9],
    ['l', .62, .21, -.05, 'company', .75],
    ['r', .7, .17, -.08, 'company', .8],
    ['l', .32, .3, .08, 'x', .7],
    ['r', .5, .23, 0, 'x', .85],
  ];
  const FOOT = ['r', .5, .14, .05, 'company', 1];
  const hosts = document.querySelectorAll(
    'main > section:not(.hero):not(#demo):not(.life-sec):not(.ai-sec), #ai-panel, .site-foot');

  let seed = 7;
  for (const ch of location.pathname) seed = seed * 31 + ch.charCodeAt(0) | 0;

  const sph = [...hosts].map((h, i) => {
    const foot = h.classList.contains('site-foot'), p = foot ? FOOT : L[i % L.length];
    const bd = document.createElement('div'), w = document.createElement('i'), c = document.createElement('canvas');
    bd.className = 'bd'; bd.setAttribute('aria-hidden', 'true');
    w.appendChild(c); bd.appendChild(w); h.appendChild(bd); h.classList.add('bd-host');
    w.style.setProperty('--k', p[5]);
    if (i % 2) w.className = 'rev';
    // quieter toward the page interior, where the text runs
    w.style.webkitMaskImage = w.style.maskImage = 'linear-gradient(' + (p[0] === 'r' ? 90 : 270) +
      'deg,rgba(0,0,0,' + (p[5] * .4).toFixed(2) + '),#000 72%)';
    const s = { h, bd, w, c, p, i, foot, night: h.matches('[data-surface="night"]'),
      seed: seed + i * 977, t: 2.5 + i * 3.7, tilt: .25 + (i % 3) * .2, R: 0, S: 0, key: '', on: false };
    bd._s = s;
    return s;
  });

  function layout(s) {
    const W = s.h.clientWidth, H = s.h.clientHeight, p = s.p, ph = W < 700;
    let R = Math.min(Math.max(p[2] * W * (ph ? 1.5 : 1), 80), 440, H / 2 - 14);
    if ((ph && (s.i % 2 || s.foot)) || R < 60) { s.w.style.display = 'none'; s.R = 0; return; }
    R = Math.round(R);
    const S = 2 * R + 24, cx = p[0] === 'r' ? W + p[3] * R : -p[3] * R;
    const cy = Math.min(Math.max(p[1] * H, R + 12), H - R - 12);
    Object.assign(s.w.style, { display: '', width: S + 'px', height: S + 'px',
      left: Math.round(cx - S / 2) + 'px', top: Math.round(cy - S / 2) + 'px' });
    s.R = R; s.S = S;
  }

  function paint(s) {
    if (!s.R) return;
    const col = s.night ? '' : getComputedStyle(s.h).color, key = s.R + col;
    if (key === s.key) return;
    s.key = key;
    const d = Math.min(window.devicePixelRatio || 1, 2), S = s.S, c = s.c;
    c.width = c.height = Math.round(S * d);
    const x = c.getContext('2d');
    x.setTransform(d, 0, 0, d, 0, 0);
    const sp = { x: S / 2, y: S / 2, r: s.R, tilt: s.tilt, dir: s.i % 2 ? -1 : 1,
      phase: (s.i * .37) % 1, kind: s.p[4], seed: s.seed };
    O.B.drawSphere(x, sp, s.t, O.B.prep(sp));
    if (col) { x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, S, S); }
  }

  const all = () => { q = 0; sph.forEach((s) => { layout(s); if (s.on) paint(s); }); };
  let q = 0;
  all();

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const s = e.target._s;
    s.on = e.isIntersecting; s.bd.classList.toggle('on', s.on);
    if (s.on) paint(s);
  }), { rootMargin: '40% 0px' });
  const ro = new ResizeObserver(() => { q = q || setTimeout(all, 150); });
  sph.forEach((s) => { io.observe(s.bd); ro.observe(s.h); });

  // theme switch (Light / Dark / System): repaint visible spheres; others repaint on entry
  const re = () => sph.forEach((s) => { if (s.on) paint(s); });
  new MutationObserver(re).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', re);
})();
