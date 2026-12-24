(() => {
  const KEY = "orgram-theme";
  const root = document.documentElement;
  const read = () => {
    try { return localStorage.getItem(KEY); } catch { return null; }
  };
  const write = (v) => {
    try {
      if (v === "light" || v === "dark") localStorage.setItem(KEY, v);
      else localStorage.removeItem(KEY);
    } catch {}
  };
  const apply = (v) => {
    if (v === "light" || v === "dark") root.dataset.theme = v;
    else delete root.dataset.theme;
  };

  apply(read());
  root.classList.add("js");                /* styles.css hides the no-script fallbacks behind this */

  const init = () => {
    const inputs = document.querySelectorAll('input[name="theme"]');
    if (!inputs.length) return;
    const sync = () => {
      const cur = read();
      const val = cur === "light" || cur === "dark" ? cur : "system";
      inputs.forEach((el) => { el.checked = el.value === val; });
    };
    sync();
    inputs.forEach((el) => {
      el.addEventListener("change", () => {
        if (!el.checked) return;
        write(el.value);
        apply(el.value);
      });
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
