/* ============================================================
   network.js — the background: a drifting node network on one
   fixed full-page canvas.

   Scroll is an input, not just a scrollbar position:
     · nodes sit at different depths and parallax at different rates
     · a focus band brightens whatever is level with your eyes
     · scroll VELOCITY energizes the field — links reach further and
       burn brighter while you move, then settle when you stop
     · pulses periodically run along edges, node to node

   Everything is drawn to one canvas, so the whole background costs a
   single compositor layer.
   ============================================================ */

const LINK = 132;          // base connection distance, px
const MAX_NODES = 116;

export function initNetwork() {
  const canvas = document.getElementById('net');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let dpr = 1, W = 0, H = 0;
  let nodes = [];
  const pointer = { x: -9999, y: -9999, active: false };
  const pulses = [];

  let scrollY = window.scrollY;
  let lastScrollY = scrollY;
  let energy = 0;            // 0..1, driven by scroll speed, decays

  function rand(a, b) { return a + Math.random() * (b - a); }

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const target = Math.min(MAX_NODES, Math.round((W * H) / 15000));
    nodes = Array.from({ length: target }, () => ({
      x: Math.random() * W,
      // extra vertical room so parallax never exposes an empty band
      y: rand(-0.25, 1.25) * H,
      vx: rand(-0.16, 0.16),
      vy: rand(-0.12, 0.12),
      r: rand(1.1, 2.6),
      depth: Math.random(),            // 0 = far, 1 = near
      phase: Math.random() * Math.PI * 2,
    }));
  }

  /* --- pulses: a bright dot running from one node to a neighbour --- */
  function spawnPulse() {
    if (!nodes.length || pulses.length > 5) return;
    const a = nodes[(Math.random() * nodes.length) | 0];
    let best = null, bestD = LINK * 1.2;
    for (const b of nodes) {
      if (b === a) continue;
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (best) pulses.push({ a, b: best, t: 0, speed: rand(0.010, 0.022) });
  }

  function css(name, fallback) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  }

  function frame(time) {
    // --- scroll energy -------------------------------------------------
    const dy = Math.abs(scrollY - lastScrollY);
    lastScrollY = scrollY;
    energy = Math.min(1, energy * 0.90 + Math.min(dy / 42, 1) * 0.55);

    const light = document.documentElement.dataset.theme === 'light';
    const accent = css('--cyan', '#19e0b4');
    const reach = LINK * (1 + energy * 0.38);      // links stretch while moving
    const baseAlpha = light ? 0.5 : 1;

    ctx.clearRect(0, 0, W, H);

    // --- position pass: drift + depth parallax -------------------------
    for (const n of nodes) {
      if (!reduced) { n.x += n.vx; n.y += n.vy; }
      if (n.x < -60) n.x = W + 60; else if (n.x > W + 60) n.x = -60;
      if (n.y < -0.3 * H) n.y = 1.3 * H; else if (n.y > 1.3 * H) n.y = -0.3 * H;

      const par = scrollY * (0.05 + n.depth * 0.22);
      n.sx = n.x;
      // wrap the parallaxed position into a band taller than the viewport
      n.sy = ((n.y - par) % (1.6 * H) + 1.6 * H) % (1.6 * H) - 0.3 * H;

      // whatever is level with the reader glows; the edges of the screen recede
      const d = (n.sy - H * 0.5) / (H * 0.34);
      n.focus = Math.exp(-0.5 * d * d);
    }

    // --- edges ---------------------------------------------------------
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.sx - b.sx, dy2 = a.sy - b.sy;
        const d2 = dx * dx + dy2 * dy2;
        if (d2 > reach * reach) continue;
        const d = Math.sqrt(d2);
        const near = 1 - d / reach;
        const f = (a.focus + b.focus) * 0.5;
        const alpha = near * (0.06 + f * 0.20 + energy * 0.16) * baseAlpha;
        if (alpha < 0.012) continue;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = accent;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
    }

    // --- pointer: the nearest nodes lean in ----------------------------
    if (pointer.active) {
      for (const n of nodes) {
        const dx = pointer.x - n.sx, dy2 = pointer.y - n.sy;
        const d = Math.hypot(dx, dy2);
        if (d < 190 && d > 1) {
          const pull = (1 - d / 190) * 0.5;
          ctx.globalAlpha = pull * 0.34 * baseAlpha;
          ctx.strokeStyle = accent;
          ctx.beginPath();
          ctx.moveTo(n.sx, n.sy);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
          n.boost = pull;
        } else n.boost = 0;
      }
    }

    // --- nodes ---------------------------------------------------------
    for (const n of nodes) {
      const twinkle = 0.72 + 0.28 * Math.sin(time * 0.0011 + n.phase);
      const a = (0.16 + n.focus * 0.5 + energy * 0.2 + (n.boost || 0)) * twinkle * baseAlpha;
      ctx.globalAlpha = Math.min(1, a);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(n.sx, n.sy, n.r * (0.7 + n.depth * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }

    // --- pulses --------------------------------------------------------
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.t += p.speed * (1 + energy);
      if (p.t >= 1) { pulses.splice(i, 1); continue; }
      const x = p.a.sx + (p.b.sx - p.a.sx) * p.t;
      const y = p.a.sy + (p.b.sy - p.a.sy) * p.t;
      const fade = Math.sin(Math.PI * p.t);
      ctx.globalAlpha = 0.85 * fade * baseAlpha;
      ctx.fillStyle = light ? '#0b7f6a' : '#8dffe4';
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.22 * fade * baseAlpha;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    if (!reduced) requestAnimationFrame(frame);
  }

  window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });
  window.addEventListener('resize', build, { passive: true });
  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true;
  }, { passive: true });
  window.addEventListener('pointerleave', () => { pointer.active = false; }, { passive: true });

  build();
  if (reduced) { frame(0); return; }
  requestAnimationFrame(frame);
  setInterval(() => { if (!document.hidden) spawnPulse(); }, 1100);
}
