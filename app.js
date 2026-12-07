// Orgram site: header rule on scroll, gentle reveals, and the "who sees what" demo.
(() => {
  const head = document.querySelector('.site-head');
  const onScroll = () => head && head.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Reveal on scroll. Without IntersectionObserver, show everything.
  const rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    rv.forEach((el) => io.observe(el));
  } else rv.forEach((el) => el.classList.add('in'));

  // Who sees what. Hidden facts are removed from the DOM, not covered.
  const list = document.getElementById('v-list');
  if (!list) return;
  const facts = [...list.children].map((li) => ({ see: li.dataset.see.split(' '), html: li.innerHTML }));
  const count = document.getElementById('v-count');
  const note = document.getElementById('v-note');
  const notes = {
    head: 'Sees approved facts in her spaces and the proposals waiting for her approval.',
    guest: 'Sees only what was shared with Client A. Read-only, expires in 14 days, can be withdrawn at any time.',
    ai: 'Sees exactly what Rahul sees, approved facts only. It cannot read proposals, even its own.',
  };
  const names = { head: 'The delivery head', guest: 'The client guest', ai: 'The AI assistant' };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const render = (who) => {
    let shown = 0;
    list.replaceChildren(...facts.map((f) => {
      const li = document.createElement('li');
      if (f.see.includes(who)) {
        li.className = 'a-item';
        li.innerHTML = f.html;
        shown++;
      } else {
        li.className = 'a-item withheld';
        li.innerHTML = '<span><svg aria-hidden="true"><use href="#i-lock"/></svg>Not returned. ' + names[who] + ' is not told it exists.</span>';
      }
      return li;
    }));
    count.innerHTML = 'Returned <b>' + shown + '</b> of ' + facts.length + ' facts';
    note.textContent = notes[who];
  };

  document.querySelectorAll('input[name="viewer"]').forEach((r) => r.addEventListener('change', () => {
    if (reduce.matches) return render(r.value);
    list.classList.add('swap');
    setTimeout(() => { render(r.value); requestAnimationFrame(() => list.classList.remove('swap')); }, 160);
  }));
})();
