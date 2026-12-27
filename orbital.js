/* Orgram orbital instrument renderer (based on ui-mockup/spheres.html Option B, tuned brighter).
   Exposes window.Orbital only. */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const MOON = '244,239,230', SCAR = '200,16,46', EMB = '255,74,92';
  const rgba = (c, a) => 'rgba(' + c + ',' + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const MONO = "'JetBrains Mono', ui-monospace, monospace";
  const STILL_T = 7.3;

  function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function sprite(c, stops) {
    const s = document.createElement('canvas'); s.width = s.height = 128;
    const x = s.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(([o, a]) => g.addColorStop(o, rgba(c, a))); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return s;
  }
  const GLOW_E = sprite(SCAR, [[0, .34], [.5, .16], [1, 0]]);
  const GLOW_M = sprite(MOON, [[0, 1], [.12, .5], [.35, .06], [1, 0]]);

  function box(n, w, h, gap, W) {
    const r = n.r; let x, y;
    if (n.side === 't') { x = n.x - w / 2; y = n.y - r - gap - h; }
    else if (n.side === 'b') { x = n.x - w / 2; y = n.y + r + gap; }
    else if (n.side === 'l') { x = n.x - r - gap - w; y = n.y - h / 2; }
    else { x = n.x + r + gap; y = n.y - h / 2; }
    return [clamp(x, 10, W - 10 - w), y];
  }
  const backing = (ctx, x, y, w, h) => { ctx.fillStyle = 'rgba(12,10,9,.8)'; ctx.fillRect(x, y, w, h); };

  const B = {
    prep(sp) {
      const r = rng(sp.seed), nr = sp.kind === 'company' ? 2 : 3, rings = [];
      const RF = [.88, .7, .52];
      for (let k = 0; k < nr; k++) {
        const sats = []; const ns = 1 + ((r() * 3) | 0);
        for (let s = 0; s < ns; s++) sats.push({ ph: r() * TAU, sp: (.35 + r() * .5) * (k % 2 ? -1 : 1) });
        rings.push({ rf: RF[k], inc: .35 + r() * 1.1, node: r() * TAU, prec: (.05 + r() * .08) * (k % 2 ? 1 : -1), sats });
      }
      return { rings, seg: sp.r > 90 ? 120 : sp.r > 50 ? 80 : 56 };
    },
    // point on a ring at angle a -> [screenX, screenY, z]
    ringPt(sp, ring, a, t) {
      const node = ring.node + t * ring.prec, ci = Math.cos(ring.inc), si = Math.sin(ring.inc);
      const lx = Math.cos(a) * ring.rf, lz = Math.sin(a) * ring.rf;
      const y = -lz * si; let z = lz * ci;
      const x = lx * Math.cos(node) + z * Math.sin(node); z = -lx * Math.sin(node) + z * Math.cos(node);
      const ct = Math.cos(sp.tilt), st = Math.sin(sp.tilt);
      return [sp.x + x * sp.r, sp.y + (y * ct - z * st) * sp.r, y * st + z * ct];
    },
    // ink: draw plain lines in this "r,g,b" colour, with no glow. Without it, the lit version.
    drawSphere(ctx, sp, t, g, ink = MOON) {
      const lit = ink === MOON;
      const R = sp.r, cx = sp.x, cy = sp.y, co = sp.kind === 'company';
      ctx.lineWidth = 1;
      // dial bezel: rotating ticks
      const rot = t * .05 * sp.dir, nT = R > 110 ? 120 : R > 55 ? 72 : 36, maj = nT / 12;
      const minor = new Path2D(), major = new Path2D();
      for (let i = 0; i < nT; i++) {
        const M = i % maj === 0; if (co && !M) continue;
        const a = rot + i / nT * TAU, c = Math.cos(a), s = Math.sin(a), r0 = R + 3, r1 = R + (M ? 9 : 5), P = M ? major : minor;
        P.moveTo(cx + c * r0, cy + s * r0); P.lineTo(cx + c * r1, cy + s * r1);
      }
      ctx.strokeStyle = rgba(ink, .45); ctx.stroke(minor); ctx.strokeStyle = rgba(ink, .95); ctx.stroke(major);
      ctx.strokeStyle = rgba(ink, .42); if (co) ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      // radar sweep along the bezel
      const sw = t * .7 + sp.phase * TAU; ctx.lineWidth = 1.5;
      for (let k = 0; k < 12; k++) { ctx.strokeStyle = rgba(lit ? EMB : ink, .10 + k * .08); ctx.beginPath(); ctx.arc(cx, cy, R, sw + k * .05, sw + (k + 1) * .05); ctx.stroke(); }
      ctx.lineWidth = 1;
      // inner reference circle
      ctx.setLineDash([1, 3]); ctx.strokeStyle = rgba(ink, .28); ctx.beginPath(); ctx.arc(cx, cy, R * .3, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      // orbits: back half faint, front half crisp
      for (const ring of g.rings) {
        const front = new Path2D(), back = new Path2D(); let px = 0, py = 0, pz = 0;
        for (let i = 0; i <= g.seg; i++) {
          const [X, Y, Z] = this.ringPt(sp, ring, i / g.seg * TAU, t);
          if (i) { const P = Z + pz > 0 ? front : back; P.moveTo(px, py); P.lineTo(X, Y); }
          px = X; py = Y; pz = Z;
        }
        ctx.strokeStyle = rgba(ink, .32); ctx.stroke(back); ctx.lineWidth = 1.4; ctx.strokeStyle = rgba(ink, .95); ctx.stroke(front); ctx.lineWidth = 1;
      }
      // satellites (facts in orbit); the first one is scarlet
      let first = true;
      for (const ring of g.rings) for (const s of ring.sats) {
        const [X, Y, Z] = this.ringPt(sp, ring, s.ph + t * s.sp, t), f = Z > 0, sz = f ? 4 : 2.5;
        ctx.fillStyle = first ? rgba(SCAR, f ? 1 : .45) : rgba(ink, f ? .95 : .6);
        ctx.fillRect(Math.round(X - sz / 2), Math.round(Y - sz / 2), sz, sz);
        if (first && f) { ctx.strokeStyle = rgba(SCAR, .8); ctx.strokeRect(Math.round(X) - 3.5, Math.round(Y) - 3.5, 7, 7); }
        first = false;
      }
      // core: tight glow + sharp point + crosshair
      if (lit) {
        ctx.globalCompositeOperation = 'lighter';
        const gs = R * .80 * (1 + .07 * Math.sin(t * 2.1 + sp.phase * 9));
        ctx.globalAlpha = .85; ctx.drawImage(GLOW_E, cx - gs / 2, cy - gs / 2, gs, gs);
        const ms = Math.max(12, R * .16); ctx.globalAlpha = .9; ctx.drawImage(GLOW_M, cx - ms / 2, cy - ms / 2, ms, ms);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
      ctx.fillStyle = rgba(ink, 1); ctx.beginPath(); ctx.arc(cx, cy, Math.max(1.6, R * .02), 0, TAU); ctx.fill();
      const c0 = Math.max(5, R * .07), c1 = c0 + Math.max(4, R * .07);
      ctx.strokeStyle = rgba(ink, .85); ctx.beginPath();
      const X0 = Math.round(cx) + .5, Y0 = Math.round(cy) + .5;
      ctx.moveTo(X0 - c1, Y0); ctx.lineTo(X0 - c0, Y0); ctx.moveTo(X0 + c0, Y0); ctx.lineTo(X0 + c1, Y0);
      ctx.moveTo(X0, Y0 - c1); ctx.lineTo(X0, Y0 - c0); ctx.moveTo(X0, Y0 + c0); ctx.lineTo(X0, Y0 + c1); ctx.stroke();
    },
    drawLink(ctx, L, t) {
      const q = u => { const v = 1 - u; return [v*v*L.sx + 2*v*u*L.cx + u*u*L.ex, v*v*L.sy + 2*v*u*L.cy + u*u*L.ey]; };
      ctx.lineWidth = 1; ctx.setLineDash([1.5, 4.5]); ctx.lineDashOffset = -t * 16;
      ctx.strokeStyle = rgba(MOON, .34); ctx.beginPath(); ctx.moveTo(L.sx, L.sy); ctx.quadraticCurveTo(L.cx, L.cy, L.ex, L.ey); ctx.stroke();
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
      const u = (t * .24 + L.phase) % 1, fade = Math.min(1, u * 10, (1 - u) * 10);
      for (let k = 6; k >= 0; k--) {
        const uu = u - k * .011; if (uu < 0) continue;
        const [x, y] = q(uu); ctx.fillStyle = k ? rgba(EMB, (1 - k / 7) * .9 * fade) : rgba(MOON, fade);
        ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
      }
      ctx.strokeStyle = rgba(EMB, .7); ctx.beginPath(); ctx.arc(L.ex, L.ey, 2.5, 0, TAU); ctx.stroke();
    },
    drawPerson(ctx, p) {
      const x = Math.round(p.x) + .5, y = Math.round(p.y) + .5;
      ctx.lineWidth = 1; ctx.strokeStyle = rgba(MOON, .75); ctx.beginPath(); ctx.arc(x, y, 4.5, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x - 7, y); ctx.moveTo(x + 7, y); ctx.lineTo(x + 10, y);
      ctx.moveTo(x, y - 10); ctx.lineTo(x, y - 7); ctx.moveTo(x, y + 7); ctx.lineTo(x, y + 10); ctx.stroke();
      ctx.fillStyle = rgba(SCAR, 1); ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fill();
    },
    drawLabel(ctx, n, t, W) {
      const p = n.kind === 'person', name = n.name.toUpperCase();
      const fT = '500 9px ' + MONO, fN = (p ? '500 10.5px ' : '500 11.5px ') + MONO, fM = '400 9px ' + MONO;
      ctx.letterSpacing = '1.2px';
      ctx.font = fT; const wT = ctx.measureText(n.code).width;
      ctx.font = fN; const wN = ctx.measureText(name).width;
      ctx.font = fM; const wM = ctx.measureText(n.meta).width;
      const w = Math.max(wT + 8 + wN, wM), h = 28, [x, y] = box(n, w, h, p ? 14 : 22, W);
      backing(ctx, x - 6, y - 5, w + 12, h + 10);
      const x0 = Math.round(x - 6) + .5, y0 = Math.round(y - 5) + .5, x1 = Math.round(x + w + 6) - .5, y1 = Math.round(y + h + 5) - .5, k = 4;
      ctx.lineWidth = 1; ctx.strokeStyle = rgba(MOON, .4); ctx.beginPath();
      ctx.moveTo(x0, y0 + k); ctx.lineTo(x0, y0); ctx.lineTo(x0 + k, y0); ctx.moveTo(x1 - k, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + k);
      ctx.moveTo(x1, y1 - k); ctx.lineTo(x1, y1); ctx.lineTo(x1 - k, y1); ctx.moveTo(x0 + k, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - k); ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = fT; ctx.fillStyle = rgba(EMB, .95); ctx.fillText(n.code, x, y + 2);
      ctx.font = fN; ctx.fillStyle = rgba(MOON, .95); ctx.fillText(name, x + wT + 8, y);
      ctx.font = fM; ctx.fillStyle = rgba(MOON, .45); ctx.fillText(n.meta, x, y + 18);
      ctx.letterSpacing = '0px';
    },
  };

  // Link geometry from Stage.layout() in ui-mockup/spheres.html
  function makeLink(a, b, pi, li, aPad, bPad) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d < 1) return null;
    const ux = dx / d, uy = dy / d;
    const sx = a.x + ux * aPad, sy = a.y + uy * aPad;
    const ex = b.x - ux * bPad, ey = b.y - uy * bPad;
    const len = Math.hypot(ex - sx, ey - sy), bend = (pi + li) % 2 ? 1 : -1;
    return {
      sx, sy, ex, ey, len, ux, uy, nx: -uy, ny: ux,
      cx: (sx + ex) / 2 - uy * len * .12 * bend,
      cy: (sy + ey) / 2 + ux * len * .12 * bend,
      phase: (pi * .37 + li * .29) % 1,
    };
  }

  // Exact label bounding box matching B.drawLabel
  function labelBox(ctx, n, W) {
    const p = n.kind === 'person', name = n.name.toUpperCase();
    const fT = '500 9px ' + MONO, fN = (p ? '500 10.5px ' : '500 11.5px ') + MONO, fM = '400 9px ' + MONO;
    ctx.letterSpacing = '1.2px';
    ctx.font = fT; const wT = ctx.measureText(n.code).width;
    ctx.font = fN; const wN = ctx.measureText(name).width;
    ctx.font = fM; const wM = ctx.measureText(n.meta).width;
    ctx.letterSpacing = '0px';
    const w = Math.max(wT + 8 + wN, wM), h = 28, [x, y] = box(n, w, h, p ? 14 : 22, W);
    return [x - 6, y - 5, x + w + 6, y + h + 5];
  }

  // Compact label: name only, 9px JetBrains Mono, no code, no second line, no corner brackets
  function compactLabelBox(ctx, n, W) {
    const p = n.kind === 'person', name = n.name.toUpperCase();
    ctx.letterSpacing = '0.8px';
    ctx.font = '500 9px ' + MONO;
    const w = ctx.measureText(name).width;
    ctx.letterSpacing = '0px';
    const h = 11, gap = p ? 10 : 13, [x, y] = box(n, w, h, gap, W);
    return [x - 4, y - 3, x + w + 4, y + h + 3];
  }

  function drawCompactLabel(ctx, n, W) {
    const p = n.kind === 'person', name = n.name.toUpperCase();
    ctx.letterSpacing = '0.8px';
    ctx.font = '500 9px ' + MONO;
    const w = ctx.measureText(name).width;
    const h = 11, gap = p ? 10 : 13, [x, y] = box(n, w, h, gap, W);
    backing(ctx, x - 4, y - 3, w + 8, h + 6);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = rgba(MOON, .95);
    ctx.fillText(name, x, y + 1);
    ctx.letterSpacing = '0px';
  }

  window.Orbital = {
    TAU, MOON, SCAR, EMB, STILL_T, rgba, clamp, rng, sprite, GLOW_E, GLOW_M, box, backing, B,
    makeLink, labelBox, compactLabelBox, drawCompactLabel,
  };
})();
