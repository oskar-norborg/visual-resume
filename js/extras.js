// Story chapters, toolkit, investing method and bookshelf.
import { el } from './util.js';

const NS = 'http://www.w3.org/2000/svg';

/** Numbers the sections in page order (01, 02, ...), so adding one needs no renumbering. */
export function numberSections() {
  document.querySelectorAll('main .section-num').forEach((n, i) => { n.textContent = String(i + 1).padStart(2, '0'); });
}

export function renderStory(data) {
  const list = document.getElementById('story-list');
  if (!list || !data.story) return;
  data.story.forEach((c, i) => {
    list.append(el('li', { class: 'chapter' },
      el('span', { class: 'chapter-num' }, String(i + 1).padStart(2, '0')),
      el('span', { class: 'chapter-years' }, c.years),
      el('p', { class: 'chapter-text' }, c.text),
      el('span', { class: 'chapter-place' }, c.place)));
  });
}

export function renderTools(data) {
  const list = document.getElementById('tools');
  if (!list || !data.tools) return;
  list.append(...data.tools.map((t) => el('li', {}, el('span', { class: 'tool-name' }, t.name), el('span', { class: 'tool-note' }, t.note))));
}

export function renderInvesting(data) {
  const root = document.getElementById('invest');
  const inv = data.investing;
  if (!root || !inv) return;

  // Schematic of a core-satellite setup. Not to scale: weights are private.
  const satellites = inv.sectors.filter((s) => !/fund/i.test(s));
  const S = 340, C = S / 2, RC = 78, RO = 132;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${S} ${S}`);
  svg.setAttribute('class', 'cs-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Core-satellite schematic: a core of ${inv.core.toLowerCase()}, with satellites in ${satellites.join(', ').toLowerCase()}. Not to scale.`);
  const add = (tag, attrs, text) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text) n.textContent = text;
    svg.append(n);
    return n;
  };
  add('circle', { cx: C, cy: C, r: RO, class: 'cs-orbit' });
  satellites.forEach((s, i) => {
    const a = -Math.PI / 2 + (i / satellites.length) * Math.PI * 2;
    const x = C + Math.cos(a) * RO, y = C + Math.sin(a) * RO;
    add('line', { x1: C + Math.cos(a) * RC, y1: C + Math.sin(a) * RC, x2: x, y2: y, class: 'cs-spoke' });
    add('circle', { cx: x, cy: y, r: 26, class: 'cs-sat' });
    add('text', { x, y: y + 0.5, class: 'cs-sat-label', 'dominant-baseline': 'middle' }, s);
  });
  add('circle', { cx: C, cy: C, r: RC, class: 'cs-core' });
  add('text', { x: C, y: C - 12, class: 'cs-core-k' }, 'CORE');
  add('text', { x: C, y: C + 8, class: 'cs-core-v' }, 'Global');
  add('text', { x: C, y: C + 26, class: 'cs-core-v' }, 'index funds');

  const tickers = el('div', { class: 'tickers', role: 'img', 'aria-label': `${inv.tickers_tracked} tickers tracked` },
    ...Array.from({ length: inv.tickers_tracked }, (_, i) => el('span', { style: `--i:${i}` })));

  root.append(
    el('div', { class: 'invest-card invest-card--diagram' },
      el('p', { class: 'invest-k' }, inv.approach),
      svg,
      el('p', { class: 'invest-legend' },
        el('span', { class: 'cs-key cs-key--core' }), `Core: ${inv.core}`),
      el('p', { class: 'invest-legend' },
        el('span', { class: 'cs-key cs-key--sat' }), `Satellites: ${inv.satellite.charAt(0).toLowerCase() + inv.satellite.slice(1)}, by sector`),
      el('p', { class: 'note' }, 'A schematic, not to scale. Weights stay private.')),
    el('div', { class: 'invest-card' },
      el('p', { class: 'invest-k' }, 'Rules for the active part'),
      el('ol', { class: 'rules' }, ...inv.rules.map((r) => el('li', {}, r)))),
    el('div', { class: 'invest-card' },
      el('p', { class: 'invest-k' }, 'Coverage'),
      el('p', { class: 'invest-big' }, String(inv.tickers_tracked)),
      el('p', { class: 'invest-label' }, 'tickers tracked to date, one square each'),
      tickers,
      el('ul', { class: 'mini-chips' }, ...inv.markets.map((m) => el('li', {}, m))),
      el('p', { class: 'invest-label invest-label--gap' }, inv.theses + '.')));
}

const SHELF_COLORS = {
  Investing: '#8a6a1f',
  Mind: '#2f6db3',
  People: '#b8561f',
  Work: '#0f7a62',
  Philosophy: '#2a3442',
  Fiction: '#6e4a86',
};

export function renderShelf(data) {
  const root = document.getElementById('bookshelf');
  if (!root || !data.books) return;
  const shelves = [...new Set(data.books.map((b) => b.shelf))];
  root.append(...shelves.map((name) => {
    const books = data.books.filter((b) => b.shelf === name);
    return el('div', { class: 'shelf-group', style: `--c:${SHELF_COLORS[name] || '#2a3442'}` },
      el('div', { class: 'spines' }, ...books.map((b) =>
        el('button', { type: 'button', class: 'spine', 'aria-label': `${b.title} by ${b.author}` },
          el('span', { class: 'spine-title' }, b.title),
          el('span', { class: 'spine-author', role: 'tooltip' }, b.author)))),
      el('p', { class: 'shelf-name' }, name, el('span', {}, ` ${books.length}`)));
  }));
}
