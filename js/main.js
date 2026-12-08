// Entry point. Every section reads from data/site-data.json, so new roles,
// places or skills only need a JSON edit.
//
// TODO confirm: these items have inferred dates (marked "confirm": true in the JSON).
// Check them before the site is shared widely:
//   residences: baerum (2019-08 to 2022-06), wpb_keiser (start 2022-08), miami (2025-06 to 2026-09)
//   timeline:   nadderud, coach (Jan 2019 to Dec 2020), keiser (start Aug 2022),
//               autoshow (month in 2024), bridge (start Jun 2025), pba (start Aug 2026),
//               portfolio (start year unknown, so it has no bar yet)
// The browser console also lists them on load (see logConfirmItems below).

import { renderHeader } from './header.js';
import { renderTimeline } from './timeline.js';
import { renderMap } from './map.js';
import { renderSkills } from './skills.js';
import { renderBreakdown } from './breakdown.js';
import { renderProjects } from './projects.js';

function logConfirmItems(data) {
  const items = [...data.residences, ...data.timeline].filter((d) => d.confirm);
  console.info(
    `TODO confirm: ${items.length} items have inferred dates:`,
    items.map((d) => d.id || d.place).join(', ')
  );
}

async function init() {
  const res = await fetch('data/site-data.json');
  if (!res.ok) throw new Error(`Could not load data (${res.status})`);
  const data = await res.json();

  // Chart.js defaults, so every chart shares one look.
  if (window.Chart) {
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
    Chart.defaults.font.size = 12;
    Chart.defaults.color = '#5b6878';
    Chart.defaults.borderColor = '#e4e8ee';
  }

  renderHeader(data);
  renderTimeline(data, document.getElementById('tl'));
  renderMap(data);
  renderSkills(data);
  renderBreakdown(data);
  renderProjects(data);
  logConfirmItems(data);
}

init().catch((err) => {
  console.error(err);
  document.querySelector('main').prepend(
    Object.assign(document.createElement('p'), {
      className: 'load-error',
      textContent: 'The data file could not be loaded. If you opened this file directly, run a local server instead (see README).',
    })
  );
});
