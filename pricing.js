/* Orgram pricing page: currency & billing-length announcement. Nothing is stored or sent for currency. */
(() => {
  "use strict";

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
})();
