// Months involved in each area, computed from the timeline so it stays current.
// Overlapping items in the same area count once per month. Months after today
// (for example the rest of the MBA) are drawn hatched as "planned", like the timeline.
import { el, unionMonths, fmtDuration, todayIdx, TYPE_COLORS, TYPE_LABELS } from './util.js';

/** Months per area, split into months up to today and planned months after it. */
export function areaMonths(data) {
  const now = todayIdx();
  return [...new Set(data.timeline.map((t) => t.area))]
    .map((area) => {
      const items = data.timeline.filter((t) => t.area === area);
      const all = [...unionMonths(items)];
      const types = items.map((t) => t.type);
      const type = types.sort((a, b) => types.filter((x) => x === b).length - types.filter((x) => x === a).length)[0];
      return { area, type, past: all.filter((m) => m <= now).length, planned: all.filter((m) => m > now).length };
    })
    .filter((a) => a.past + a.planned > 0)
    .sort((a, b) => (b.past + b.planned) - (a.past + a.planned));
}

/** Diagonal-stripe fill in a given color, matching the timeline's "planned" bars. */
function hatch(color) {
  const c = document.createElement('canvas');
  c.width = c.height = 8;
  const g = c.getContext('2d');
  g.strokeStyle = color;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-2, 10); g.lineTo(10, -2);
  g.moveTo(-2, 2); g.lineTo(2, -2);
  g.moveTo(6, 10); g.lineTo(10, 6);
  g.stroke();
  return g.createPattern(c, 'repeat');
}

const label = (a) => `${a.past} mo${a.planned ? ` + ${a.planned} planned` : ''}`;

export function renderBreakdown(data) {
  const areas = areaMonths(data);
  const color = (a) => TYPE_COLORS[a.type];

  // Legend, matching the timeline's
  const types = ['education', 'work', 'project'].filter((t) => areas.some((a) => a.type === t));
  const box = document.getElementById('areas-chart').closest('.chart-card');
  box.prepend(el('div', { class: 'legend' },
    ...types.map((t) => el('span', { class: 'legend-item' }, el('span', { class: 'swatch', style: `background:${TYPE_COLORS[t]}` }), TYPE_LABELS[t])),
    areas.some((a) => a.planned) ? el('span', { class: 'legend-item' }, el('span', { class: 'swatch swatch--planned' }), 'Planned') : null));

  const canvas = document.getElementById('areas-chart');
  new Chart(canvas, {
    type: 'bar',
    data: {
      labels: areas.map((a) => a.area),
      datasets: [
        {
          label: 'Months to date',
          data: areas.map((a) => a.past),
          backgroundColor: areas.map(color),
          borderRadius: areas.map((a) => (a.planned ? 0 : 4)),
          borderSkipped: 'start',
          barThickness: 18,
        },
        {
          label: 'Planned months',
          data: areas.map((a) => a.planned),
          backgroundColor: areas.map((a) => hatch(color(a))),
          borderColor: areas.map(color),
          borderWidth: 1,
          borderRadius: 4,
          borderSkipped: 'start',
          barThickness: 18,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      maintainAspectRatio: false,
      layout: { padding: { right: 118 } },
      scales: {
        x: { stacked: true, beginAtZero: true, grid: { color: '#eef1f5' }, border: { display: false }, title: { display: true, text: 'Months' } },
        y: { stacked: true, grid: { display: false }, ticks: { color: '#1c2b3a', font: { size: 13 } } },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1c2b3a',
          filter: (item) => item.parsed.x > 0,
          callbacks: {
            label: (ctx) => ctx.datasetIndex === 0
              ? ` ${ctx.parsed.x} months to date (${fmtDuration(ctx.parsed.x)})`
              : ` ${ctx.parsed.x} planned months`,
          },
        },
      },
    },
    plugins: [endLabels(areas)],
  });

  document.getElementById('areas-table').append(
    el('table', {},
      el('thead', {}, el('tr', {}, el('th', {}, 'Area'), el('th', {}, 'Type'), el('th', {}, 'Months to date'), el('th', {}, 'Planned'), el('th', {}, 'Total'))),
      el('tbody', {}, ...areas.map((a) => el('tr', {},
        el('th', { scope: 'row' }, a.area), el('td', {}, TYPE_LABELS[a.type]), el('td', {}, a.past), el('td', {}, a.planned || '–'), el('td', {}, a.past + a.planned)))))
  );

  renderCountrySplit(data);
}

// Writes "74 mo + 7 planned" at the end of each bar.
const endLabels = (areas) => ({
  id: 'endLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = `600 12px ${Chart.defaults.font.family}`;
    ctx.fillStyle = '#1c2b3a';
    ctx.textBaseline = 'middle';
    chart.getDatasetMeta(1).data.forEach((bar, i) => {
      ctx.fillText(label(areas[i]), bar.x + 8, bar.y);
    });
    ctx.restore();
  },
});

// Months lived in Norway vs. the U.S., as one segmented bar.
function renderCountrySplit(data) {
  const byPlace = Object.fromEntries(data.places.map((p) => [p.id, p.country]));
  const names = { NO: 'Norway', US: 'United States' };
  const colors = { NO: '#2f6db3', US: '#128a6f' };
  const counts = ['NO', 'US'].map((c) => ({
    c,
    months: unionMonths(data.residences.filter((r) => byPlace[r.place] === c)).size,
  }));
  const total = counts.reduce((s, d) => s + d.months, 0);
  const first = [...data.residences].sort((a, b) => a.start.localeCompare(b.start))[0];

  const root = document.getElementById('country-split');
  root.append(
    el('div', { class: 'split-bar', role: 'img', 'aria-label': counts.map((d) => `${names[d.c]} ${d.months} months`).join(', ') },
      ...counts.map((d) => el('span', { style: `flex:${d.months};background:${colors[d.c]}` }))),
    el('div', { class: 'split-legend' },
      ...counts.map((d) => el('div', {},
        el('span', { class: 'swatch', style: `background:${colors[d.c]}` }),
        el('span', { class: 'split-name' }, names[d.c]),
        el('span', { class: 'split-val' }, `${d.months} mo`),
        el('span', { class: 'muted' }, ` · ${Math.round((d.months / total) * 100)}%`)))),
    el('p', { class: 'note' }, `Since ${new Date(first.start + '-01T12:00').toLocaleString('en-US', { month: 'short', year: 'numeric' })}. Counts the places I lived, not trips.`)
  );
}
