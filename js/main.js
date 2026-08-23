/* main.js — wires the site together.

   Each step is isolated: a failure in one must never stop the rest, because
   most of them are decorative and one of them (initBoot) owns an overlay
   covering the whole page. */

import { initCity } from './city.js';
import { initNetwork } from './network.js';
import { initReveal, initRail, initTheme, initEggs, initMisc } from './ui.js';
import { initPaiMap } from './paimap.js';

function run(name, fn) {
  try { fn(); }
  catch (err) { console.error(`[init] ${name} failed:`, err); }
}

run('theme', initTheme);   // before the city, so the first sky paint is correct
run('city', initCity);
run('network', initNetwork);
run('reveal', initReveal);
run('rail', initRail);
run('eggs', initEggs);
run('misc', initMisc);
run('paimap', initPaiMap);
