/* Orgram home: menu, the approval you can press, and who gets which line. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);

  const btn = $("#menu-btn"), menu = $("#mobile-menu");
  const setMenu = (open) => { menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
  btn.addEventListener("click", () => setMenu(menu.hidden));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { setMenu(false); btn.focus(); } });
  matchMedia("(min-width: 861px)").addEventListener("change", () => setMenu(false));

  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* The app's spheres, in the largest empty circles of each coloured band, so no line crosses text */
  const B = window.Orbital.B, GAP = 24;
  const away = (x, y, r) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
  const place = (band, box) => {
    const at = (r) => ({ left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top });
    const text = [...band.querySelectorAll(".btn")].map((el) => at(el.getBoundingClientRect()));
    const walk = document.createTreeWalker(band, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let n; (n = walk.nextNode());) {
      if (!n.data.trim() || n.parentElement.closest(".pane")) continue;
      range.selectNodeContents(n);
      text.push(...[...range.getClientRects()].map(at));
    }
    const panes = [...band.querySelectorAll(".pane, .facts, .gaps")].map((el) => at(el.getBoundingClientRect()));
    const W = box.width, H = box.height, big = Math.min(210, 60 + W * .1), out = [];
    while (out.length < 3) {
      let best = null;
      for (let y = 0; y <= H; y += 12) for (let x = 0; x <= W; x += 12) {
        let r = big * [1, .72, .5][out.length];
        for (const o of out) r = Math.min(r, Math.hypot(x - o.x, y - o.y) - o.r - GAP * 2);
        for (const b of text) r = Math.min(r, away(x, y, b) - GAP);
        if (r < 34 || panes.some((p) => away(x, y, p) < 16)) continue;
        // Prefer a whole sphere to one cut by the band's edge or hidden behind a pane
        const cut = [x, W - x, y, H - y, ...panes.map((p) => away(x, y, p))].reduce((sum, d) => sum + Math.max(0, r - d), 0);
        const score = r - cut * .3;
        if (!best || score > best.score) best = { x, y, r, score };
      }
      if (!best) break;
      out.push(best);
    }
    return out;
  };
  document.querySelectorAll("canvas.orbs").forEach((cv, n) => {
    const band = cv.parentElement, ctx = cv.getContext("2d");
    let list = [], seen = false, raf = 0;
    const draw = () => {
      const t = calm.matches ? Orbital.STILL_T : performance.now() * .001;
      ctx.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
      list.forEach((sp) => B.drawSphere(ctx, sp, t, sp.g));
    };
    const run = () => {
      cancelAnimationFrame(raf);
      draw();
      if (seen && !calm.matches) raf = requestAnimationFrame(run);
    };
    const fit = () => {
      const box = band.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(box.width * dpr); cv.height = Math.round(box.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      list = place(band, box).map(({ x, y, r }, i) => {
        const sp = { x, y, r, kind: i === 1 ? "company" : "team", phase: (n * 3 + i) * .37 % 1, dir: i % 2 ? -1 : 1, tilt: .42, seed: 11 + n * 7 + i * 3 };
        if (!band.matches(".pilot")) sp.hot = "255,255,255";
        sp.g = B.prep(sp);
        return sp;
      });
      run();
    };
    new ResizeObserver(fit).observe(band);
    document.fonts.ready.then(fit);
    calm.addEventListener("change", run);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(band);
  });

  /* The stage: wait, approved or rejected */
  const stage = $("#stage");
  if (!stage) return; // only the home page has the demo
  const RESULT = {
    approved: { seal: "Approved. The old fact stays in its history.", a: "Yes, to 21 March.", c: "Owner Noah. Approved by Emma.", say: "Approved. ChatGPT now answers 21 March." },
    rejected: { seal: "Rejected. Nothing changed.", a: "No. Still 14 March.", c: "Approved by Emma", say: "Rejected. ChatGPT still answers 14 March." },
  };
  let turn = 0;
  const show = (state) => {
    const r = RESULT[state];
    stage.dataset.state = state;
    $("#choices").classList.toggle("off", !!r);
    $("#sealed").classList.toggle("off", !r);
    $("#sealed svg").style.display = state === "rejected" ? "none" : "";
    if (r) $("#seal-text").textContent = r.seal;
  };
  const answer = (state) => {
    const r = RESULT[state];
    if (r) { $("#ans").textContent = r.a; $("#ans-cite").textContent = r.c; }
    $("#next-in").classList.toggle("off", !r);
    $("#wait").classList.toggle("off", !!r);
    $("#say").textContent = r ? r.say : "";
  };
  const fly = () => {
    const from = $("#new-fact").getBoundingClientRect(), to = $("#wait").getBoundingClientRect();
    const el = document.createElement("p");
    el.className = "fly"; el.textContent = $("#new-fact").textContent; el.setAttribute("aria-hidden", "true");
    document.body.append(el);
    const b = el.getBoundingClientRect();
    const x1 = to.left + to.width / 2 - b.width / 2, y1 = to.top + to.height / 2 - b.height / 2;
    el.style.left = "0"; el.style.top = "0";
    const at = (x, y, s) => `translate(${x}px, ${y}px) scale(${s})`;
    return el.animate([
      { transform: at(from.left, from.top, 1), opacity: 0 },
      { transform: at(from.left, from.top - 14, 1.04), opacity: 1, offset: .22 },
      { transform: at(x1, y1, 1), opacity: 1, offset: .86 },
      { transform: at(x1, y1, .9), opacity: 0 },
    ], { duration: 950, easing: "cubic-bezier(.6, 0, .2, 1)" }).finished.finally(() => el.remove());
  };
  const decide = async (state) => {
    const mine = ++turn;
    show(state);
    $("#again").focus({ preventScroll: true });
    if (state === "approved" && !calm.matches) await fly().catch(() => {});
    if (mine === turn) answer(state);
  };
  $("#approve").addEventListener("click", () => decide("approved"));
  $("#reject").addEventListener("click", () => decide("rejected"));
  $("#again").addEventListener("click", () => { turn++; show("wait"); answer("wait"); $("#approve").focus({ preventScroll: true }); });

  /* Readers: a covered line is also removed for screen readers */
  const TALLY = {
    head: "<b>Emma gets all five.</b> The last one is an AI tool's proposal, waiting for her decision.",
    ai: "<b>Noah's AI tool gets four.</b> It sees what Noah may see, and nobody has approved the last line yet.",
    guest: "<b>Client A gets three.</b> The covered lines are never sent, and nothing tells the client they exist.",
  };
  const lines = [...document.querySelectorAll("#lines li")];
  const read = (who) => {
    lines.forEach((li) => {
      const cut = !li.dataset.see.split(" ").includes(who);
      li.classList.toggle("cut", cut);
      li.querySelectorAll(".ink").forEach((s) => s.setAttribute("aria-hidden", String(cut)));
      $(".sr", li).textContent = cut ? "Not sent to this reader." : "";
    });
    $("#tally").innerHTML = TALLY[who];
  };
  document.querySelectorAll('input[name="reader"]').forEach((i) => {
    i.addEventListener("change", () => read(i.value));
    if (i.checked) read(i.value);
  });
})();
