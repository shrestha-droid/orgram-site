/* Orgram pricing page: currency & billing-length announcement, plan buttons that preselect
   the sign-up form, and the sign-up POST. Nothing is stored or sent for currency. */
(() => {
  "use strict";

  const ENDPOINT = "https://krnevrwutazkdnyxvjnl.supabase.co/rest/v1/orgram_waitlist";
  const KEY = "sb_publishable_53JbsTaRjIclB7cttWKpKg_MXu8sOSl"; // publishable, public by design
  const PLANS = ["pro", "ultra"];
  const MAIL = "hello@orgram.online";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const live = document.getElementById("term-live");
  const curRadios = () => [...document.querySelectorAll('input[name="cur"]')];
  const termRadios = () => [...document.querySelectorAll('input[name="term"]')];

  const announce = () => {
    if (!live) return;
    const cur = document.documentElement.dataset.cur === "usd" ? "US dollars" : "Indian rupees";
    const t = termRadios().find((r) => r.checked)?.value || "1";
    live.textContent = `Showing prices in ${cur} for ${t} ${t === "1" ? "month" : "months"}.`;
  };

  const syncCurrency = () => {
    const cur = document.documentElement.dataset.cur === "usd" ? "usd" : "inr";
    curRadios().forEach((r) => { r.checked = r.value === cur; });
    if (cur === "usd") {
      const checked = termRadios().find((r) => r.checked);
      if (checked && (checked.value === "3" || checked.value === "6")) {
        const one = termRadios().find((r) => r.value === "1");
        if (one) one.checked = true;
      }
    }
    announce();
  };

  curRadios().forEach((r) => {
    r.addEventListener("change", () => {
      if (!r.checked) return;
      document.documentElement.dataset.cur = r.value === "usd" ? "usd" : "inr";
      syncCurrency();
    });
  });

  termRadios().forEach((r) => {
    r.addEventListener("change", () => { if (r.checked) announce(); });
  });

  syncCurrency();
  window.addEventListener("pageshow", syncCurrency);

  const form = document.getElementById("signup-form");
  if (!form) return;
  const email = form.elements.email;
  const status = document.getElementById("signup-status");
  const done = document.getElementById("signup-done");
  const submit = form.querySelector('button[type="submit"]');

  document.querySelectorAll("a[data-plan]").forEach((a) => {
    a.addEventListener("click", (e) => {
      const radio = form.querySelector(`input[name="plan"][value="${a.dataset.plan}"]`);
      if (!radio || form.hidden) return;
      e.preventDefault();
      radio.checked = true;
      form.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" });
      email.focus({ preventScroll: true });
      history.replaceState(null, "", "#signup");
    });
  });

  const showDone = () => {
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    done.scrollIntoView({ block: "center" });
  };

  const showError = () => {
    status.classList.add("is-err");
    const a = document.createElement("a");
    a.href = `mailto:${MAIL}?subject=Orgram`;
    a.textContent = MAIL;
    status.replaceChildren("We could not save your sign-up. Try again, or write to ", a, ".");
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.classList.remove("is-err");
    status.textContent = "";

    if (form.elements.website.value) { showDone(); return; }

    const value = email.value.trim().toLowerCase();
    const plan = form.elements.plan.value;
    if (!value || !email.checkValidity() || !PLANS.includes(plan)) { email.reportValidity(); return; }

    submit.disabled = true;
    form.setAttribute("aria-busy", "true");
    status.textContent = "Saving…";

    let ok = false;
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { apikey: KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ email: value, plan }),
        signal: AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined,
      });
      ok = res.status === 201 || res.status === 409;
    } catch {
      ok = false;
    }

    submit.disabled = false;
    form.removeAttribute("aria-busy");
    if (ok) showDone();
    else showError();
  });
})();
