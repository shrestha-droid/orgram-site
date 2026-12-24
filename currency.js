/* Starting currency from the browser's time zone. Nothing is stored or sent. */
(() => {
  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch {}
  document.documentElement.dataset.cur = tz === "Asia/Kolkata" || tz === "Asia/Calcutta" ? "inr" : "usd";
})();
