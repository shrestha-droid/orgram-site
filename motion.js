/* Home page motion: the folding logo, the four scenes and the spheres behind the page.
   The page is complete without this file. The pause button in the frame stops all of it. */
(() => {
  "use strict";
  const root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* Logo: down folds the name into the mark, up brings it back */
  let lastY = scrollY, queued = false;
  addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const y = scrollY;
      if (y < 80) root.classList.remove("folded");
      else if (Math.abs(y - lastY) < 6) return;
      else root.classList.toggle("folded", y > lastY);
      lastY = y;
    });
  }, { passive: true });

  /* Scenes. CSS owns the clock (the bar that fills), so pausing it pauses the show. */
  const view = document.querySelector(".view"), steps = document.querySelector("#steps");
  const fact = document.querySelector("#fact"), sphere = document.querySelector("#mem"), pause = document.querySelector("#motion");
  const HOLD = { 1: [0], 2: [0], 4: [2] };      /* the facts each scene points at on the sphere. Scene 3 keeps the visitor's own. */
  const scene = (n) => {
    view.querySelectorAll("[data-s]").forEach((el) => {
      const on = el.dataset.s === String(n);
      el.classList.toggle("now", on);
      if (el.matches("button")) el.setAttribute("aria-current", String(on));
    });
    sphere.dispatchEvent(new CustomEvent("hold", { detail: HOLD[n] }));
  };
  const auto = (on) => { view.classList.toggle("auto", on); fact.setAttribute("aria-live", on ? "off" : "polite"); };
  steps.hidden = false;
  scene(calm.matches ? 3 : 1);
  auto(!calm.matches);
  steps.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { auto(false); scene(b.dataset.s); } });
  steps.addEventListener("animationend", (e) => { if (e.animationName === "fill") scene(e.target.parentNode.dataset.s % 4 + 1); });
  for (const type of ["pointerdown", "focusin"]) view.querySelector('.panel[data-s="3"]').addEventListener(type, () => auto(false));
  pause.addEventListener("click", () => { if (!root.classList.contains("still") && !calm.matches) auto(true); });
  calm.addEventListener("change", () => auto(!calm.matches));
  new IntersectionObserver(([e]) => view.classList.toggle("live", e.isIntersecting), { rootMargin: "-35% 0px -35% 0px" }).observe(view);

  /* Spheres behind the page: section, centre x and y in % of the section, radius, seed */
  const PLAN = [
    [".hero", 96, 13, 170, 11], [".hero", 3, 27, 105, 24], ["#how", 88, 12, 150, 37], ["section:has(#lines)", -1, 96, 130, 5],
    ["section:has(.shot)", 97, 8, 120, 52], ["#companies", 101, 22, 160, 18], [".faq", 14, 74, 135, 63], [".close", 4, 14, 150, 41], [".close", 97, 34, 110, 9],
  ];
  const draw = window.Orbital?.B, shown = new Set();
  if (!draw) return;
  let ink = "", last = 0, raf = 0;
  const paint = (s, t) => {
    const ctx = s.cv.getContext("2d"), k = s.cv.width / s.size;
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, s.size, s.size);
    draw.drawSphere(ctx, s.sp, t, s.g, ink);
  };
  const moving = () => !calm.matches && !root.classList.contains("still") && !document.hidden && shown.size;
  /* half the screen's rate is plenty for a slow turn */
  const tick = (now) => {
    raf = moving() ? requestAnimationFrame(tick) : 0;
    if (now - last < 30) return;
    last = now; shown.forEach((s) => paint(s, now / 2600));
  };
  const wake = () => { if (!raf && moving()) raf = requestAnimationFrame(tick); };
  const list = PLAN.map(([where, x, y, r, seed]) => {
    const cv = document.createElement("canvas"), small = innerWidth < 700;
    if (small) r = Math.round(r * .62);
    const size = 2 * (r + 12), dpr = Math.min(2, devicePixelRatio || 1);
    cv.className = "drift"; cv.setAttribute("aria-hidden", "true"); cv.width = cv.height = size * dpr;
    cv.style.cssText = `width:${size}px;height:${size}px;left:calc(${x}% - ${size / 2}px);top:calc(${y}% - ${size / 2}px)`;
    const sp = { seed, kind: "space", r, x: size / 2, y: size / 2, tilt: .38, phase: seed / 64, dir: seed % 2 ? 1 : -1 };
    document.querySelector(where)?.append(cv);
    return { cv, size, sp, g: draw.prep(sp) };
  });
  const recolour = () => { ink = getComputedStyle(root).getPropertyValue("--mem-line").trim(); list.forEach((s) => paint(s, 7.3)); };
  recolour();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolour);
  const io = new IntersectionObserver((es) => { es.forEach((e) => { const s = list.find((l) => l.cv === e.target); shown[e.isIntersecting ? "add" : "delete"](s); }); wake(); });
  list.forEach((s) => io.observe(s.cv));
  pause.addEventListener("click", wake);
  calm.addEventListener("change", wake);
  document.addEventListener("visibilitychange", wake);
})();
