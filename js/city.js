/* ============================================================
   city.js — the fixed sky gradient behind the node network.

   The per-section scenery lives in scenes.js. This file owns only
   what is genuinely global — the sky behind everything, and its
   dusk-to-dawn arc across the scroll.
   ============================================================ */

/* Deterministic RNG so the skyline is the same on every load.
   A city that reshuffles on refresh reads as noise, not a place. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ---------------- sky phases ---------------- */

/* The scroll is a trip north through the city: night over the Delaware,
   into Center City, down Broad Street, a South Philly garage, then dawn
   breaking over the Schuylkill. Midnight green holds the whole night half. */
/* A slow deepening down the page rather than a journey — the illustrated
   city is gone, so there is nothing left for a sunrise to mean. */
const PHASES = {
  dark: [
    { at: 0.00, top: [2, 14, 13],  mid: [3, 28, 25],  bot: [5, 40, 35],  glow: 0.34 },
    { at: 0.50, top: [3, 20, 18],  mid: [5, 40, 35],  bot: [9, 58, 50],  glow: 0.52 },
    { at: 1.00, top: [4, 26, 23],  mid: [8, 52, 45],  bot: [14, 74, 64], glow: 0.40 },
  ],
  light: [
    { at: 0.00, top: [226, 238, 234], mid: [238, 245, 242], bot: [246, 250, 248], glow: 0.10 },
    { at: 0.50, top: [216, 234, 229], mid: [232, 243, 239], bot: [244, 250, 247], glow: 0.14 },
    { at: 1.00, top: [222, 240, 235], mid: [236, 246, 243], bot: [248, 252, 250], glow: 0.10 },
  ],
};

const lerp = (a, b, t) => a + (b - a) * t;
const mixRGB = (a, b, t) =>
  `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;

function applySky(p) {
  const table = PHASES[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'];
  let i = 0;
  while (i < table.length - 2 && p > table[i + 1].at) i++;
  const a = table[i], b = table[i + 1];
  const t = Math.min(1, Math.max(0, (p - a.at) / (b.at - a.at)));

  const s = document.documentElement.style;
  s.setProperty('--sky-top', mixRGB(a.top, b.top, t));
  s.setProperty('--sky-mid', mixRGB(a.mid, b.mid, t));
  s.setProperty('--sky-bottom', mixRGB(a.bot, b.bot, t));
  s.setProperty('--city-glow', lerp(a.glow, b.glow, t).toFixed(3));
}

/* ---------------- init ---------------- */

export function initCity() {
  let ticking = false;
  let progress = 0;

  function readScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }

  function frame() {
    applySky(progress);
    ticking = false;
  }

  function onScroll() {
    readScroll();
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  readScroll();
  requestAnimationFrame(frame);

  // theme flips swap the whole phase table
  document.addEventListener('themechange', () => applySky(progress));
}
