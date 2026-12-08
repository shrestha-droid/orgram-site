/* Orgram website: single Loop, Orbital Instrument hero (all 8 names guaranteed)
   & flat orbital demo map, Studio North interactive demo + readers tab,
   scroll-driven Life of a Fact, MCP typing terminal, header surface switcher,
   mobile menu, magnetic buttons. */
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easePress = (t) => t * t * (2 - t * 0.25) / 1.75;

  // ---- Single animation loop per page ----
  const Loop = (() => {
    const tasks = new Set();
    let raf = 0, last = 0;
    const frame = (now) => {
      raf = 0;
      const dt = last ? Math.min(50, now - last) : 16;
      last = now;
      let again = false;
      for (const t of tasks) {
        if (t.on && !document.hidden) again = (t.tick(now, dt) !== false) || again;
      }
      if (again) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
    document.addEventListener("visibilitychange", wake);
    return {
      add(el, tick) {
        const t = { on: false, tick };
        tasks.add(t);
        const io = new IntersectionObserver(([e]) => {
          t.on = e.isIntersecting;
          if (t.on) wake();
        }, { rootMargin: "120px" });
        io.observe(el);
        return { wake, remove() { io.disconnect(); tasks.delete(t); } };
      },
      wake,
    };
  })();
  window.OrgramLoop = Loop;

  const DPR = () => Math.min(2, window.devicePixelRatio || 1);
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)");
  const isReduced = () => REDUCED.matches;

  // ---- Header Night/Vellum switcher + scrolled backing ----
  const siteHead = document.querySelector(".site-head");
  const nightSections = [...document.querySelectorAll('main [data-surface="night"], footer[data-surface="night"]')];
  if (siteHead) {
    const onHeadScroll = () => siteHead.classList.toggle("scrolled", window.scrollY > 8);
    window.addEventListener("scroll", onHeadScroll, { passive: true });
    onHeadScroll();
  }
  if (siteHead && nightSections.length && "IntersectionObserver" in window) {
    const activeNight = new Set();
    const headIO = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) activeNight.add(e.target);
        else activeNight.delete(e.target);
      }
      siteHead.classList.toggle("head-night", activeNight.size > 0);
    }, { rootMargin: "-36px 0px -95% 0px" });
    nightSections.forEach((s) => headIO.observe(s));
  }

  // ---- Mobile menu sheet ----
  const menuBtn = document.getElementById("menu-btn");
  const siteMenu = document.getElementById("site-menu");
  const menuClose = document.getElementById("menu-close");
  if (menuBtn && siteMenu && menuClose) {
    const focusables = () => [...siteMenu.querySelectorAll('a[href], button:not([disabled])')];
    const openMenu = () => {
      siteMenu.classList.add("open");
      siteMenu.setAttribute("aria-hidden", "false");
      menuBtn.setAttribute("aria-expanded", "true");
      document.body.classList.add("menu-open");
      const firstLink = siteMenu.querySelector(".site-menu-nav a");
      if (firstLink) firstLink.focus();
    };
    const closeMenu = (restoreFocus = true) => {
      siteMenu.classList.remove("open");
      siteMenu.setAttribute("aria-hidden", "true");
      menuBtn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("menu-open");
      if (restoreFocus) menuBtn.focus();
    };
    menuBtn.addEventListener("click", openMenu);
    menuClose.addEventListener("click", () => closeMenu(true));
    siteMenu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => closeMenu(false)));
    document.addEventListener("keydown", (e) => {
      if (!siteMenu.classList.contains("open")) return;
      if (e.key === "Escape") { e.preventDefault(); closeMenu(true); return; }
      if (e.key === "Tab") {
        const list = focusables();
        if (!list.length) return;
        const first = list[0], last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  // ---- Magnetic primary buttons (pointer devices only) ----
  if (matchMedia("(pointer: fine)").matches && !isReduced()) {
    const mags = [...document.querySelectorAll(".magnetic")];
    if (mags.length) {
      window.addEventListener("pointermove", (e) => {
        for (const btn of mags) {
          const r = btn.getBoundingClientRect();
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          const dx = e.clientX - cx, dy = e.clientY - cy;
          const edgeDist = Math.hypot(Math.max(0, Math.abs(dx) - r.width / 2), Math.max(0, Math.abs(dy) - r.height / 2));
          if (edgeDist < 80) {
            btn.style.transform = `translate(${clamp(dx * 0.18, -6, 6).toFixed(2)}px, ${clamp(dy * 0.18, -6, 6).toFixed(2)}px)`;
          } else if (btn.style.transform) {
            btn.style.transform = "";
          }
        }
      }, { passive: true });
    }
  }

  // ---- Reveal on scroll ----
  const observeReveal = (selector, ioOpts) => {
    const els = [...document.querySelectorAll(selector)];
    if (!els.length) return;
    if ("IntersectionObserver" in window && !isReduced()) {
      const io = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }
      }, ioOpts);
      els.forEach((el) => io.observe(el));
    } else {
      els.forEach((el) => el.classList.add("in"));
    }
  };
  observeReveal(".rv", { threshold: 0, rootMargin: "0px 0px -8% 0px" });
  observeReveal(".prob-row", { threshold: 0.35 });

  // ---- Shared Studio North data (matches core/seed_demo.py + [R2-10]) ----
  const STUDIO_SPHERES = [
    { id: "sp-client", kind: "team", label: "Client A delivery", code: "T-01", seed: 11, tilt: 0.42, dir: 1, phase: 0.1 },
    { id: "sp-audits", kind: "team", label: "Security audits", code: "T-02", seed: 23, tilt: 0.52, dir: -1, phase: 0.55 },
    { id: "sp-sales", kind: "team", label: "Sales", code: "T-03", seed: 37, tilt: 0.36, dir: 1, phase: 0.8 },
    { id: "sp-handbook", kind: "company", label: "Handbook", code: "C-01", seed: 41, tilt: 0.58, dir: -1, phase: 0.3 },
    { id: "sp-priya", kind: "person", label: "Emma", code: "P-01", seed: 53, tilt: 0.44, dir: 1, phase: 0.2, me: true },
    { id: "sp-meera", kind: "person", label: "Olivia", code: "P-02", seed: 59, tilt: 0.48, dir: -1, phase: 0.4 },
    { id: "sp-arjun", kind: "person", label: "James", code: "P-03", seed: 67, tilt: 0.40, dir: 1, phase: 0.65 },
    { id: "sp-rahul", kind: "person", label: "Noah", code: "P-04", seed: 71, tilt: 0.50, dir: -1, phase: 0.85 },
  ];
  const STUDIO_CONNS = [
    { a: "sp-priya", b: "sp-client" }, { a: "sp-priya", b: "sp-audits" },
    { a: "sp-meera", b: "sp-client" }, { a: "sp-meera", b: "sp-sales" }, { a: "sp-meera", b: "sp-handbook" },
    { a: "sp-arjun", b: "sp-client" }, { a: "sp-arjun", b: "sp-audits" },
    { a: "sp-rahul", b: "sp-client" }, { a: "sp-rahul", b: "sp-sales" },
  ];
  const RAHUL_SPHERES = new Set(["sp-rahul", "sp-client", "sp-sales", "sp-handbook"]);

  const INITIAL_FACTS = [
    { id: "f1", sphere: "sp-client", text: "Client A's launch date is 14 March. Code freeze starts 7 March.", source: "Kickoff call notes, 2 Dec", owner: "Olivia", approver: "Emma", status: "approved", restricted: false, pinned: true },
    { id: "f2", sphere: "sp-client", text: "The checkout redesign is out of scope for phase 1, at Client A's request.", source: "Email from Client A, 28 Nov", owner: "Olivia", approver: "Emma", status: "approved", restricted: false },
    { id: "f3", sphere: "sp-client", text: "Change requests over 3 days of effort need written sign-off from Client A.", source: "Signed SOW v2, section 4.2", owner: "Emma", approver: "Emma", status: "approved", restricted: false },
    { id: "f4", sphere: "sp-client", text: "Staging resets every Sunday at 02:00 IST. Avoid Sunday morning demos.", source: "runbook.md", owner: "Emma", approver: "Emma", status: "approved", restricted: false },
    { id: "f5", sphere: "sp-client", text: "Production credentials live in the team vault, never in this space.", source: "Security policy v3", owner: "Emma", approver: "Emma", status: "approved", restricted: false },
    { id: "f8", sphere: "sp-client", text: "Internal blended cost on this project is 2,100 rupees per hour.", source: "Finance sheet, November", owner: "Emma", approver: "Emma", status: "approved", restricted: true },
    { id: "a1", sphere: "sp-audits", text: "Pen-tests run only from the agreed IP range, 203.0.113.0/28.", source: "Audit plan, revision 2", owner: "James", approver: "Emma", status: "approved", restricted: false },
    { id: "a3", sphere: "sp-audits", text: "Critical findings are shared with the client within 24 hours.", source: "Client security addendum", owner: "James", approver: "Emma", status: "approved", restricted: false },
    { id: "h1", sphere: "sp-handbook", text: "Secrets are never pasted into chats, tickets or Orgram spaces.", source: "Security policy v3", owner: "Emma", approver: "Emma", status: "approved", restricted: false, pinned: true },
    { id: "s1", sphere: "sp-sales", text: "Every proposal over 10 lakh needs a second reviewer before it goes out.", source: "Sales playbook v1", owner: "Olivia", approver: "Olivia", status: "approved", restricted: false },
    { id: "s2", sphere: "sp-sales", text: "Discount ceiling for new clients is 12 percent without owner sign-off.", source: "Pricing memo, Oct", owner: "Olivia", approver: "Olivia", status: "approved", restricted: true },
    { id: "pp1", sphere: "sp-priya", text: "Q2 staffing review with Olivia is every Thursday at 16:00 IST.", source: "Personal notes", owner: "Emma", approver: "Emma", status: "approved", restricted: false },
    { id: "pp2", sphere: "sp-priya", text: "Check Client A milestone 2 sign-off before Friday billing.", source: "Personal notes", owner: "Emma", approver: "Emma", status: "approved", restricted: false },
    { id: "pr1", sphere: "sp-rahul", text: "Noah's weekly status email to Client A goes out each Tuesday by 11:00.", source: "Personal notes", owner: "Noah", approver: "Noah", status: "approved", restricted: false },
    { id: "pr2", sphere: "sp-rahul", text: "Prepare release checklist before Tuesday's Client A sync.", source: "Personal notes", owner: "Noah", approver: "Noah", status: "approved", restricted: false },
    { id: "pa1", sphere: "sp-arjun", text: "Rotate staging SSH keys every 90 days.", source: "Personal notes", owner: "James", approver: "James", status: "approved", restricted: false },
    { id: "pa2", sphere: "sp-arjun", text: "Pen-test report template v4 lives in the audit folder.", source: "Personal notes", owner: "James", approver: "James", status: "approved", restricted: false },
    { id: "pm1", sphere: "sp-meera", text: "Client A renewal call is pencilled for 10 April.", source: "Personal notes", owner: "Olivia", approver: "Olivia", status: "approved", restricted: false },
    { id: "pm2", sphere: "sp-meera", text: "Updated Q1 pricing slide deck is ready for second review.", source: "Personal notes", owner: "Olivia", approver: "Olivia", status: "approved", restricted: false },
    { id: "p1", sphere: "sp-client", text: "Staging resets every Saturday at 23:00 IST.", source: "Slack #client-a-dev, 5 Dec", owner: "Olivia's AI", proposedBy: "ai:meera", approver: null, status: "proposed", restricted: false, replaces: "f4", replacesText: "Staging resets every Sunday at 02:00 IST. Avoid Sunday morning demos." },
  ];

  // ---- Shared dust + box-collision helpers ----
  function seeded(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 0x01000193);
    let a = h >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeDust(seedKey, count) {
    const r = seeded(seedKey);
    return Array.from({ length: count }, () => ({
      u: r(), v: r(), sz: 0.6 + r() * 0.8, baseA: 0.08 + r() * 0.27,
      w: 0.0003 + r() * 0.0008, ph: r() * TAU,
    }));
  }

  function drawDust(ctx, dust, w, h, now, alphaScale) {
    const n = w < 700 ? Math.min(180, dust.length) : dust.length;
    ctx.fillStyle = "#F4EFE6";
    for (let i = 0; i < n; i++) {
      const d = dust[i];
      const tw = isReduced() ? 1 : (0.75 + 0.25 * Math.sin(now * d.w + d.ph));
      ctx.globalAlpha = d.baseA * tw * alphaScale;
      ctx.fillRect(d.u * w, d.v * h, d.sz, d.sz);
    }
    ctx.globalAlpha = 1;
  }

  const boxesOverlap = (a, b, pad = 3) => !(a[2] + pad < b[0] || a[0] - pad > b[2] || a[3] + pad < b[1] || a[1] - pad > b[3]);
  const boxHitsCircle = (box, cx, cy, r) => {
    const nx = clamp(cx, box[0], box[2]);
    const ny = clamp(cy, box[1], box[3]);
    return Math.hypot(cx - nx, cy - ny) < r;
  };
  const rectOverlapArea = (a, b) => {
    const ox = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
    const oy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    return ox * oy;
  };

  function sideOrder(pref) {
    const out = [];
    for (const s of [pref, "t", "b", "l", "r"]) if (s && !out.includes(s)) out.push(s);
    return out;
  }

  // ---- Hero: Orbital Instrument spheres + Person markers (ALL 8 names guaranteed) ----
  const heroSection = document.querySelector(".hero");
  const heroCanvas = document.getElementById("hero-galaxy");
  const heroSealCanvas = document.getElementById("hero-seal");
  if (heroSection && heroCanvas && window.Orbital) {
    const Orb = window.Orbital;
    const ctx = heroCanvas.getContext("2d");
    const heroCard = document.getElementById("hero-card");
    const heroText = document.getElementById("hero-text");
    const sealSlot = document.getElementById("hero-seal-slot");
    const sealRing = document.getElementById("hero-seal-ring");

    const HERO_SPHERES = [
      { id: "sp-client", name: "Client A delivery", kind: "team", code: "T-01", meta: "TEAM", seed: 11, tilt: 0.42, dir: 1, phase: 0.1, u: 0.52, v: 0.34, rf: 0.17, z: 0, prefSide: "t", mob: { u: 0.50, v: 0.48, rf: 0.17, prefSide: "t" } },
      { id: "sp-audits", name: "Security audits", kind: "team", code: "T-02", meta: "TEAM", seed: 23, tilt: 0.52, dir: -1, phase: 0.55, u: 0.90, v: 0.12, rf: 0.09, z: -0.6, prefSide: "b", mob: { u: 0.85, v: 0.24, rf: 0.085, prefSide: "t" } },
      { id: "sp-sales", name: "Sales", kind: "team", code: "T-03", meta: "TEAM", seed: 37, tilt: 0.36, dir: 1, phase: 0.8, u: 0.08, v: 0.90, rf: 0.085, z: 0.5, prefSide: "t", mob: { u: 0.15, v: 0.76, rf: 0.09, prefSide: "b" } },
      { id: "sp-handbook", name: "Handbook", kind: "company", code: "C-01", meta: "COMPANY", seed: 41, tilt: 0.58, dir: -1, phase: 0.3, u: 0.12, v: 0.06, rf: 0.075, z: -0.4, prefSide: "b", mob: { u: 0.15, v: 0.22, rf: 0.075, prefSide: "t" } },
    ].map((s, idx) => ({ ...s, idx, side: s.prefSide, bx: 0, by: 0, br: 40, x: 0, y: 0, r: 40, vis: true, alpha: 1, g: null }));

    const HERO_PEOPLE = [
      { id: "sp-priya", name: "Emma", kind: "person", code: "P-01", links: ["sp-client", "sp-audits"], u: 0.10, v: 0.45, z: 0.7, prefSide: "b", mob: { u: 0.27, v: 0.52, prefSide: "b" } },
      { id: "sp-meera", name: "Olivia", kind: "person", code: "P-02", links: ["sp-client", "sp-sales", "sp-handbook"], u: 0.55, v: 0.02, z: -0.8, prefSide: "b", mob: { u: 0.62, v: 0.12, prefSide: "t" } },
      { id: "sp-arjun", name: "James", kind: "person", code: "P-03", links: ["sp-client", "sp-audits"], u: 0.92, v: 0.44, z: 0.3, prefSide: "b", mob: { u: 0.80, v: 0.66, prefSide: "b" } },
      { id: "sp-rahul", name: "Noah", kind: "person", code: "P-04", links: ["sp-client", "sp-sales"], u: 0.26, v: 0.74, z: 0.9, prefSide: "b", mob: { u: 0.45, v: 0.88, prefSide: "b" } },
    ].map((p, idx) => ({ ...p, idx: idx + 4, side: p.prefSide, meta: `${p.links.length} SPACES`, bx: 0, by: 0, x: 0, y: 0, r: 5, vis: true, alpha: 1 }));

    const spById = new Map(HERO_SPHERES.map((s) => [s.id, s]));
    const prepCache = new Map();
    const dust = makeDust("hero-dust", 420);

    let W = 0, H = 0, isDesktop = true;
    let tiltX = 0, tiltY = 0, tgtTiltX = 0, tgtTiltY = 0;
    let startTime = 0, started = false;
    let textAvoid = null, cardAvoid = null;
    const cardJoin = { x: 0, y: 0, valid: false };

    function evalLabelBox(node, side, compact) {
      const prev = node.side;
      node.side = side;
      const b = compact ? Orb.compactLabelBox(ctx, node, W) : Orb.labelBox(ctx, node, W);
      node.side = prev;
      return b;
    }

    function isLabelClear(b, placed, compact, spheres, ignoreSelf) {
      const m = 6;
      if (b[0] < m || b[1] < m || b[2] > W - m || b[3] > H - m) return false;
      if (textAvoid && boxesOverlap(b, textAvoid, 10)) return false;
      if (cardAvoid && boxesOverlap(b, cardAvoid, 6)) return false;
      for (const p of placed) if (boxesOverlap(b, p, 3)) return false;
      const spPad = compact ? 5 : 9;
      for (const s of spheres) {
        if (s === ignoreSelf) continue;
        if (boxHitsCircle(b, s.x, s.y, s.r + spPad)) return false;
      }
      return true;
    }

    function findFreeSide(node, placed, compact, spheres) {
      const pref = isDesktop ? node.prefSide : node.mob.prefSide;
      for (const side of sideOrder(pref)) {
        const b = evalLabelBox(node, side, compact);
        if (isLabelClear(b, placed, compact, spheres, node)) return { side, box: b };
      }
      return null;
    }

    function layoutHero() {
      const wrap = heroCanvas.parentElement;
      if (!wrap) return;
      W = wrap.clientWidth; H = wrap.clientHeight;
      if (!W || !H) return;
      const dpr = DPR();
      heroCanvas.width = Math.round(W * dpr);
      heroCanvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      isDesktop = window.innerWidth >= 1000;
      const compact = W < 1000;
      const canvasRect = heroCanvas.getBoundingClientRect();
      let stageX0 = 10, stageX1 = W - 10, stageY0 = 10, stageY1 = H - 10;

      if (isDesktop) {
        const gut = clamp(window.innerWidth * 0.04, 20, 56);
        const tr = heroText ? heroText.getBoundingClientRect() : null;
        const textRight = tr ? (tr.right - canvasRect.left) : W * 0.46;
        textAvoid = tr ? [tr.left - canvasRect.left, tr.top - canvasRect.top, textRight, tr.bottom - canvasRect.top] : null;
        const cr = heroCard ? heroCard.getBoundingClientRect() : null;
        cardAvoid = cr ? [cr.left - canvasRect.left, cr.top - canvasRect.top - 26, cr.right - canvasRect.left + 20, cr.bottom - canvasRect.top] : null;

        const x0 = Math.max(0.5 * W, textRight + 40);
        const x1 = W - gut;
        const y0 = 0.12 * H;
        const y1 = 0.88 * H;
        stageX0 = x0; stageX1 = x1; stageY0 = 80; stageY1 = H - 16;
        const Sw = Math.max(120, x1 - x0);
        const Sh = Math.max(160, y1 - y0);

        let scale = 1;
        for (let iter = 0; iter < 6; iter++) {
          for (const s of HERO_SPHERES) {
            s.br = s.rf * Sh * scale;
            s.bx = clamp(x0 + s.u * Sw, x0 + s.br + 12, x1 - s.br - 12);
            s.by = clamp(y0 + s.v * Sh, Math.max(88, y0) + s.br + 12, y1 - s.br - 24);
          }
          let conflict = false;
          for (const s of HERO_SPHERES) {
            if (s.bx - s.br - 10 < textRight + 24) { conflict = true; break; }
          }
          if (!conflict) {
            for (let i = 0; i < HERO_SPHERES.length; i++) {
              for (let j = i + 1; j < HERO_SPHERES.length; j++) {
                const a = HERO_SPHERES[i], b = HERO_SPHERES[j];
                if (Math.hypot(a.bx - b.bx, a.by - b.by) < (a.br + b.br) * 0.85) { conflict = true; break; }
              }
              if (conflict) break;
            }
          }
          if (!conflict) break;
          scale *= 0.9;
        }
        for (const p of HERO_PEOPLE) {
          p.bx = clamp(x0 + p.u * Sw, x0 + 18, x1 - 18);
          p.by = clamp(y0 + p.v * Sh, 88, y1 - 18);
        }
        if (cr) {
          cardJoin.x = cr.right - canvasRect.left - 40;
          cardJoin.y = cr.top - canvasRect.top;
          cardJoin.valid = true;
        }
      } else {
        textAvoid = null;
        cardAvoid = null;
        cardJoin.valid = false;
        const pad = 12;
        stageX0 = pad; stageX1 = W - pad; stageY0 = pad; stageY1 = H - pad;
        for (const s of HERO_SPHERES) {
          s.br = s.mob.rf * H;
          s.bx = clamp(s.mob.u * W, s.br + pad, W - s.br - pad);
          s.by = clamp(s.mob.v * H, s.br + pad, H - s.br - pad);
        }
        for (const p of HERO_PEOPLE) {
          p.bx = clamp(p.mob.u * W, pad + 6, W - pad - 6);
          p.by = clamp(p.mob.v * H, pad + 6, H - pad - 6);
        }
      }

      // Sync temporary x/y/r for label + node-nudge solver
      for (const s of HERO_SPHERES) { s.x = s.bx; s.y = s.by; s.r = s.br; }
      for (const p of HERO_PEOPLE) { p.x = p.bx; p.y = p.by; p.r = 5; }

      // Place all 8 labels; if a node has no free side, move the node until it does
      const placed = [];
      const allNodes = [...HERO_SPHERES, ...HERO_PEOPLE];
      const radii = [14, 28, 42, 58, 76, 96, 120, 150];
      for (const node of allNodes) {
        let found = findFreeSide(node, placed, compact, HERO_SPHERES);
        if (!found) {
          const origX = node.bx, origY = node.by;
          const isSp = node.kind !== "person";
          const padN = isSp ? node.br + 10 : 14;
          outer: for (const dist of radii) {
            for (let ai = 0; ai < 16; ai++) {
              const ang = (ai / 16) * TAU;
              const cx = clamp(origX + Math.cos(ang) * dist, stageX0 + padN, stageX1 - padN);
              const cy = clamp(origY + Math.sin(ang) * dist, stageY0 + padN, stageY1 - padN);
              if (textAvoid && cx - padN < textAvoid[2] + (isSp ? 24 : 14)) continue;
              if (cardAvoid && boxHitsCircle(cardAvoid, cx, cy, padN)) continue;
              let nodeBlocked = false;
              for (const other of HERO_SPHERES) {
                if (other === node) continue;
                const minD = isSp ? (node.br + other.br + 10) : (other.br + 18);
                if (Math.hypot(cx - other.x, cy - other.y) < minD) { nodeBlocked = true; break; }
              }
              if (!nodeBlocked && !isSp) {
                for (const otherP of HERO_PEOPLE) {
                  if (otherP === node) continue;
                  if (Math.hypot(cx - otherP.x, cy - otherP.y) < 22) { nodeBlocked = true; break; }
                }
              }
              if (nodeBlocked) continue;
              node.x = cx; node.y = cy;
              found = findFreeSide(node, placed, compact, HERO_SPHERES);
              if (found) { node.bx = cx; node.by = cy; break outer; }
            }
          }
          if (!found) { node.x = origX; node.y = origY; }
        }
        if (found) {
          node.side = found.side;
          placed.push(found.box);
        } else {
          node.side = isDesktop ? node.prefSide : node.mob.prefSide;
          placed.push(evalLabelBox(node, node.side, compact));
        }
      }

      // Call B.prep ONLY on resize (never per frame)
      for (const s of HERO_SPHERES) {
        s.r = s.br;
        const key = s.id + "|" + Math.round(s.r / 3);
        if (!prepCache.has(key)) prepCache.set(key, Orb.B.prep(s));
        s.g = prepCache.get(key);
      }
    }

    const ro = "ResizeObserver" in window ? new ResizeObserver(layoutHero) : null;
    if (ro) ro.observe(heroCanvas.parentElement);
    window.addEventListener("resize", layoutHero);

    if (matchMedia("(pointer: fine)").matches && !isReduced()) {
      heroSection.addEventListener("pointermove", (e) => {
        const r = heroSection.getBoundingClientRect();
        tgtTiltX = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1) * (3 * Math.PI / 180);
        tgtTiltY = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1) * (3 * Math.PI / 180);
      }, { passive: true });
    }

    if (heroSealCanvas && window.Seal) {
      window.Seal.mount(heroSealCanvas, { light: "pointer", loop: Loop });
    }

    const startHero = () => {
      if (started) return;
      started = true;
      startTime = performance.now();
      layoutHero();

      const rows = [...heroSection.querySelectorAll(".asm-row")].sort((a, b) => (+a.dataset.asm) - (+b.dataset.asm));
      const seals = [...heroSection.querySelectorAll(".asm-seal")];

      if (isReduced()) {
        heroSection.classList.add("hero-ready");
        rows.forEach((el) => el.classList.add("on"));
        seals.forEach((el) => el.classList.add("on"));
        if (sealSlot) sealSlot.classList.add("landed");
        return;
      }

      setTimeout(() => heroSection.classList.add("hero-ready"), 120);
      rows.forEach((el, i) => setTimeout(() => el.classList.add("on"), 1300 + i * 240));
      setTimeout(() => { if (sealSlot) sealSlot.classList.add("landed"); }, 2300);
      setTimeout(() => {
        heroSection.classList.add("hero-dipped");
        if (heroCard) {
          heroCard.classList.add("card-dip");
          setTimeout(() => heroCard.classList.remove("card-dip"), 180);
        }
        if (sealRing) sealRing.classList.add("pop");
        seals.forEach((el) => el.classList.add("on"));
      }, 2720);
    };

    const fontsWait = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsWait.then(() => { startHero(); Loop.wake(); });

    Loop.add(heroCanvas, (now) => {
      if (!W || !H) layoutHero();
      if (!W || !H) return false;

      const reduced = isReduced();
      const compact = W < 1000;
      const t = reduced ? Orb.STILL_T : now / 1000;
      const elapsed = started ? (now - startTime) : 0;
      const dustAlpha = reduced ? 1 : invLerp(0, 1200, elapsed);

      const dpr = DPR();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      drawDust(ctx, dust, W, H, now, dustAlpha);

      if (!reduced) {
        tiltX += (tgtTiltX - tiltX) * 0.08;
        tiltY += (tgtTiltY - tiltY) * 0.08;
      }
      const swayYaw = reduced ? 0 : (8 * Math.PI / 180) * Math.sin((TAU * now) / 24000) + tiltX;
      const swayPitch = reduced ? 0 : tiltY;

      for (const s of HERO_SPHERES) {
        const st = reduced ? 1 : easeOut(invLerp(s.idx * 90, s.idx * 90 + 1100, elapsed));
        s.alpha = st;
        s.r = s.br * lerp(0.6, 1, st);
        s.x = s.bx + (isDesktop ? s.z * Math.sin(swayYaw) * 60 : 0);
        s.y = s.by + (isDesktop ? s.z * Math.sin(swayPitch) * 30 : 0);
        s.vis = s.alpha > 0.02;
      }
      for (const p of HERO_PEOPLE) {
        const st = reduced ? 1 : easeOut(invLerp(p.idx * 90, p.idx * 90 + 1100, elapsed));
        p.alpha = st;
        p.x = p.bx + (isDesktop ? p.z * Math.sin(swayYaw) * 60 : 0);
        p.y = p.by + (isDesktop ? p.z * Math.sin(swayPitch) * 30 : 0);
        p.vis = p.alpha > 0.02;
      }

      // Links from people to spaces
      const linkAlpha = reduced ? 1 : easeIO(invLerp(900, 1800, elapsed));
      const travelT = reduced ? 2 : invLerp(3300, 4200, elapsed);
      HERO_PEOPLE.forEach((p, pi) => {
        p.links.forEach((id, li) => {
          const sp = spById.get(id);
          if (!sp || !p.vis || !sp.vis) return;
          const L = Orb.makeLink(p, sp, pi, li, 10, sp.r + 3);
          if (!L) return;
          ctx.save();
          ctx.globalAlpha = Math.min(p.alpha, sp.alpha) * linkAlpha;
          Orb.B.drawLink(ctx, L, t);
          if (!reduced && travelT > 0 && travelT < 1 && id === "sp-client") {
            const u = 1 - easeIO(travelT), v = 1 - u;
            const px = v * v * L.sx + 2 * v * u * L.cx + u * u * L.ex;
            const py = v * v * L.sy + 2 * v * u * L.cy + u * u * L.ey;
            ctx.fillStyle = "#FF4A5C";
            ctx.shadowBlur = 12;
            ctx.shadowColor = "rgba(255,74,92,.85)";
            ctx.beginPath();
            ctx.arc(px, py, 3.8, 0, TAU);
            ctx.fill();
          }
          ctx.restore();
        });
      });

      // Joining line from Client A delivery to hero card
      const clientS = spById.get("sp-client");
      const joinFrac = reduced ? 1 : easeOut(invLerp(2800, 3300, elapsed));
      if (isDesktop && cardJoin.valid && clientS && joinFrac > 0) {
        const sx = clientS.x, sy = clientS.y + clientS.r + 9;
        ctx.save();
        ctx.strokeStyle = "rgba(200,16,46,.8)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(lerp(sx, cardJoin.x, joinFrac), lerp(sy, cardJoin.y, joinFrac));
        ctx.stroke();
        ctx.restore();
      }

      // Draw orbital spheres back-to-front
      const spOrder = [...HERO_SPHERES].sort((a, b) => a.z - b.z);
      for (const s of spOrder) {
        if (!s.vis || !s.g) continue;
        ctx.save();
        ctx.globalAlpha = s.alpha;
        Orb.B.drawSphere(ctx, s, t, s.g);
        ctx.restore();
      }

      // Draw person markers
      for (const p of HERO_PEOPLE) {
        if (!p.vis) continue;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        Orb.B.drawPerson(ctx, p, t);
        ctx.restore();
      }

      // Draw ALL 8 labels (never hide a name; pick first clear side, else minimum-overlap side)
      const placed = [];
      const allLabels = [...HERO_SPHERES, ...HERO_PEOPLE];
      for (const n of allLabels) {
        if (!n.vis) continue;
        let chosenSide = n.side, chosenBox = null;
        let bestScore = Infinity;
        for (const side of sideOrder(n.side)) {
          const b = evalLabelBox(n, side, compact);
          if (isLabelClear(b, placed, compact, HERO_SPHERES, n)) {
            chosenSide = side;
            chosenBox = b;
            break;
          }
          let score = 0;
          if (b[0] < 4) score += (4 - b[0]) * 50;
          if (b[1] < 4) score += (4 - b[1]) * 50;
          if (b[2] > W - 4) score += (b[2] - (W - 4)) * 50;
          if (b[3] > H - 4) score += (b[3] - (H - 4)) * 50;
          if (textAvoid) score += rectOverlapArea(b, textAvoid) * 4;
          if (cardAvoid) score += rectOverlapArea(b, cardAvoid) * 4;
          for (const p of placed) score += rectOverlapArea(b, p) * 6;
          for (const s of HERO_SPHERES) {
            if (s !== n && boxHitsCircle(b, s.x, s.y, s.r + 6)) score += 600;
          }
          if (score < bestScore) { bestScore = score; chosenSide = side; chosenBox = b; }
        }
        n.side = chosenSide;
        placed.push(chosenBox);
        ctx.save();
        ctx.globalAlpha = n.alpha;
        if (compact) Orb.drawCompactLabel(ctx, n, W);
        else Orb.B.drawLabel(ctx, n, t, W);
        ctx.restore();
      }

      return !reduced;
    });
  }

  // ---- Demo Tabs + Readers Tab (FLIP) ----
  const tabBtns = [...document.querySelectorAll('.demo-tab[role="tab"]')];
  const tabInk = document.getElementById("tab-ink");
  function moveTabInk(btn) {
    if (!tabInk || !btn) return;
    tabInk.style.transform = `translateX(${btn.offsetLeft}px) scaleX(${btn.offsetWidth / 100})`;
  }
  if (tabBtns.length) {
    const selectTab = (btn) => {
      tabBtns.forEach((b) => {
        const on = b === btn;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(b.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      moveTabInk(btn);
      Loop.wake();
    };
    tabBtns.forEach((btn, idx) => {
      btn.addEventListener("click", () => selectTab(btn));
      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const next = tabBtns[(idx + (e.key === "ArrowRight" ? 1 : -1) + tabBtns.length) % tabBtns.length];
          selectTab(next);
          next.focus();
        }
      });
    });
    window.addEventListener("resize", () => moveTabInk(tabBtns.find((b) => b.getAttribute("aria-selected") === "true")));
    moveTabInk(tabBtns[0]);
  }

  const vList = document.getElementById("v-list");
  if (vList) {
    const vCount = document.getElementById("v-count");
    const vNote = document.getElementById("v-note");
    const items = [...vList.children].map((li) => ({ id: li.dataset.id, see: li.dataset.see.split(" "), html: li.innerHTML }));
    const notes = {
      head: "Sees approved facts in their spaces and the proposals waiting for their approval.",
      guest: "Sees every approved, non-restricted fact in Client A delivery. Read-only, expires in 14 days.",
      ai: "Sees exactly what Noah sees (including restricted team facts), approved facts only. Never proposals.",
    };
    const names = { head: "Emma", guest: "The client guest", ai: "The AI assistant" };

    function renderReaders(who) {
      const first = new Map();
      if (!isReduced()) [...vList.children].forEach((el) => first.set(el.dataset.id, el.getBoundingClientRect().top));
      let shown = 0;
      const frag = document.createDocumentFragment();
      for (const f of items) {
        const li = document.createElement("li");
        li.dataset.id = f.id;
        if (f.see.includes(who)) {
          li.className = "a-item";
          li.innerHTML = f.html;
          shown++;
        } else {
          li.className = "a-item withheld";
          li.innerHTML = '<span><svg aria-hidden="true"><use href="#i-lock"/></svg>Not returned. ' + names[who] + " is not told it exists.</span>";
        }
        frag.appendChild(li);
      }
      vList.replaceChildren(frag);
      vCount.innerHTML = "Returned <b>" + shown + "</b> of " + items.length + " facts";
      vNote.textContent = notes[who];

      if (!isReduced()) {
        [...vList.children].forEach((el) => {
          const oldTop = first.get(el.dataset.id);
          if (oldTop == null) return;
          const dy = oldTop - el.getBoundingClientRect().top;
          el.style.transition = "none";
          el.style.transform = dy ? `translateY(${dy}px)` : "none";
          el.style.opacity = el.classList.contains("withheld") ? "0.45" : "0.65";
        });
        vList.offsetHeight;
        [...vList.children].forEach((el) => {
          el.style.transition = "transform 360ms cubic-bezier(.65,0,.35,1), opacity 280ms ease";
          el.style.transform = "none";
          el.style.opacity = "1";
        });
      }
    }
    document.querySelectorAll('input[name="viewer"]').forEach((r) => {
      r.addEventListener("change", () => renderReaders(r.value));
    });
  }

  // ---- Demo Map: Fixed flat orbital layout (no 3D camera, no drag, no wheel trap) ----
  function createDemoGalaxy(canvas, opts) {
    const Orb = window.Orbital;
    const ctx = canvas.getContext("2d");
    const dust = makeDust("demo-dust", 240);
    const prepCache = new Map();

    const st = {
      w: 0, h: 0, sph: [], byS: new Map(), me: null, at: null,
      nodes: [], byId: new Map(), conns: [],
      anim: null, hover: null, hoverS: null,
      pointerOver: false, orbitT: isReduced() ? Orb.STILL_T : 0,
      drawn: [], lb: [], sel: null, hits: null, approveFly: null,
    };

    function prepDemoSphere(s, targetR) {
      const rUse = Math.max(12, targetR || s.r || 48);
      const key = s.id + "|" + Math.round(rUse / 3);
      if (!prepCache.has(key)) {
        const g = Orb.B.prep({ seed: s.seed, kind: s.kind === "person" ? "company" : s.kind, r: rUse });
        g.rings.forEach((ring) => { ring.sats = []; });
        prepCache.set(key, g);
      }
      s.g = prepCache.get(key);
    }

    function computeTargets(centerId) {
      const cx = st.w * 0.5, cy = st.h * 0.5;
      const rCenter = Math.min(0.20 * st.h, 0.19 * st.w);
      const rOuter = st.w < 500 ? 15 : 22;
      const rx = 0.40 * st.w, ry = 0.36 * st.h;
      const others = st.sph.filter((s) => s.id !== centerId);
      const targets = new Map();
      for (const s of st.sph) {
        if (s.id === centerId) {
          targets.set(s.id, { x: cx, y: cy, r: rCenter });
        }
      }
      others.forEach((s, i) => {
        const a = -Math.PI / 2 + (i * TAU) / Math.max(1, others.length);
        targets.set(s.id, { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, r: rOuter });
      });
      return targets;
    }

    function applyTargets(animate) {
      if (!st.w || !st.h || !st.sph.length) return;
      const targets = computeTargets(st.at);
      for (const s of st.sph) {
        const tg = targets.get(s.id);
        if (!tg) continue;
        prepDemoSphere(s, tg.r);
      }
      if (!animate || isReduced()) {
        st.anim = null;
        for (const s of st.sph) {
          const tg = targets.get(s.id);
          if (tg) { s.x = tg.x; s.y = tg.y; s.r = tg.r; }
        }
      } else {
        const from = new Map();
        for (const s of st.sph) from.set(s.id, { x: s.x, y: s.y, r: s.r });
        st.anim = { t0: performance.now(), dur: 900, from, to: targets };
      }
      Loop.wake();
    }

    function setData(spheres, conns, facts, startId) {
      const prevPos = new Map(st.sph.map((s) => [s.id, { x: s.x, y: s.y, r: s.r }]));
      st.sph = spheres.map((s) => {
        const p = prevPos.get(s.id);
        return { ...s, name: s.label, nodes: [], x: p ? p.x : st.w * 0.5, y: p ? p.y : st.h * 0.5, r: p ? p.r : 22, side: "b", g: null };
      });
      st.byS = new Map(st.sph.map((s) => [s.id, s]));
      st.me = st.sph.find((s) => s.me) || st.sph[0] || null;
      st.nodes = [];
      st.byId = new Map();
      for (const f of facts) {
        const sp = st.byS.get(f.sphere);
        if (!sp) continue;
        const n = { ...f, sp, sx: 0, sy: 0, ringIdx: 0, satPh: 0, satSp: 0.4 };
        sp.nodes.push(n);
        st.nodes.push(n);
        st.byId.set(n.id, n);
      }
      for (const s of st.sph) {
        s.meta = `${s.kind.toUpperCase()} · ${s.nodes.length} FACT${s.nodes.length === 1 ? "" : "S"}`;
        prepDemoSphere(s, s.r);
        const nr = s.g.rings.length;
        const perRing = Array(nr).fill(0);
        s.nodes.forEach((_, i) => { perRing[i % nr]++; });
        const slot = Array(nr).fill(0);
        s.nodes.forEach((n, i) => {
          const ri = i % nr;
          const r = seeded(n.id);
          n.ringIdx = ri;
          n.satPh = (slot[ri]++ / Math.max(1, perRing[ri])) * TAU + r() * 0.35;
          n.satSp = (0.35 + r() * 0.45) * (ri % 2 ? -1 : 1);
        });
      }
      st.conns = conns.map((c) => [st.byS.get(c.a), st.byS.get(c.b)]).filter(([a, b]) => a && b);
      st.at = (startId && st.byS.has(startId)) ? startId : (st.at && st.byS.has(st.at) ? st.at : st.me?.id);
      applyTargets(false);
    }

    function travel(id) {
      if (!st.byS.has(id)) return;
      if (st.at === id) return;
      st.at = id;
      opts.onAt?.(id);
      applyTargets(true);
    }

    function focusFact(id) {
      const n = st.byId.get(id);
      if (!n) return;
      st.sel = id;
      if (n.sp.id !== st.at) travel(n.sp.id);
      else Loop.wake();
    }

    function triggerApproveFly(sphereId) {
      if (isReduced()) return;
      st.approveFly = { sphereId, t0: performance.now(), dur: 900 };
      Loop.wake();
    }

    function draw(now) {
      if (!st.w || !st.h) return;
      const dpr = DPR();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, st.w, st.h);
      st.drawn = [];
      st.lb = [];
      if (!st.sph.length) return;

      const t = isReduced() ? Orb.STILL_T : st.orbitT;
      drawDust(ctx, dust, st.w, st.h, now, 0.85);

      // Links between connected spaces
      st.conns.forEach(([a, b], idx) => {
        const L = Orb.makeLink(a, b, idx, 0, a.r + 3, b.r + 3);
        if (!L) return;
        ctx.save();
        ctx.globalAlpha = (a.id === st.at || b.id === st.at) ? 0.95 : 0.35;
        Orb.B.drawLink(ctx, L, t);
        ctx.restore();
      });

      // Draw outer spheres first, then centre sphere on top
      const outers = st.sph.filter((s) => s.id !== st.at);
      const center = st.byS.get(st.at);

      for (const s of outers) {
        if (!s.g) continue;
        ctx.save();
        ctx.globalAlpha = s.id === st.hoverS ? 1 : 0.88;
        Orb.B.drawSphere(ctx, s, t, s.g);
        ctx.restore();
      }

      if (center && center.g) {
        ctx.save();
        Orb.B.drawSphere(ctx, center, t, center.g);

        // Only the centre sphere shows fact satellites (clickable, 16px hit area)
        for (const n of center.nodes) {
          const ring = center.g.rings[n.ringIdx % center.g.rings.length];
          const [X, Y, Z] = Orb.B.ringPt(center, ring, n.satPh + t * n.satSp, t);
          const front = Z > 0;
          const isSel = n.id === st.sel;
          const isHover = n.id === st.hover;
          const hit = st.hits && st.hits.has(n.id);
          const dim = st.hits && !hit ? 0.22 : 1;
          n.sx = X; n.sy = Y;
          ctx.globalAlpha = dim;

          if (hit) {
            ctx.strokeStyle = Orb.rgba(Orb.EMB, 0.7);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(X, Y, 6.5, 0, TAU);
            ctx.stroke();
          }

          if (n.status === "proposed") {
            ctx.strokeStyle = isSel ? Orb.rgba(Orb.SCAR, 1) : Orb.rgba(Orb.MOON, front ? 0.95 : 0.45);
            ctx.lineWidth = 1.2;
            ctx.setLineDash([2, 2]);
            ctx.strokeRect(Math.round(X) - 2.5, Math.round(Y) - 2.5, 5, 5);
            ctx.setLineDash([]);
            if (isSel) {
              ctx.strokeStyle = Orb.rgba(Orb.SCAR, 0.85);
              ctx.lineWidth = 1;
              ctx.strokeRect(Math.round(X) - 5.5, Math.round(Y) - 5.5, 11, 11);
            }
          } else {
            const sz = front ? 3 : 2;
            ctx.fillStyle = isSel ? Orb.rgba(Orb.SCAR, front ? 1 : 0.55) : Orb.rgba(Orb.MOON, front ? 0.95 : 0.3);
            ctx.fillRect(Math.round(X - sz / 2), Math.round(Y - sz / 2), sz, sz);
            if (isSel) {
              ctx.strokeStyle = Orb.rgba(Orb.SCAR, 0.85);
              ctx.lineWidth = 1;
              ctx.strokeRect(Math.round(X) - 3.5, Math.round(Y) - 3.5, 7, 7);
            }
          }

          if (isHover && !isSel) {
            ctx.strokeStyle = Orb.rgba(Orb.MOON, 0.85);
            ctx.lineWidth = 1;
            ctx.strokeRect(Math.round(X) - 4.5, Math.round(Y) - 4.5, 9, 9);
          }
          st.drawn.push(n);
        }
        ctx.restore();
      }

      // Approve fly-in dot into Client A delivery (900ms)
      if (st.approveFly) {
        const k = (now - st.approveFly.t0) / st.approveFly.dur;
        const sp = st.byS.get(st.approveFly.sphereId);
        if (k >= 1 || !sp) {
          st.approveFly = null;
        } else {
          const e = easeIO(k);
          const x0 = sp.x + sp.r * 1.15, y0 = sp.y - sp.r * 0.85;
          const x1 = sp.x + sp.r * 0.15, y1 = sp.y - sp.r * 0.1;
          const cx = (x0 + x1) * 0.5, cy = Math.min(y0, y1) - 36;
          const v = 1 - e;
          const px = v * v * x0 + 2 * v * e * cx + e * e * x1;
          const py = v * v * y0 + 2 * v * e * cy + e * e * y1;
          ctx.save();
          ctx.fillStyle = "#FF4A5C";
          ctx.shadowBlur = 12; ctx.shadowColor = "rgba(255,74,92,.85)";
          ctx.beginPath(); ctx.arc(px, py, 4, 0, TAU); ctx.fill();
          if (k > 0.72) {
            const rf = invLerp(0.72, 1, k);
            ctx.strokeStyle = "#FF4A5C"; ctx.lineWidth = 1.5; ctx.globalAlpha = 1 - rf;
            ctx.beginPath(); ctx.arc(x1, y1, 4 + rf * 18, 0, TAU); ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Outer labels: compact label under each outer sphere
      for (const s of outers) {
        s.side = "b";
        const b = Orb.compactLabelBox(ctx, s, st.w);
        Orb.drawCompactLabel(ctx, s, st.w);
        st.lb.push({ id: s.id, b });
      }

      // Centre label: below centre sphere (compact on narrow canvas, full if space allows)
      if (center) {
        center.side = "b";
        const useCompact = st.w < 540 || Orb.labelBox(ctx, center, st.w)[3] > st.h - 6;
        const b = useCompact ? Orb.compactLabelBox(ctx, center, st.w) : Orb.labelBox(ctx, center, st.w);
        if (useCompact) Orb.drawCompactLabel(ctx, center, st.w);
        else Orb.B.drawLabel(ctx, center, t, st.w);
        st.lb.push({ id: center.id, b });
      }
      ctx.globalAlpha = 1;
    }

    function resize() {
      const box = canvas.parentElement;
      if (!box) return;
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      st.w = w; st.h = h;
      const dpr = DPR();
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      applyTargets(false);
      draw(performance.now());
    }
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas.parentElement);
    window.addEventListener("resize", resize);

    Loop.add(canvas, (now, dt) => {
      if (!st.w || !st.h) resize();
      if (!st.w || !st.h) return false;
      const dts = dt / 1000;
      if (!isReduced() && !st.pointerOver) {
        st.orbitT += dts;
      }
      if (st.anim) {
        const k = clamp((now - st.anim.t0) / st.anim.dur, 0, 1);
        const e = easeIO(k);
        for (const s of st.sph) {
          const f = st.anim.from.get(s.id), tg = st.anim.to.get(s.id);
          if (f && tg) {
            s.x = lerp(f.x, tg.x, e);
            s.y = lerp(f.y, tg.y, e);
            s.r = lerp(f.r, tg.r, e);
          }
        }
        if (k >= 1) st.anim = null;
      }
      draw(now);
      return (!isReduced() && !st.pointerOver) || Boolean(st.anim || st.approveFly);
    });

    const local = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const pick = (x, y) => {
      // 16px hit area for satellites on the centre sphere
      for (let i = st.drawn.length - 1; i >= 0; i--) {
        const n = st.drawn[i];
        if (Math.hypot(n.sx - x, n.sy - y) <= 16) return { node: n };
      }
      const l = st.lb.find(({ b }) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]);
      if (l) return { sphere: l.id };
      for (let i = st.sph.length - 1; i >= 0; i--) {
        const s = st.sph[i];
        if (Math.hypot(s.x - x, s.y - y) <= Math.max(s.r + 6, 18)) return { sphere: s.id };
      }
      return null;
    };

    canvas.addEventListener("pointerenter", () => { st.pointerOver = true; });
    canvas.addEventListener("pointerleave", () => { st.pointerOver = false; st.hover = null; st.hoverS = null; canvas.classList.remove("over"); Loop.wake(); });
    canvas.addEventListener("pointermove", (e) => {
      const h = pick(...local(e));
      const nid = h?.node ? h.node.id : null, sid = !nid && h?.sphere ? h.sphere : null;
      canvas.classList.toggle("over", Boolean(nid || (sid && sid !== st.at)));
      if (nid !== st.hover || sid !== st.hoverS) { st.hover = nid; st.hoverS = sid; Loop.wake(); }
    });
    canvas.addEventListener("click", (e) => {
      const h = pick(...local(e));
      if (h?.node) opts.onPick?.(h.node.id);
      else if (h?.sphere) travel(h.sphere);
    });
    canvas.addEventListener("keydown", (e) => {
      if (!st.sph.length) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const i = Math.max(0, st.sph.findIndex((s) => s.id === st.at));
        travel(st.sph[(i + (e.key === "ArrowRight" ? 1 : -1) + st.sph.length) % st.sph.length].id);
        e.preventDefault();
      } else if (e.key === "Home" && st.me) {
        travel(st.me.id); e.preventDefault();
      }
    });

    resize();
    return {
      setData, travel, focusFact, triggerApproveFly,
      setFilter: (sel, hits) => { st.sel = sel; st.hits = hits; Loop.wake(); },
      me: () => st.me?.id || null,
    };
  }

  // Mount Studio North Demo (#demo)
  const demoList = document.getElementById("demo-list");
  const demoCanvas = document.getElementById("demo-galaxy");
  if (demoList && demoCanvas && window.Orbital) {
    const state = {
      role: "lead", q: "", facts: INITIAL_FACTS.map((f) => ({ ...f })),
      selId: "f3", activeSphere: "sp-client", seq: 1, justApprovedId: null,
    };
    const qInput = document.getElementById("demo-q");
    const countEl = document.getElementById("demo-count");
    const detailEl = document.getElementById("demo-detail");
    const spheresEl = document.getElementById("demo-spheres");
    const backBtn = document.getElementById("demo-back");
    const proposeForm = document.getElementById("demo-propose");
    const newText = document.getElementById("demo-new-text");
    const proposeHint = document.getElementById("demo-propose-hint");
    const liveEl = document.getElementById("demo-live");
    const hiddenFold = document.getElementById("demo-hidden-fold");
    const hiddenText = document.getElementById("demo-hidden-text");
    const rolePill = document.getElementById("role-pill");
    const roleBtns = [...document.querySelectorAll(".role-btn")];

    function moveRolePill(btn) {
      if (!rolePill || !btn) return;
      rolePill.style.width = btn.offsetWidth + "px";
      rolePill.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop - 4}px)`;
    }

    const canSee = (f, role) => {
      if (f.status === "replaced") return false;
      if (role === "lead") return true;
      if (role === "guest") return f.sphere === "sp-client" && f.status === "approved" && !f.restricted;
      if (!RAHUL_SPHERES.has(f.sphere)) return false;
      if (role === "ai") return f.status === "approved";
      return f.status === "approved" || f.proposedBy === "rahul";
    };
    const visibleSpheres = (role) => {
      if (role === "guest") return STUDIO_SPHERES.filter((s) => s.id === "sp-client").map((s) => ({ ...s, me: true }));
      if (role === "member" || role === "ai") return STUDIO_SPHERES.filter((s) => RAHUL_SPHERES.has(s.id)).map((s) => ({ ...s, me: s.id === "sp-rahul" }));
      return STUDIO_SPHERES.map((s) => ({ ...s, me: s.id === "sp-priya" }));
    };
    const visibleConns = (spheres) => {
      const ids = new Set(spheres.map((s) => s.id));
      return STUDIO_CONNS.filter((c) => ids.has(c.a) && ids.has(c.b));
    };
    const spaceLabel = (sid) => STUDIO_SPHERES.find((s) => s.id === sid)?.label || "Space";
    const visText = (f) => {
      if (f.status === "proposed") return "Proposer and lead, until approved";
      if (f.restricted) return "Team only, never guests";
      return f.sphere === "sp-client" ? "Team, Client A, AI tools" : "Space members, AI tools";
    };

    const dg = createDemoGalaxy(demoCanvas, {
      onAt: (sid) => {
        state.activeSphere = sid;
        renderSpherePills();
        const s = STUDIO_SPHERES.find((x) => x.id === sid);
        if (s && liveEl) liveEl.textContent = `Moved to ${s.label}`;
      },
      onPick: (fid) => {
        state.selId = fid;
        renderDemo(false);
        dg.focusFact(fid);
      },
    });

    function renderSpherePills() {
      const sphs = visibleSpheres(state.role);
      spheresEl.innerHTML = sphs.map((s) =>
        `<button type="button" class="sph-pill" data-sph="${esc(s.id)}" aria-pressed="${s.id === state.activeSphere}">${esc(s.label)}</button>`
      ).join("");
      spheresEl.querySelectorAll(".sph-pill").forEach((b) => {
        b.addEventListener("click", () => dg.travel(b.dataset.sph));
      });
    }

    function visibleFacts() {
      const needle = state.q.trim().toLowerCase();
      return state.facts.filter((f) => canSee(f, state.role) && (!needle || f.text.toLowerCase().includes(needle) || f.source.toLowerCase().includes(needle) || spaceLabel(f.sphere).toLowerCase().includes(needle)));
    }

    function renderDemo(flip) {
      proposeForm.hidden = state.role === "guest";

      const firstTops = new Map();
      if (flip && !isReduced()) {
        demoList.querySelectorAll(".demo-row").forEach((el) => firstTops.set(el.dataset.id, el.getBoundingClientRect().top));
      }

      const vis = visibleFacts();
      const totalActive = state.facts.filter((f) => f.status !== "replaced").length;
      const hiddenCount = state.q.trim() ? 0 : Math.max(0, totalActive - vis.length);

      if (!vis.some((f) => f.id === state.selId)) state.selId = vis[0]?.id || null;
      countEl.textContent = `${vis.length} fact${vis.length === 1 ? "" : "s"}`;

      demoList.innerHTML = vis.length ? vis.map((f) => {
        const stamped = f.id === state.justApprovedId;
        const propCls = f.status === "proposed" ? " is-proposed" : "";
        const flashCls = stamped ? " just-approved" : "";
        return `
        <button type="button" class="demo-row${propCls}${flashCls}" role="option" data-id="${esc(f.id)}" aria-selected="${f.id === state.selId}">
          <span class="demo-row-t">${esc(f.text)}</span>
          <span class="demo-row-m">
            <span><span class="av" aria-hidden="true">${esc(f.owner[0])}</span>${esc(spaceLabel(f.sphere))}</span>
            <span>${f.status === "approved"
              ? `<span class="demo-row-stamp"><svg class="seal${stamped ? " stamp" : ""}" aria-hidden="true"><use href="#i-seal"/></svg>${stamped ? '<span class="stamp-ring" aria-hidden="true"></span>' : ""}</span> ${esc(f.approver)}`
              : `<svg aria-hidden="true"><use href="#i-pending"/></svg> Proposed`}</span>
            ${f.replacesText ? `<span class="chip chip-wait">replaces: ${esc(f.replacesText.slice(0, 32))}…</span>` : ""}
            ${f.restricted ? '<span class="chip chip-lock">Team only, never guests</span>' : ""}
          </span>
        </button>`;
      }).join("") : `<div style="padding:24px;color:var(--muted);font-size:15px">No visible facts match that search for this reader.</div>`;

      if (hiddenFold && hiddenText) {
        hiddenText.textContent = hiddenCount ? `${hiddenCount} fact${hiddenCount === 1 ? "" : "s"} hidden from this reader` : "";
        hiddenFold.classList.toggle("has-hidden", hiddenCount > 0);
      }

      if (flip && !isReduced()) {
        const rows = [...demoList.querySelectorAll(".demo-row")];
        rows.forEach((el) => {
          const oldTop = firstTops.get(el.dataset.id);
          el.style.transition = "none";
          if (oldTop != null) {
            const dy = oldTop - el.getBoundingClientRect().top;
            el.style.transform = dy ? `translateY(${dy}px)` : "";
          } else {
            el.style.opacity = "0";
          }
        });
        demoList.offsetHeight;
        rows.forEach((el) => {
          el.style.transition = "transform 360ms cubic-bezier(.65,0,.35,1), opacity 280ms ease";
          el.style.transform = "";
          el.style.opacity = "1";
        });
      }

      demoList.querySelectorAll(".demo-row").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.selId = btn.dataset.id;
          state.justApprovedId = null;
          renderDemo(false);
          dg.focusFact(state.selId);
        });
      });

      const sel = vis.find((f) => f.id === state.selId);
      if (sel) {
        const approveBtn = sel.status === "proposed" && state.role === "lead"
          ? `<button type="button" class="btn btn-primary btn-sm" id="demo-approve">Approve as Emma</button>`
          : "";
        detailEl.innerHTML = `
          <div class="demo-detail-head">
            <p class="demo-detail-t">${esc(sel.text)}</p>
            ${approveBtn}
          </div>
          ${sel.replacesText ? `<p class="mono" style="color:var(--warn)">replaces: ${esc(sel.replacesText)}</p>` : ""}
          <div class="meta">
            <span><span class="av" aria-hidden="true">${esc(sel.owner[0])}</span>Owner: ${esc(sel.owner)}</span>
            <span><svg aria-hidden="true"><use href="#i-source"/></svg>Source: ${esc(sel.source)}</span>
            <span>${sel.status === "approved" ? `<svg class="seal" aria-hidden="true"><use href="#i-seal"/></svg>Approved by ${esc(sel.approver)}` : `<svg aria-hidden="true"><use href="#i-pending"/></svg>Proposed · waiting for lead`}</span>
            <span><svg aria-hidden="true"><use href="#i-eye"/></svg>${esc(visText(sel))}</span>
          </div>`;
        const ab = document.getElementById("demo-approve");
        if (ab) {
          ab.addEventListener("click", () => {
            sel.status = "approved";
            sel.approver = "Emma";
            state.justApprovedId = sel.id;
            if (sel.replaces) {
              const old = state.facts.find((x) => x.id === sel.replaces);
              if (old) old.status = "replaced";
            }
            syncGalaxy();
            dg.triggerApproveFly(sel.sphere);
            renderDemo(false);
          });
        }
      } else {
        detailEl.innerHTML = `<p class="mono">Select a fact or click a sphere to inspect provenance.</p>`;
      }

      const hits = state.q.trim() ? new Set(vis.map((f) => f.id)) : null;
      dg.setFilter(state.selId, hits);
    }

    function syncGalaxy() {
      const sphs = visibleSpheres(state.role);
      const conns = visibleConns(sphs);
      if (!sphs.some((s) => s.id === state.activeSphere)) state.activeSphere = "sp-client";
      dg.setData(sphs, conns, state.facts.filter((f) => canSee(f, state.role)), state.activeSphere);
      renderSpherePills();
    }

    roleBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.role = btn.dataset.role;
        state.justApprovedId = null;
        roleBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        moveRolePill(btn);
        syncGalaxy();
        renderDemo(true);
      });
    });
    window.addEventListener("resize", () => moveRolePill(roleBtns.find((b) => b.getAttribute("aria-pressed") === "true")));
    qInput.addEventListener("input", () => { state.q = qInput.value; renderDemo(false); });
    backBtn.addEventListener("click", () => { const m = dg.me(); if (m) dg.travel(m); });
    proposeForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = newText.value.trim();
      if (!text) return;
      const id = "p-new-" + state.seq++;
      state.facts.unshift({
        id, sphere: "sp-client", text, source: "Interactive demo (AI)", owner: "Claude (Noah)",
        proposedBy: "ai:rahul", approver: null, status: "proposed", restricted: false,
      });
      newText.value = "";
      proposeHint.textContent = state.role === "lead"
        ? "Proposed! Click 'Approve as Emma' on the right to stamp it live."
        : "Proposed! Switch to Owner (Emma) to see and approve it.";
      if (state.role === "lead") state.selId = id;
      syncGalaxy();
      renderDemo(false);
    });

    moveRolePill(roleBtns[0]);
    syncGalaxy();
    renderDemo(false);
  }

  // ---- 03 The life of a fact (Night scroll scene, big seal) ----
  const lifeSec = document.getElementById("life");
  if (lifeSec) {
    const lifeClip = document.getElementById("life-clip");
    const lifeFill = document.getElementById("life-fill");
    const lifeSteps = [...document.querySelectorAll("#life-steps .life-step")];
    const lifeStage = document.getElementById("life-stage");
    const lifeCard = document.getElementById("life-card");
    const lifeBadge = document.getElementById("life-badge");
    const lifeApprover = document.getElementById("life-approver");
    const reviewRow = document.getElementById("life-review-row");
    const reviewText = reviewRow?.querySelector("span:last-child");
    const srcU = document.getElementById("life-src-u");
    const lifeSealSlot = document.getElementById("life-seal-slot");
    const lifeSealShadow = document.getElementById("life-seal-shadow");
    const lifeSealCanvas = document.getElementById("life-seal");
    const lifeSealRing = document.getElementById("life-seal-ring");
    const lifeArcs = [...document.querySelectorAll("#life-arcs .life-arc")];
    const routeNodes = [...document.querySelectorAll("#life-routes .route-node")];

    if (lifeSealCanvas && window.Seal) {
      window.Seal.mount(lifeSealCanvas, { light: isReduced() ? "fixed" : "pointer", loop: Loop });
    }

    let lastStageIdx = -1, lastP = -1;

    function applyLife(p) {
      const idx = p < 0.18 ? 0 : p < 0.36 ? 1 : p < 0.66 ? 2 : 3;
      if (idx !== lastStageIdx) {
        lastStageIdx = idx;
        lifeStage.dataset.stage = String(idx);
        lifeSteps.forEach((s, i) => s.classList.toggle("active", i === idx));
      }
      if (lifeFill) lifeFill.style.transform = `scaleY(${p.toFixed(4)})`;

      const revT = easeOut(invLerp(0.18, 0.30, p));
      if (reviewRow) {
        reviewRow.style.opacity = revT.toFixed(3);
        reviewRow.style.transform = `translateX(${lerp(-16, 0, revT).toFixed(1)}px)`;
      }
      if (srcU) srcU.style.transform = `scaleX(${easeOut(invLerp(0.22, 0.36, p)).toFixed(3)})`;

      if (lifeSealSlot) {
        if (p < 0.36) {
          lifeSealSlot.style.opacity = "0";
        } else if (p < 0.50) {
          const t = easePress(invLerp(0.36, 0.50, p));
          lifeSealSlot.style.opacity = clamp(t * 2.5, 0, 1).toFixed(3);
          lifeSealSlot.style.transform = `translate(0px, ${lerp(-70, 0, t).toFixed(2)}vh) scale(${lerp(1.5, 1, t).toFixed(3)}) rotate(${lerp(-24, -6, t).toFixed(2)}deg)`;
          if (lifeSealShadow) {
            lifeSealShadow.style.opacity = lerp(0.15, 0.45, t).toFixed(3);
            lifeSealShadow.style.transform = `translateY(${lerp(28, 3, t).toFixed(1)}px)`;
          }
        } else if (p < 0.56) {
          const ct = invLerp(0.50, 0.56, p);
          const sy = ct < 0.5 ? lerp(1, 0.96, ct * 2) : lerp(0.96, 1, (ct - 0.5) * 2);
          lifeSealSlot.style.opacity = "1";
          lifeSealSlot.style.transform = `translate(0px, 0px) scale(1, ${sy.toFixed(4)}) rotate(-6deg)`;
        } else {
          const st = easeIO(invLerp(0.56, 0.66, p));
          const cw = lifeCard ? lifeCard.offsetWidth : 480;
          const ch = lifeCard ? lifeCard.offsetHeight : 200;
          const slotW = lifeSealSlot.offsetWidth || 320;
          lifeSealSlot.style.opacity = "1";
          lifeSealSlot.style.transform = `translate(${lerp(0, cw * 0.5 - 22, st).toFixed(1)}px, ${lerp(0, -ch * 0.5 + 8, st).toFixed(1)}px) scale(${lerp(1, 72 / slotW, st).toFixed(3)}) rotate(-6deg)`;
        }
      }

      const sealed = p >= 0.50;
      if (lifeCard) {
        lifeCard.classList.toggle("solid", sealed);
        lifeCard.classList.toggle("tint", p >= 0.50 && p < 0.56);
      }
      if (lifeSealRing) {
        const rt = invLerp(0.50, 0.60, p);
        if (rt > 0 && rt < 1) {
          lifeSealRing.style.opacity = (0.6 * (1 - rt)).toFixed(3);
          lifeSealRing.style.transform = `scale(${lerp(0.6, 2.4, easeOut(rt)).toFixed(3)})`;
        } else {
          lifeSealRing.style.opacity = "0";
        }
      }
      if (sealed) {
        if (!lifeBadge.classList.contains("seal")) {
          lifeBadge.className = "life-badge seal";
          lifeBadge.innerHTML = '<svg aria-hidden="true"><use href="#i-seal"/></svg><span>Approved</span>';
          lifeApprover.innerHTML = '<svg class="seal" aria-hidden="true"><use href="#i-seal"/></svg>Approved by Emma';
          if (reviewText) reviewText.textContent = "Reviewed by Emma";
        }
      } else if (!lifeBadge.classList.contains("wait")) {
        lifeBadge.className = "life-badge wait";
        lifeBadge.innerHTML = '<svg aria-hidden="true"><use href="#i-pending"/></svg><span>Proposed · waiting</span>';
        lifeApprover.innerHTML = "";
        if (reviewText) reviewText.textContent = "Emma, lead of Client A delivery, is reviewing";
      }

      const thresholds = [0.78, 0.86, 0.94];
      lifeArcs.forEach((arc, i) => {
        const at = invLerp(0.66 + i * 0.05, thresholds[i], p);
        arc.style.strokeDashoffset = (100 * (1 - easeOut(at))).toFixed(2);
      });
      routeNodes.forEach((node, i) => node.classList.toggle("lit", p >= thresholds[i]));
    }

    if (isReduced()) {
      applyLife(1);
    } else {
      const lifeTask = Loop.add(lifeSec, () => {
        const r = lifeSec.getBoundingClientRect();
        const entry = invLerp(window.innerHeight, 0, r.top);
        if (lifeClip) {
          lifeClip.style.clipPath = `inset(0 ${lerp(4, 0, entry).toFixed(2)}vw round ${lerp(28, 0, entry).toFixed(1)}px)`;
        }
        const span = Math.max(1, r.height - window.innerHeight);
        const p = clamp(-r.top / span, 0, 1);
        if (Math.abs(p - lastP) > 0.0005) {
          lastP = p;
          applyLife(p);
        }
        return false;
      });
      window.addEventListener("scroll", () => lifeTask.wake(), { passive: true });
      window.addEventListener("resize", () => lifeTask.wake());
      lifeTask.wake();
    }
  }

  // ---- 04 Your AI tools: clip-path entry + MCP typing terminal ----
  const aiPanel = document.getElementById("ai-panel");
  if (aiPanel && !isReduced()) {
    const aiTask = Loop.add(aiPanel, () => {
      const r = aiPanel.getBoundingClientRect();
      const entry = invLerp(window.innerHeight, 0, r.top);
      aiPanel.style.clipPath = `inset(0 ${lerp(4, 0, entry).toFixed(2)}vw round ${lerp(28, window.innerWidth < 900 ? 0 : 24, entry).toFixed(1)}px)`;
      return false;
    });
    window.addEventListener("scroll", () => aiTask.wake(), { passive: true });
    aiTask.wake();
  }

  const termCode = document.getElementById("term-code");
  const termReplay = document.getElementById("term-replay");
  if (termCode) {
    const STEPS = [
      { type: "cmd", tool: "search", args: ' {"query": "Client A", "limit": 2}' },
      { type: "reply", text: "- Staging resets every Sunday at 02:00 IST. Avoid Sunday morning demos. ", id: "(id 4f8a12c901e2b7a0; source runbook.md; status approved)" },
      { type: "reply", text: "- Change requests over 3 days of effort need written sign-off from Client A. ", id: "(id 9c21d4e08a31f5b2; source Signed SOW v2, section 4.2; status approved)" },
      { type: "gap" },
      { type: "cmd", tool: "pack", args: ' {"topic": "Client A release", "budget": 1500}' },
      { type: "reply", text: "- Staging resets every Sunday at 02:00 IST. Avoid Sunday morning demos. ", id: "(owner Emma; source runbook.md; approved by Emma; id 4f8a12c901e2b7a0)" },
      { type: "reply", text: "- Production credentials live in the team vault, never in this space. ", id: "(owner Emma; source Security policy v3; approved by Emma; id 3d71a0e92b4c118f)" },
      { type: "gap" },
      { type: "cmd", tool: "propose", args: ' {"space": "7a1b90e4c2d810f3", "text": "Staging resets every Saturday at 23:00 IST.", "source": "Slack #client-a-dev", "replaces": "4f8a12c901e2b7a0"}' },
      { type: "proposeReply", text: "Proposed ", id: "b81e4092c7a13d04", tail: ". It waits for a human to approve it. " },
    ];

    const formatStep = (s, chars) => {
      if (s.type === "gap") return "";
      if (s.type === "cmd") {
        const full = s.tool + s.args;
        const shown = chars == null ? full : full.slice(0, chars);
        const tLen = s.tool.length;
        const caret = chars != null && chars < full.length ? '<span class="t-caret" aria-hidden="true"></span>' : "";
        return `<span class="t-prompt">› </span><span class="t-tool">${esc(shown.slice(0, tLen))}</span>${esc(shown.slice(tLen))}${caret}`;
      }
      if (s.type === "reply") return `${esc(s.text)}<span class="t-id">${esc(s.id)}</span>`;
      return `${esc(s.text)}<span class="t-id">${esc(s.id)}</span>${esc(s.tail)}<span class="t-wait"><span class="t-dot" aria-hidden="true"></span>waiting for approval</span>`;
    };

    const renderAll = () => { termCode.innerHTML = STEPS.map((s) => formatStep(s, null)).join("\n"); };

    let playing = false, stepIdx = 0, charIdx = 0, acc = 0, done = false;
    const resetTerm = () => {
      if (isReduced()) { renderAll(); done = true; playing = false; return; }
      playing = true; done = false; stepIdx = 0; charIdx = 0; acc = 0;
      termCode.innerHTML = "";
      Loop.wake();
    };

    const termTask = Loop.add(termCode, (now, dt) => {
      if (!playing || done) return false;
      acc += dt;
      const cur = STEPS[stepIdx];
      if (!cur) { done = true; playing = false; return false; }
      if (cur.type === "cmd") {
        const fullLen = cur.tool.length + cur.args.length;
        while (acc >= 28 && charIdx < fullLen) { acc -= 28; charIdx++; }
        const out = STEPS.slice(0, stepIdx).map((s) => formatStep(s, null));
        out.push(formatStep(cur, charIdx));
        termCode.innerHTML = out.join("\n");
        if (charIdx >= fullLen) { stepIdx++; charIdx = 0; acc = 0; }
      } else if (acc >= 40) {
        acc = 0;
        stepIdx++;
        termCode.innerHTML = STEPS.slice(0, stepIdx).map((s) => formatStep(s, null)).join("\n");
      }
      return !done;
    });

    if (isReduced()) {
      renderAll();
    } else if ("IntersectionObserver" in window) {
      let startedOnce = false;
      const tio = new IntersectionObserver((es) => {
        if (!startedOnce && es.some((e) => e.isIntersecting)) {
          startedOnce = true;
          resetTerm();
          tio.disconnect();
        }
      }, { threshold: 0.4 });
      tio.observe(termCode);
    } else {
      renderAll();
    }
    termReplay?.addEventListener("click", () => { resetTerm(); termTask.wake(); });
  }

  // ---- Pilot closer seal & Pilot page seal ----
  const closerSeal = document.getElementById("closer-seal");
  const closerSlot = document.getElementById("closer-seal-slot");
  if (closerSeal && window.Seal) {
    window.Seal.mount(closerSeal, { light: "pointer", loop: Loop });
    if (closerSlot) {
      const release = () => closerSlot.classList.remove("pressed");
      closerSlot.addEventListener("pointerdown", () => closerSlot.classList.add("pressed"));
      closerSlot.addEventListener("pointerup", release);
      closerSlot.addEventListener("pointercancel", release);
      closerSlot.addEventListener("pointerleave", release);
    }
  }
  const pilotSeal = document.getElementById("pilot-seal");
  if (pilotSeal && window.Seal) {
    window.Seal.mount(pilotSeal, { light: "pointer", loop: Loop });
  }
})();
