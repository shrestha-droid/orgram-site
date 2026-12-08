/* Orgram pricing page: billing-length announcement, plan buttons that preselect
   the sign-up form, and the sign-up POST. The switches themselves are pure CSS. */
(() => {
  "use strict";

  const ENDPOINT = "https://krnevrwutazkdnyxvjnl.supabase.co/rest/v1/orgram_waitlist";
  const KEY = "sb_publishable_53JbsTaRjIclB7cttWKpKg_MXu8sOSl"; // publishable, public by design
  const PLANS = ["free", "pro", "ultra"];
  const MAIL = "orgram@branchhq.online";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  // Prices swap via CSS; tell screen readers what changed.
  const live = document.getElementById("term-live");
  document.querySelectorAll('input[name="term"]').forEach((r) => {
    r.addEventListener("change", () => {
      if (live && r.checked) live.textContent = `Showing totals for ${r.value} ${r.value === "1" ? "month" : "months"}.`;
    });
  });

  const form = document.getElementById("signup-form");
  if (!form) return;
  const email = form.elements.email;
  const status = document.getElementById("signup-status");
  const done = document.getElementById("signup-done");
  const submit = form.querySelector('button[type="submit"]');

  // "Sign up for Pro" etc.: pick the plan, bring the form into view, focus email.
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
    done.scrollIntoView({ block: "center" }); // the card is shorter than the form it replaces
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

    // Honeypot: a person never fills this. Send nothing.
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
      ok = res.status === 201 || res.status === 409; // 409: already signed up
    } catch {
      ok = false; // network error or 10 s timeout
    }

    submit.disabled = false;
    form.removeAttribute("aria-busy");
    if (ok) showDone();
    else showError();
  });
})();
