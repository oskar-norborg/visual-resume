// "How my time flowed": a Sankey from country, to life stage, to area.
// Widths are activity-months up to today, counted the same way as the months chart:
// each area counts a month once, so overlapping areas each get their own month.
// Planned months (after today) are left out.
import { el, ym, todayIdx, endIdx, TYPE_COLORS } from './util.js';

const COUNTRY_NAMES = { NO: 'Norway', US: 'United States' };
const COUNTRY_COLOR = '#34414f';
const STAGE_COLOR = '#a8822c';

// Life stages by date range (inclusive month indexes are built from these strings).
const STAGES = [
  { name: 'High school & coaching 2019–22', from: '2019-01', to: '2022-07' },
  { name: 'Keiser 2022–25', from: '2022-08', to: '2025-05' },
  { name: 'Commercial finance 2025–26', from: '2025-06', to: '2026-07' },
  { name: 'MBA & building 2026–now', from: '2026-08', to: null },
];

/** Builds the two sets of flows (country → stage, stage → area) from the timeline. */
export function sankeyFlows(data) {
  const now = todayIdx();
  const countryOf = Object.fromEntries(data.places.map((p) => [p.id, p.country]));
  const stageOf = (m) => STAGES.find((s) => m >= ym(s.from) && (!s.to || m <= ym(s.to)));

  // One entry per (area, month): the first item that covers it decides the country.
  const cells = new Map();
  for (const t of data.timeline) {
    if (!t.start) continue;
    const country = t.place ? countryOf[t.place] : 'US'; // the portfolio has no place; it is run from the U.S.
    for (let m = ym(t.start); m <= Math.min(endIdx(t), now); m++) {
      const key = `${t.area}|${m}`;
      if (!cells.has(key)) cells.set(key, { area: t.area, type: t.type, month: m, country });
    }
  }

  const add = (map, from, to, extra = {}) => {
    const k = `${from}|${to}`;
    const f = map.get(k) || { from, to, flow: 0, ...extra };
    f.flow += 1;
    map.set(k, f);
  };
  const first = new Map();
  const second = new Map();
  const areaType = {};
  for (const c of cells.values()) {
    const stage = stageOf(c.month);
    if (!stage) continue;
    areaType[c.area] = c.type;
    add(first, COUNTRY_NAMES[c.country], stage.name);
    add(second, stage.name, c.area, { type: c.type });
  }
  return { first: [...first.values()], second: [...second.values()], areaType };
}

export function renderSankey(data) {
  const canvas = document.getElementById('sankey-chart');
  if (!canvas || !window.Chart) return;
  const { first, second, areaType } = sankeyFlows(data);
  const flows = [...first, ...second];

  const nodeColor = (key) => {
    if (Object.values(COUNTRY_NAMES).includes(key)) return COUNTRY_COLOR;
    if (STAGES.some((s) => s.name === key)) return STAGE_COLOR;
    return TYPE_COLORS[areaType[key]] || COUNTRY_COLOR;
  };
  const withAlpha = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');

  // Columns and order: countries, then stages in time order, then areas largest first.
  const areaTotals = {};
  for (const f of second) areaTotals[f.to] = (areaTotals[f.to] || 0) + f.flow;
  const areas = Object.keys(areaTotals).sort((a, b) => areaTotals[b] - areaTotals[a]);
  const column = {};
  const priority = {};
  Object.values(COUNTRY_NAMES).forEach((n, i) => { column[n] = 0; priority[n] = i; });
  STAGES.forEach((s, i) => { column[s.name] = 1; priority[s.name] = i; });
  areas.forEach((a, i) => { column[a] = 2; priority[a] = i; });

  // Node labels carry their totals, e.g. "Norway · 67 activity-mo".
  const totals = {};
  for (const f of flows) {
    totals[f.from] = (totals[f.from] || 0) + f.flow;
    totals[f.to] = (totals[f.to] || 0) + (column[f.to] === 2 ? f.flow : 0);
  }
  for (const f of first) totals[f.to] = (totals[f.to] || 0); // stages: outflow already counted
  const labels = Object.fromEntries(Object.keys(column).map((k) => [k, `${k} · ${totals[k]} activity-mo`]));

  new Chart(canvas, {
    type: 'sankey',
    data: {
      datasets: [{
        data: flows,
        column,
        priority,
        labels,
        colorFrom: (c) => nodeColor(c.raw?.from),
        colorTo: (c) => nodeColor(c.raw?.to),
        flowColor: (c) => (c.raw?.type ? withAlpha(TYPE_COLORS[c.raw.type], 0.55) : withAlpha(COUNTRY_COLOR, 0.22)),
        hoverFlowColor: (c) => (c.raw?.type ? withAlpha(TYPE_COLORS[c.raw.type], 0.85) : withAlpha(COUNTRY_COLOR, 0.45)),
        borderWidth: 0,
        nodeWidth: 12,
        nodePadding: 14,
        size: 'max',
        modeX: 'edge',
        color: '#1c2b3a',
        font: { size: matchMedia('(max-width: 760px)').matches ? 11.5 : 12.5, family: Chart.defaults.font.family },
      }],
    },
    options: {
      maintainAspectRatio: false,
      layout: { padding: { top: 6, bottom: 6, left: 4, right: 4 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1c2b3a',
          callbacks: {
            title: () => '',
            label: (ctx) => {
              const r = ctx.raw;
              return r ? ` ${r.from} → ${r.to}: ${r.flow} activity-months` : '';
            },
          },
        },
      },
    },
  });

  // Table view
  const total = second.reduce((s, f) => s + f.flow, 0);
  const rows = [
    ...first.map((f) => ['Country → stage', f.from, f.to, f.flow]),
    ...second.map((f) => ['Stage → area', f.from, f.to, f.flow]),
  ];
  document.getElementById('sankey-table').append(
    el('table', {},
      el('thead', {}, el('tr', {}, el('th', {}, 'Step'), el('th', {}, 'From'), el('th', {}, 'To'), el('th', {}, 'Activity-months'))),
      el('tbody', {}, ...rows.map(([step, from, to, n]) => el('tr', {}, el('td', {}, step), el('th', { scope: 'row' }, from), el('td', {}, to), el('td', {}, n)))),
      el('tfoot', {}, el('tr', {}, el('th', { scope: 'row', colspan: '3' }, 'Total activity-months, all areas'), el('td', {}, total)))));
}
