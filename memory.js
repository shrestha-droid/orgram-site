/* The memory sphere: every memory you may read is one index card, held on the surface of a ball.
   Nothing here is decoration. A card is a real fact, its paper stock is its space, a red dot is an
   approval, a dashed card is still waiting, and cards that match your question are pulled out so
   you can read them. Canvas 2D, no dependencies. The canvas is hidden from assistive tech: the
   space tabs beside it are the accessible way to the same places.
   Round the ball runs a dial: its ticks are your memories in the same order, a long tick opens each
   space, a red tick is one still waiting, and the sparks in orbit are those waiting ones. */
"use strict";
window.Memory = (() => {
  /* the colours real index cards are sold in */
  const STOCK = ["#F4ECDF", "#E8CF9B", "#E4B9AC", "#C6D2B4", "#BFCDD6", "#DCC4B0", "#D3C3D6", "#EDE3B8"];
  const MAX = 640, PULL = 5, GOLD = Math.PI * (3 - Math.sqrt(5));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => 1 - Math.pow(1 - t, 4);
  const stock = (i) => STOCK[((i % STOCK.length) + STOCK.length) % STOCK.length];

  function wrap(x, text, w, lines) {
    const out = []; let line = "";
    for (const word of String(text).split(/\s+/)) {
      const t = line ? line + " " + word : word;
      if (x.measureText(t).width <= w || !line) { line = t; continue; }
      out.push(line); line = word;
      if (out.length === lines) break;
    }
    if (out.length < lines) out.push(line); else out[lines - 1] = out[lines - 1].replace(/.{2}$/, "…");
    return out;
  }
  /* one card face, drawn once into a bitmap */
  function face(x, c, w, h, px, big) {
    x.save(); x.beginPath(); x.roundRect(0, 0, w, h, big ? 7 : 3); x.clip();
    x.fillStyle = c.open ? "#241C18" : c.paper; x.fillRect(0, 0, w, h);
    x.fillStyle = c.open ? "rgba(244,239,230,.10)" : "rgba(70,40,24,.13)";
    const gap = px * 1.36, top = px * 2.05;
    for (let y = top; y < h - 3; y += gap) x.fillRect(0, Math.round(y), w, big ? 1 : .7);
    if (!c.open) { x.fillStyle = "#C8102E"; x.globalAlpha = .75; x.fillRect(0, Math.round(px * .72), w, big ? 1.5 : 1); x.globalAlpha = 1; }
    x.fillStyle = c.open ? "#D9CDBE" : "#241A15"; x.font = `500 ${px}px ui-sans-serif, -apple-system, system-ui, "Segoe UI", Roboto, sans-serif`; x.textBaseline = "alphabetic";
    const rows = Math.max(1, Math.floor((h - top - (big ? px * 1.3 : 0)) / gap) + 1);
    wrap(x, c.label, w - px * 1.4, rows).forEach((l, i) => x.fillText(l, px * .7, top + i * gap - px * .22));
    if (big) {
      x.font = `500 11px ui-sans-serif, -apple-system, system-ui, "Segoe UI", Roboto, sans-serif`; x.fillStyle = c.open ? "#ABA195" : "#6B5847";
      x.fillText(c.open ? `${c.where} · waiting for approval` : c.where, px * .7, h - 10);
    }
    x.restore();
    if (c.open) { x.setLineDash([4, 3]); x.strokeStyle = "rgba(244,239,230,.6)"; x.lineWidth = 1; x.beginPath(); x.roundRect(.5, .5, w - 1, h - 1, big ? 7 : 3); x.stroke(); x.setLineDash([]); }
    else { const r = big ? 6 : Math.max(1.6, px * .3); x.fillStyle = "#C8102E"; x.beginPath(); x.arc(w - r - (big ? 10 : 3), h - r - (big ? 9 : 3), r, 0, 7); x.fill(); }
  }

  /* the ground the ball sits on: fine crossing waves, like the engraving on a banknote or a share
     certificate, spreading out from the dial across the whole stage */
  function engrave(f, cx, cy, r0, t, rgb) {
    const b = f.getBoundingClientRect(), dpr = Math.min(1.5, devicePixelRatio || 1), W = b.width, H = b.height; if (!W) return;
    const w = Math.round(W * dpr), h = Math.round(H * dpr); if (f.width !== w || f.height !== h) { f.width = w; f.height = h; }
    const x = f.getContext("2d"), X = cx - b.left, Y = cy - b.top, far = Math.hypot(Math.max(X, W - X), Math.max(Y, H - Y));
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); x.lineWidth = .8;
    for (let k = 0, r = r0; r < far; k++, r += 13 + k * .22) {
      const amp = Math.min(20, 4 + k * .7), n = Math.min(220, 96 + k * 4);
      x.strokeStyle = `rgba(${rgb},${(.2 * (1 - r / (far * 1.25))).toFixed(3)})`; x.beginPath();
      for (const way of [1, -1]) for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2, q = r + amp * Math.sin(a * 12 + way * (k * .42 + t * .00016));
        x[i ? "lineTo" : "moveTo"](X + Math.cos(a) * q, Y + Math.sin(a) * q);
      }
      x.stroke();
    }
  }

  /* o: {facts:[{id,label,space,status}], spaces:[{id,name}], loop, still, intro, field, onOpen(id)} */
  function mount(cv, o) {
    const x = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1);
    const order = new Map(o.spaces.map((s, i) => [s.id, i])), name = new Map(o.spaces.map((s) => [s.id, s.name]));
    const cards = o.facts.slice(0, MAX).sort((a, b) => (order.get(a.space) ?? 99) - (order.get(b.space) ?? 99))
      .map((f) => ({ ...f, open: f.status !== "approved", paper: stock(order.get(f.space) ?? 0), where: name.get(f.space) || "", low: f.label.toLowerCase(), lift: 0, dim: 0, to: 0, dimTo: 0, pull: -1, big: null }));
    const byId = new Map(cards.map((c) => [c.id, c]));
    /* a new memory is mostly empty places: keep enough of them to show the ball that is still to fill */
    const slots = Math.max(cards.length, 24), all = Array.from({ length: slots }, () => null);
    cards.forEach((c, i) => { all[Math.floor((i + .5) * slots / cards.length)] = c; });
    const pts = all.map((c, i) => {
      const y = 1 - (2 * (i + .5)) / slots, r = Math.sqrt(1 - y * y), a = i * GOLD;
      return { c, x: Math.cos(a) * r, y, z: Math.sin(a) * r, d: 0, sx: 0, sy: 0, sw: 0, i };
    });
    let W = 0, H = 0, R = 0, CX = 0, CY = 0, cw = 0, ch = 0, cell = 0, atlas = null, cols = 1;
    let yaw = .6, tilt = -.32, vy = 0, busy = 0, t0 = 0, lx = -.4, ly = -.55, over = null, light = null, drag = null, seen = performance.now(), still = o.still, shade = "", back = "", line = "", hotInk = "", fieldAt = -1e9;
    const intro = o.intro && !still && cards.length > 0;

    function build() {
      cell = Math.round(cw * dpr * 1.05); cols = Math.max(1, Math.floor(4000 / cell));
      const eh = Math.round(cell * .64); atlas = document.createElement("canvas");
      atlas.width = cols * cell; atlas.height = Math.ceil(cards.length / cols) * eh || 1;
      const a = atlas.getContext("2d"), k = cell / cw, px = Math.max(4.2, cw * .086);
      cards.forEach((c, i) => { c.ax = (i % cols) * cell; c.ay = Math.floor(i / cols) * eh; c.ah = eh; a.setTransform(k, 0, 0, k, c.ax, c.ay); face(a, c, cw - 1, ch - 1, px, false); c.big = null; });
    }
    function size() {
      const b = cv.getBoundingClientRect(); if (!b.width || (Math.abs(b.width - W) < 1 && Math.abs(b.height - H) < 1)) return;
      W = b.width; H = b.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      R = Math.min(W, H) * .385;   /* the dial stands at 1.2 R: leave it and its ticks room */
      fieldAt = -1e9; CX = W / 2; CY = H / 2;
      const was = cw;
      cw = Math.min(R * .6, Math.sqrt((4 * Math.PI * R * R) / slots) * 1.18); ch = cw * .64;
      if (Math.abs(was - cw) > .5) build();
    }
    const BW = () => Math.min(292, W * .62), BH = () => BW() * .46;
    function big(c) {
      if (c.big) return c.big;
      const w = BW(), h = BH(), b = document.createElement("canvas"); b.width = w * dpr; b.height = h * dpr;
      const g = b.getContext("2d"); g.scale(dpr, dpr); face(g, c, w, h, w < 240 ? 14 : 17, true);
      return (c.big = b);
    }

    const O = window.Orbital, waiting = cards.filter((c) => c.open).length;
    const orbits = [{ rf: 1.13, inc: .95, node: .5, prec: .03 }, { rf: 1.17, inc: 1.25, node: 2.3, prec: -.022 }];
    const ball = () => ({ x: CX, y: CY, r: R, tilt: -.32 });
    function dial(t, e) {
      const N = Math.max(120, Math.min(240, cards.length)), D = R * 1.2;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineWidth = 1;
      x.strokeStyle = `rgba(${line},.4)`; x.beginPath(); x.arc(CX, CY, D, 0, 7); x.stroke();
      let last = null;
      for (let i = 0; i < N * e; i++) {
        const c = cards[Math.floor(i * cards.length / N)], first = c && c.space !== last; last = c?.space;
        const a = i / N * O.TAU - Math.PI / 2, on = light && c?.space === light, hot = c?.open || c?.hit || on, len = first ? 13 : on ? 10 : 5;
        x.strokeStyle = hot ? hotInk : `rgba(${line},${first ? .95 : .45})`; x.lineWidth = on || first ? 1.5 : 1;
        x.beginPath(); x.moveTo(CX + Math.cos(a) * (D + 3), CY + Math.sin(a) * (D + 3)); x.lineTo(CX + Math.cos(a) * (D + 3 + len), CY + Math.sin(a) * (D + 3 + len)); x.stroke();
      }
    }
    function orbit(t, front, e) {
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineWidth = front ? 1.3 : 1; x.globalAlpha = e;
      orbits.forEach((ring, k) => {
        x.strokeStyle = `rgba(${line},${front ? .8 : .3})`; x.beginPath(); let was = false;
        for (let i = 0; i <= 120; i++) { const [X, Y, Z] = O.B.ringPt(ball(), ring, i / 120 * O.TAU, t), here = Z > 0 === front; if (here) x[was ? "lineTo" : "moveTo"](X, Y); was = here; }
        x.stroke();
        for (let s = k; s < Math.min(8, waiting); s += 2) {
          const [X, Y, Z] = O.B.ringPt(ball(), ring, s * 1.7 + t * (k ? -.16 : .2), t); if (Z > 0 !== front) continue;
          if (front) { x.fillStyle = hotInk; x.beginPath(); x.arc(X, Y, 4, 0, 7); x.fill(); }
          else { x.fillStyle = hotInk; x.fillRect(X - 1, Y - 1, 2, 2); }
        }
      });
      x.globalAlpha = 1;
    }

    /* colours belong to the theme (styles.css); read them once, and again when it changes */
    function skin() {
      const css = getComputedStyle(cv), get = (k, d) => css.getPropertyValue(k).trim() || d;
      shade = get("--mem-shade", "#120D0B"); back = get("--mem-back", "#33251E"); hotInk = get("--mem-hot", "#FF4A5C"); line = get("--mem-line", "244,239,230"); fieldAt = -1e9;
    }
    skin();
    function draw(now) {
      const t = still ? 7.3 : now / 1000, open = intro ? ease(Math.min(1, (now - t0) / 1600)) : 1;
      if (o.field && now - fieldAt > (still ? 1e8 : 90)) { fieldAt = now; const b = cv.getBoundingClientRect(); engrave(o.field, b.left + CX, b.top + CY, R * 1.34, still ? 0 : now, line); }
      const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
      let moving = false, ringed = false;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      dial(t, open); orbit(t, false, open);
      for (const p of pts) {
        const x1 = p.x * cy + p.z * sy, z1 = p.z * cy - p.x * sy;
        p.nx = x1; p.ny = p.y * ct - z1 * st; p.nz = p.y * st + z1 * ct;
      }
      pts.sort((a, b) => a.nz - b.nz);
      for (const p of pts) {
        const c = p.c;
        if (!ringed && p.nz > 0) { ringed = true; orbit(t, true, open); }   /* in front of the backs, behind the words */
        let e = 1;
        if (intro && t0) { const q = Math.min(1, Math.max(0, (now - t0 - 260 - (p.i / slots) * 1100) / 900)); e = ease(q); if (q < 1) moving = true; }
        if (c) {
          if (c.lift !== c.to) { c.lift = still || Math.abs(c.to - c.lift) < .004 ? c.to : c.lift + (c.to - c.lift) * .13; moving = true; }
          if (c.dim !== c.dimTo) { c.dim = still || Math.abs(c.dimTo - c.dim) < .01 ? c.dimTo : c.dim + (c.dimTo - c.dim) * .16; moving = true; }
        }
        const out = R * (c?.open ? 1.09 : 1), persp = 3.4 / (3.4 - p.nz);
        let X = CX + p.nx * out * persp, Y = CY + p.ny * out * persp;
        /* tangent plane: u runs round the ball, v down it */
        const l = Math.hypot(p.nx, p.nz) || 1; let ux = p.nz / l, uy = 0, vx = -p.nx * p.ny / l, vy2 = l;
        let s = persp;
        if (e < 1) { /* dealt from a deck at the foot of the stage */
          const dx = CX - (p.i % 7) * .5, dy = CY + R * .92 - p.i * .05;
          X = mix(dx, X, e); Y = mix(dy, Y, e) - Math.sin(e * Math.PI) * R * .22; ux = mix(1, ux, e); uy = mix(-.12, uy, e); vx = mix(.12, vx, e); vy2 = mix(1, vy2, e);
        }
        p.sx = X; p.sy = Y; p.sw = cw * s; p.front = p.nz > -.05;
        const w = cw * s, h = ch * s;
        x.setTransform(ux * dpr, uy * dpr, vx * dpr, vy2 * dpr, X * dpr, Y * dpr);
        if (!c) { x.globalAlpha = (p.nz > 0 ? .2 : .07) * e; x.strokeStyle = `rgb(${line})`; x.lineWidth = 1; x.setLineDash([3, 4]); x.strokeRect(-w / 2, -h / 2, w, h); x.setLineDash([]); continue; }
        const lamp = Math.max(0, p.nx * lx + p.ny * ly + p.nz * .74), on = light && c.space === light;
        const ghost = c.lift > .02 ? 1 - c.lift * .75 : 1;
        if (p.nz > 0 || e < 1) {
          x.globalAlpha = ghost * (c.open ? .9 : 1);
          x.drawImage(atlas, c.ax, c.ay, cell, c.ah, -w / 2, -h / 2, w, h);
          const sh = on ? .02 : Math.min(.86, Math.max(0, .5 - lamp * .74) + c.dim * .55 + (light && !on ? .5 : 0));
          x.globalAlpha = sh * e; x.fillStyle = shade; x.fillRect(-w / 2, -h / 2, w, h);
          if (c.hit) { x.globalAlpha = .9; x.strokeStyle = "#FF4A5C"; x.lineWidth = 1.4; x.strokeRect(-w / 2, -h / 2, w, h); }
        } else { /* backs, seen through the gaps */
          x.globalAlpha = 1; x.fillStyle = on ? "#7A4A3A" : back; x.fillRect(-w / 2, -h / 2, w, h);
          x.globalAlpha = .35 + .4 * (p.nz + 1); x.strokeStyle = c.hit ? "#FF4A5C" : "#4A372E"; x.lineWidth = .8; x.strokeRect(-w / 2, -h / 2, w, h);
        }
      }
      /* cards in your hand, drawn last and square to you */
      const held = pts.filter((p) => p.c && p.c.lift > .02).sort((a, b) => b.c.pull - a.c.pull), n = held.reduce((m, p) => Math.max(m, p.c.pull + 1), 0);
      for (const p of held) {
        const c = p.c, k = c.lift, w0 = BW(), h0 = BH(), i = c.pull;
        const step = Math.min(h0 * 1.05, (H - h0 - 24) / Math.max(1, n - 1));
        const tx = c === over && i < 0 ? Math.min(W - w0 / 2 - 8, Math.max(w0 / 2 + 8, p.sx)) : CX + (i - (n - 1) / 2) * w0 * .07 * (i % 2 ? 1 : .4);
        const ty = c === over && i < 0 ? Math.min(H - h0 / 2 - 8, Math.max(h0 / 2 + 8, p.sy - h0 * .2)) : CY + (i - (n - 1) / 2) * step;
        const w = mix(p.sw, w0, k), h = w * .46, rot = (i < 0 ? -.02 : [-.03, .022, -.014, .03, -.02][i % 5]) * k;
        const X = mix(p.sx, tx, k), Y = mix(p.sy, ty, k), co = Math.cos(rot), si = Math.sin(rot);
        c.box = [X - w / 2, Y - h / 2, w, h];
        x.setTransform(co * dpr, si * dpr, -si * dpr, co * dpr, X * dpr, Y * dpr);
        x.globalAlpha = Math.min(1, k * 1.6); x.fillStyle = "rgba(6,4,3,.34)"; x.fillRect(-w / 2 + 5, -h / 2 + 10 * k, w - 4, h); x.fillRect(-w / 2 + 1, -h / 2 + 5 * k, w, h);
        x.drawImage(big(c), -w / 2, -h / 2, w, h);
      }
      x.globalAlpha = 1;
      return moving;
    }
    function tick(now, dt) {
      size(); if (!W) return false;
      if (!t0) t0 = now;
      const calm = now - seen > 40000;                 /* nobody is watching: come to rest and stop drawing */
      if (!still && !drag) { const want = over || calm ? 0 : light ? .00026 : busy ? .00006 : .00011; vy += (want - vy) * .05; yaw += vy * dt; }
      return draw(now) || (!still && (!calm || Math.abs(vy) > 1e-6)) || !!drag;
    }
    const task = o.loop.add(cv, tick);
    const wake = () => { seen = performance.now(); task.wake(); };

    const at = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    function pick(mx, my) {
      for (const c of cards.filter((c) => c.pull >= 0 && c.lift > .5).sort((a, b) => a.pull - b.pull)) if (c.box && mx > c.box[0] && mx < c.box[0] + c.box[2] && my > c.box[1] && my < c.box[1] + c.box[3]) return c;
      if (over?.box && over.lift > .5 && mx > over.box[0] && mx < over.box[0] + over.box[2] && my > over.box[1] && my < over.box[1] + over.box[3]) return over;
      let best = null, bd = 1e9;
      for (const p of pts) if (p.c && p.nz > .1) { const d = Math.hypot(p.sx - mx, (p.sy - my) * 1.4); if (d < p.sw * .62 && d < bd) { bd = d; best = p.c; } }
      return best;
    }
    const setOver = (c) => { if (c === over) return; if (over && over.pull < 0) over.to = 0; over = c; if (c && c.pull < 0) c.to = 1; cv.style.cursor = c ? "pointer" : "grab"; wake(); };
    const move = (e) => {
      const [mx, my] = at(e); lx = Math.max(-1, Math.min(1, (mx - CX) / R)) * .8; ly = Math.max(-1, Math.min(1, (my - CY) / R)) * .8;
      if (drag) { const dx = e.clientX - drag.x; if (Math.abs(e.clientX - drag.x0) > 5) { drag.moved = true; cv.style.cursor = "grabbing"; } yaw += dx / R; tilt = Math.max(-.9, Math.min(.9, tilt - (e.pointerType === "touch" ? 0 : (e.clientY - drag.y) / R))); vy = dx / R / 16; drag.x = e.clientX; drag.y = e.clientY; }
      else if (e.pointerType !== "touch") setOver(pick(mx, my));
      wake();
    };
    const down = (e) => { drag = { x: e.clientX, y: e.clientY, x0: e.clientX, moved: false }; try { cv.setPointerCapture(e.pointerId); } catch { /* gone */ } if (over && over.pull < 0) setOver(over); wake(); };
    const up = (e) => {
      if (!drag) return; const was = drag; drag = null; wake();
      if (was.moved || e.type === "pointercancel") return;
      const c = pick(...at(e));
      if (e.pointerType === "touch" && c && c !== over && c.pull < 0) { setOver(c); return; }   /* first tap reads, second opens */
      if (c) o.onOpen(c.id); else setOver(null);
    };
    const leave = () => { if (!drag) setOver(null); };
    const off = new AbortController(); // the canvas outlives a remount, so its listeners must go with the sphere
    cv.addEventListener("pointermove", move, { signal: off.signal }); cv.addEventListener("pointerdown", down, { signal: off.signal }); cv.addEventListener("pointerup", up, { signal: off.signal }); cv.addEventListener("pointercancel", up, { signal: off.signal }); cv.addEventListener("pointerleave", leave, { signal: off.signal });
    const ro = new ResizeObserver(wake); ro.observe(cv);
    const reskin = () => { skin(); wake(); }, mo = new MutationObserver(reskin), mq = matchMedia("(prefers-color-scheme: dark)");
    mo.observe(document.documentElement, { attributeFilter: ["data-theme"] }); mq.addEventListener("change", reskin);
    document.fonts?.ready.then(() => { if (cw) { build(); wake(); } });

    /* pull the first few out to read; mark the rest where they are */
    function show(hits) {
      const set = new Set(hits); busy = hits.length;
      for (const c of cards) { const i = hits.indexOf(c); c.hit = set.has(c); c.pull = i >= 0 && i < PULL ? i : -1; c.to = c.pull >= 0 ? 1 : 0; c.dimTo = hits.length && !c.hit ? 1 : 0; }
      over = null; wake(); return hits.length;
    }
    return {
      find(words) {                                    /* every word must appear; short words are noise */
        const T = words.filter((t) => t.length > 1);
        return show(T.length ? cards.filter((c) => T.every((t) => c.low.includes(t))) : []);
      },
      hold: (ids) => show(ids.map((id) => byId.get(id)).filter(Boolean)),
      light(space) { light = space; wake(); },
      destroy() { off.abort(); task.remove(); ro.disconnect(); mo.disconnect(); mq.removeEventListener("change", reskin); },
    };
  }
  return { mount, stock, MAX };
})();
