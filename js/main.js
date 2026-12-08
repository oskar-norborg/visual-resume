// Entry point. Every section reads from data/site-data.json, so new roles,
// places or skills only need a JSON edit.
//
// TODO confirm: these items have inferred dates (marked "confirm": true in the JSON).
// Check them before the site is shared widely:
//   residences: oslo (2019-08 to 2022-06), wpb_keiser (start 2022-08)
//   timeline:   nadderud, coach (Jan 2019 to Dec 2020), keiser (start Aug 2022),
//               bridge (start Jun 2025), pba (start Aug 2026)
// The browser console also lists them on load (see logConfirmItems below).

import { renderHeader } from './header.js';
import { renderTimeline } from './timeline.js';
import { renderMap } from './map.js';
import { renderSkills } from './skills.js';
import { renderBreakdown } from './breakdown.js';
import { renderProjects } from './projects.js';
import { renderImpact } from './impact.js';
import { renderNetwork } from './network.js';
import { numberSections, renderStory, renderTools, renderInvesting, renderShelf } from './extras.js';

function logConfirmItems(data) {
  const items = [...data.residences, ...data.timeline].filter((d) => d.confirm);
  console.info(
    `TODO confirm: ${items.length} items have inferred dates:`,
    items.map((d) => d.id || d.place).join(', ')
  );
}

// Cards fade up as they scroll into view. Skipped when the visitor prefers less motion.
function setupReveal() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const targets = document.querySelectorAll('.section-head, .impact-card, .tl, .map-layout, .chart-card, .project, .net-layout, .chapter, .invest-card, .shelf-group');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  targets.forEach((t) => { t.classList.add('reveal'); io.observe(t); });
}

// Highlights the top-bar link of the section on screen.
function setupActiveNav() {
  const links = [...document.querySelectorAll('.topbar-links a')];
  const byId = Object.fromEntries(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach((a) => a.classList.toggle('active', a === byId[e.target.id]));
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  Object.keys(byId).forEach((id) => { const s = document.getElementById(id); if (s) io.observe(s); });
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

  numberSections();
  renderHeader(data);
  renderStory(data);
  renderImpact(data);
  renderTimeline(data, document.getElementById('tl'));
  // The map loads its images only when it is about to scroll into view.
  const mapBox = document.getElementById('map');
  if ('IntersectionObserver' in window && mapBox) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); renderMap(data); }
    }, { rootMargin: '600px 0px' });
    io.observe(mapBox);
  } else renderMap(data);
  renderNetwork(data);
  renderSkills(data);
  renderBreakdown(data);
  renderProjects(data);
  renderTools(data);
  renderInvesting(data);
  renderShelf(data);
  logConfirmItems(data);
  setupReveal();
  setupActiveNav();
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
