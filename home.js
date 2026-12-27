/* Orgram public site: menu, the live product view, the approval demo and the reader demo.
   All names and facts here are made up. Nothing typed on this page is stored or sent. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* Phone menu */
  const btn = $("#menu-btn"), menu = $("#mobile-menu");
  if (btn && menu) {
    const set = (open) => { menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
    btn.addEventListener("click", () => set(menu.hidden));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { set(false); btn.focus(); } });
    matchMedia("(min-width: 861px)").addEventListener("change", (e) => { if (e.matches) set(false); });
  }

  /* Show new content with one short fade. CSS switches the fade off for reduced motion. */
  const swap = (el) => { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); };

  /* The product view: sample facts, the ask bar and the app's own memory sphere */
  const ask = $("#ask"), cv = $("#mem");
  if (ask && cv) {
    const SPACES = ["Client A delivery", "Client B website", "Finance", "People", "Security", "Sales"].map((name, id) => ({ id, name }));
    /* text, space, owner, source, approver */
    const FACTS = [
      ["Client A's launch date is 14 March. Code freeze starts 7 March.", 0, "Olivia", "Kickoff call notes, 2 Dec", "Emma"],
      ["Change requests over 3 days of effort need written sign-off from Client A.", 0, "Emma", "Signed SOW v2, section 4.2", "Emma"],
      ["Staging resets every Sunday at 02:00 IST. Avoid Sunday morning demos.", 0, "Emma", "runbook.md", "Emma"],
      ["Client A's design lead joins the Tuesday review.", 0, "Noah", "Kickoff call notes, 2 Dec", "Emma"],
      ["Release notes go to Client A one day before each release.", 0, "Olivia", "Delivery checklist", "Emma"],
      ["The Client A demo runs on the staging site, never on production.", 0, "Noah", "runbook.md", "Emma"],
      ["Client A wants weekly updates on Fridays, by email.", 0, "Olivia", "Client A call", "Emma"],
      ["Client B's website uses two languages: English and Hindi.", 1, "Noah", "Client B brief", "Olivia"],
      ["Client B's old site stays online until the new one is approved.", 1, "Olivia", "Client B call", "Olivia"],
      ["Client B sends final photos by 20 January.", 1, "Noah", "Client B call", "Olivia"],
      ["Page copy for Client B is written by their own team.", 1, "Olivia", "Client B brief", "Olivia"],
      ["Client B's brand green is only for buttons.", 1, "Noah", "Brand guide, page 6", "Olivia"],
      ["Client B needs the site to work on older Android phones.", 1, "Noah", "Client B brief", "Olivia"],
      ["Invoices go out on the first working day of the month.", 2, "Emma", "Finance handbook", "Emma"],
      ["Clients pay within 30 days of the invoice date.", 2, "Emma", "Standard contract, section 7", "Emma"],
      ["Expenses over 5,000 rupees need approval first.", 2, "Emma", "Finance handbook", "Emma"],
      ["Refunds are agreed by Emma before anyone promises one.", 2, "Emma", "Finance handbook", "Emma"],
      ["Software renewals are reviewed every January.", 2, "Noah", "Finance call notes", "Emma"],
      ["New joiners get access to one space on day one.", 3, "Olivia", "Onboarding checklist", "Emma"],
      ["The team works from the studio on Tuesdays and Thursdays.", 3, "Olivia", "Team handbook", "Emma"],
      ["Leave requests need one week of notice.", 3, "Olivia", "Team handbook", "Emma"],
      ["Interviews always have two people from the team.", 3, "Emma", "Hiring notes", "Emma"],
      ["Each new joiner has a buddy for the first month.", 3, "Olivia", "Onboarding checklist", "Emma"],
      ["Production credentials live in the team vault, never in this space.", 4, "Emma", "Security policy v3", "Emma"],
      ["Laptops lock after five minutes without use.", 4, "Noah", "Security policy v3", "Emma"],
      ["Guest links for clients expire after 14 days.", 4, "Emma", "Security policy v3", "Emma"],
      ["Access is reviewed on the first Monday of each quarter.", 4, "Noah", "Security policy v3", "Emma"],
      ["Backups are tested once a month.", 4, "Noah", "runbook.md", "Emma"],
      ["Proposals go out within two days of the first call.", 5, "Olivia", "Sales notes", "Emma"],
      ["Discounts above 10% need Emma's approval.", 5, "Emma", "Sales notes", "Emma"],
      ["Every proposal names one person the client can call.", 5, "Olivia", "Proposal template", "Emma"],
      ["Case studies need the client's written permission.", 5, "Olivia", "Standard contract, section 11", "Emma"],
    ].map(([label, space, owner, source, by], id) => ({ id, label, space, owner, source, by, status: "approved" }));

    const Loop = (() => {                       /* same loop as the app: it sleeps when nothing moves or shows */
      const tasks = new Set(); let raf = 0, last = 0;
      const frame = (now) => {
        raf = 0; const dt = last ? Math.min(50, now - last) : 16; last = now; let again = false;
        for (const t of tasks) if (t.on && !document.hidden) again = (t.tick(now, dt) !== false) || again;
        if (again) raf = requestAnimationFrame(frame); else last = 0;
      };
      const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
      document.addEventListener("visibilitychange", wake);
      return { add(el, tick) {
        const t = { on: false, tick }; tasks.add(t);
        const io = new IntersectionObserver(([e]) => { t.on = e.isIntersecting; if (t.on) wake(); }, { rootMargin: "120px" });
        io.observe(el);
        return { wake, remove() { io.disconnect(); tasks.delete(t); } };
      } };
    })();

    const input = $("#ask-in"), card = $("#fact"), chips = [...document.querySelectorAll("[data-q]")], motion = $("#motion");
    let mem = null, held = [0], still = calm.matches;
    const mount = () => {
      mem?.destroy();
      mem = window.Memory?.mount(cv, { facts: FACTS, spaces: SPACES, loop: Loop, still, intro: false, onOpen: (id) => show(FACTS[id].label, [id]) });
      mem?.hold(held);
      motion.setAttribute("aria-pressed", String(still));
      document.documentElement.classList.toggle("still", still);   /* motion.js and motion.css follow this */
    };

    const show = (q, ids) => {
      const f = FACTS[ids[0]];
      $("#fact-q").textContent = q;
      $("#fact-t").textContent = f ? f.label : "Nothing is saved about that. Orgram does not guess.";
      $("#fact-pts").classList.toggle("off", !f);
      if (f) {
        $("#f-ini").textContent = f.owner[0]; $("#f-owner").textContent = f.owner;
        $("#f-src").textContent = f.source; $("#f-by").textContent = f.by;
        $("#f-see").textContent = `Members of ${SPACES[f.space].name}`;
      }
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.q === q)));
      held = ids; mem?.hold(ids); swap(card);
    };

    /* ponytail: counts shared word starts over 32 sample facts. The real app has real search. */
    const COMMON = new Set("a an and are at be by can do does for from has have how i in is it many me much my of on or our should tell that the there to we what when where which who why will with work works you".split(" "));
    const words = (s) => s.toLowerCase().replace(/['’]s\b/g, "").split(/[^a-z0-9]+/).filter((w) => w && !COMMON.has(w));
    const find = (q) => {
      const ask = words(q);
      return FACTS.map((f) => {
        const has = words(`${f.label} ${SPACES[f.space].name} ${f.source}`);
        return { id: f.id, n: ask.filter((w) => has.some((h) => h === w || (w.length > 3 && h.length > 3 && (h.startsWith(w) || w.startsWith(h))))).length };
      }).filter((r) => r.n && r.n * 2 > ask.length).sort((a, b) => b.n - a.n).slice(0, 4).map((r) => r.id);
    };

    ask.addEventListener("submit", (e) => { e.preventDefault(); const q = input.value.trim(); if (q) show(q, find(q)); else input.focus(); });
    chips.forEach((c) => c.addEventListener("click", () => { input.value = c.dataset.q; show(c.dataset.q, c.dataset.ids.split(" ").map(Number)); }));
    motion.addEventListener("click", () => { still = !still; mount(); });
    cv.addEventListener("hold", (e) => mem?.hold(e.detail || held));   /* a scene in motion.js points at its facts */
    calm.addEventListener("change", () => { still = calm.matches; mount(); });
    mount();
  }

  /* Approve or reject one change */
  const gate = $("#gate");
  if (gate) {
    const RESULT = {
      approved: { seal: "Approved. The old fact stays in its history.", a: "21 March.", c: "Owner Noah. Approved by Emma.", say: "Approved. ChatGPT now answers 21 March." },
      rejected: { seal: "Rejected. Nothing changed.", a: "14 March.", c: "Owner Olivia. Approved by Emma.", say: "Rejected. ChatGPT still answers 14 March." },
    };
    const decide = (how) => {
      const r = RESULT[how] || RESULT.rejected;
      $("#choices").classList.toggle("off", !!how); $("#sealed").classList.toggle("off", !how);
      $("#seal-text").textContent = how ? r.seal : ""; $("#ans").textContent = r.a; $("#ans-cite").textContent = r.c;
      $("#say").textContent = how ? r.say : "";
      if (how) swap($("#ans"));
      $(how ? "#again" : "#approve").focus({ preventScroll: true });
    };
    $("#approve").addEventListener("click", () => decide("approved"));
    $("#reject").addEventListener("click", () => decide("rejected"));
    $("#again").addEventListener("click", () => decide(null));
  }

  /* The same question, three readers */
  const lines = [...document.querySelectorAll("#lines li")], tally = $("#tally");
  if (lines.length && tally) {
    const TALLY = {
      head: "<b>Emma gets all five.</b> The last one is an AI tool's proposal, waiting for her decision.",
      ai: "<b>Noah's AI tool gets four.</b> It sees what Noah may see, and nobody has approved the last line yet.",
      guest: "<b>Client A gets three.</b> The covered lines are never sent, and nothing tells the client they exist.",
    };
    const read = (who) => {
      lines.forEach((li) => {
        const cut = !li.dataset.see.split(" ").includes(who);
        li.classList.toggle("cut", cut);
        li.querySelectorAll(".ink").forEach((s) => { if (cut) s.setAttribute("aria-hidden", "true"); else s.removeAttribute("aria-hidden"); });
        li.querySelector(".sr").textContent = cut ? "Not sent to this reader." : "";
      });
      tally.innerHTML = TALLY[who];
    };
    const radios = [...document.querySelectorAll('input[name="reader"]')];
    radios.forEach((r) => r.addEventListener("change", () => { if (r.checked) read(r.value); }));
    read(radios.find((r) => r.checked)?.value || "guest");
  }
})();
