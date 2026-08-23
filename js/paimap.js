/* paimap.js: interactive tile map of state political alignment by election cycle.
   Data: assets/data/pai.json (built by scripts/build_pai.py).
   Colour = partisan lean of the state's offices (red R, blue D); hover = PAI vs the sitting president. */

const GRID = {AK:[0,0],ME:[11,0],VT:[10,1],NH:[11,1],WA:[1,2],ID:[2,2],MT:[3,2],ND:[4,2],MN:[5,2],IL:[6,2],WI:[7,2],MI:[8,2],NY:[9,2],RI:[10,2],MA:[11,2],
OR:[1,3],NV:[2,3],WY:[3,3],SD:[4,3],IA:[5,3],IN:[6,3],OH:[7,3],PA:[8,3],NJ:[9,3],CT:[10,3],
CA:[1,4],UT:[2,4],CO:[3,4],NE:[4,4],MO:[5,4],KY:[6,4],WV:[7,4],VA:[8,4],MD:[9,4],DE:[10,4],
AZ:[2,5],NM:[3,5],KS:[4,5],AR:[5,5],TN:[6,5],NC:[7,5],SC:[8,5],
OK:[4,6],LA:[5,6],MS:[6,6],AL:[7,6],GA:[8,6],
HI:[0,7],TX:[4,7],FL:[9,7]};
const T = 42, G = 4, X0 = 22, Y0 = 14;
const NS = 'http://www.w3.org/2000/svg';

function lean(rep, dem) {
  // rep/dem-aligned PAI scores in [0,1] -> colour. Even split is neutral grey; ends saturate.
  const t = rep - dem; // -1 blue .. +1 red
  const a = Math.min(1, Math.abs(t));
  const [r, g, b] = t >= 0 ? [214, 49, 78] : [46, 110, 227];
  return `rgba(${r},${g},${b},${0.18 + 0.72 * a})`;
}

export async function initPaiMap() {
  const host = document.getElementById('paimap');
  if (!host) return;
  let data;
  try { data = await (await fetch('assets/data/pai.json')).json(); }
  catch { return; }
  const years = data.years;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${X0 + 12 * (T + G) + 16} ${Y0 + 8 * (T + G) + 8}`);
  svg.setAttribute('class', 'dgm paimap');
  svg.setAttribute('role', 'img');
  const tiles = {};
  for (const [st, [c, r]] of Object.entries(GRID)) {
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'st');
    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('x', X0 + c * (T + G)); rect.setAttribute('y', Y0 + r * (T + G));
    rect.setAttribute('width', T); rect.setAttribute('height', T); rect.setAttribute('rx', 6);
    const tx = document.createElementNS(NS, 'text');
    tx.setAttribute('x', X0 + c * (T + G) + T / 2); tx.setAttribute('y', Y0 + r * (T + G) + T / 2 + 4);
    tx.textContent = st;
    const title = document.createElementNS(NS, 'title');
    g.append(title, rect, tx); svg.append(g);
    tiles[st] = { rect, tx, title };
  }

  const ui = document.createElement('div'); ui.className = 'pai-ui';
  ui.innerHTML = `
    <div class="pai-pres"><span class="pai-party"></span><span class="pai-name"></span><span class="pai-year"></span></div>
    <input class="pai-slider" type="range" min="0" max="${years.length - 1}" step="1" value="${years.indexOf(2016) >= 0 ? years.indexOf(2016) : years.length - 1}" aria-label="Election year">
    <div class="pai-legend"><span class="d">Democratic</span><span class="bar"></span><span class="r">Republican</span></div>
    <p class="pai-note" aria-live="polite"></p>`;
  host.append(svg, ui);

  const slider = ui.querySelector('.pai-slider');
  const name = ui.querySelector('.pai-name'), party = ui.querySelector('.pai-party'),
        year = ui.querySelector('.pai-year'), note = ui.querySelector('.pai-note');

  const DEFAULT_NOTE = 'Hover a state for its PAI breakdown';
  let cur = +slider.value, hover = null;

  function describe(st, i) {
    const y = years[i], p = data.presidents[String(y)], row = data.states[st][i];
    const pick = a => a[p.party === 'R' ? 1 : 0];
    const lab = v => v == null ? 'n/a' : v === 'T' ? 'tied' : v;
    const parts = [
      `Senators ${pick(row.sen)}/${row.sen[2]}`,
      `House ${pick(row.hse)}/${row.hse[2]}`,
      `Governor ${lab(row.gov)}`,
      row.ss == null && row.sh == null ? 'Legislature nonpartisan' : `Legislature ${lab(row.ss)}/${lab(row.sh)}`,
    ];
    return `${st} \u00b7 PAI ${data.pai[st][i].toFixed(2)} \u00b7 ${parts.join(' \u00b7 ')}`;
  }

  function render(i) {
    cur = i;
    const y = years[i]; const p = data.presidents[String(y)];
    name.textContent = p.name; year.textContent = `after the ${y} election`;
    party.textContent = p.party; party.dataset.party = p.party;
    for (const st of Object.keys(GRID)) {
      const rep = data.rep[st]?.[i], dem = data.dem[st]?.[i];
      const t = tiles[st];
      if (rep == null) { t.rect.style.fill = ''; t.rect.classList.add('nodata'); t.title.textContent = `${st}: no data`; continue; }
      t.rect.classList.remove('nodata');
      t.rect.style.fill = lean(rep, dem);
      t.title.textContent = describe(st, i);
    }
    note.textContent = hover ? describe(hover, i) : DEFAULT_NOTE;
  }
  for (const [st, t] of Object.entries(tiles)) {
    const g = t.rect.parentNode;
    g.addEventListener('pointerenter', () => { hover = st; note.textContent = describe(st, cur); });
    g.addEventListener('pointerleave', () => { hover = null; note.textContent = DEFAULT_NOTE; });
  }
  slider.addEventListener('input', () => render(+slider.value));
  render(+slider.value);
}
