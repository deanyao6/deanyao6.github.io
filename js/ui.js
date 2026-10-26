/* ============================================================
   ui.js — boot sequence, scroll reveals, rail, theme, eggs
   ============================================================ */

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- boot sequence ---------------- */

/* ---------------- scroll reveals ---------------- */

export function initReveal() {
  const items = document.querySelectorAll('.reveal, .portrait');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

  items.forEach((el) => io.observe(el));
}

/* ---------------- district rail ---------------- */

export function initRail() {
  const links = [...document.querySelectorAll('#rail a')];
  const sections = links
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);
  if (!sections.length) return;

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const i = sections.indexOf(e.target);
      links.forEach((a, j) => a.classList.toggle('is-active', i === j));
      if (i >= 0) links[i].setAttribute('aria-current', 'true');
    }
  }, { rootMargin: '-45% 0px -45% 0px' });

  sections.forEach((s) => io.observe(s));
}

/* ---------------- theme ---------------- */

export function initTheme() {
  const root = document.documentElement;
  const btn = document.getElementById('theme-toggle');

  const stored = localStorage.getItem('theme');
  if (stored) root.dataset.theme = stored;
  paint();

  function paint() {
    if (btn) btn.textContent = root.dataset.theme === 'light' ? '☀️' : '🌙';
  }

  btn?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', root.dataset.theme);
    paint();
    document.dispatchEvent(new Event('themechange'));
  });
}

/* ---------------- easter egg: konami → Phillies red takeover ---------------- */

export function initEggs() {
  const root = document.documentElement;

  /* --- konami → red armor mode --- */
  const CODE = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let pos = 0;
  window.addEventListener('keydown', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = key === CODE[pos] ? pos + 1 : (key === CODE[0] ? 1 : 0);
    if (pos === CODE.length) {
      pos = 0;
      root.dataset.armor = root.dataset.armor === 'on' ? 'off' : 'on';
    }
  });

}

/* ---------------- misc ---------------- */

export function initMisc() {
  // "Last updated" = date of the latest commit pushed to main
  const u = document.getElementById('updated');
  if (u) {
    fetch('https://api.github.com/repos/deanyao6/deanyao6.github.io/commits/main')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(c => {
        const d = new Date(c.commit.committer.date);
        u.textContent = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      })
      .catch(() => {});
  }
}
