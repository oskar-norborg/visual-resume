// Months involved in each area, computed from the timeline so it stays current.
// Overlapping items in the same area count once per month.
import { el, unionMonths, fmtDuration } from './util.js';

const BAR_COLOR = '#33475e';

export function renderBreakdown(data) {
  // Areas with no dated items (for example Investing until its start year is known) are left out.
  const areas = [...new Set(data.timeline.map((t) => t.area))]
    .map((area) => ({ area, months: unionMonths(data.timeline.filter((t) => t.area === area)).size }))
    .filter((a) => a.months > 0)
    .sort((a, b) => b.months - a.months);

  const canvas = document.getElementById('areas-chart');
  new Chart(canvas, {
    type: 'bar',
    data: {
      labels: areas.map((a) => a.area),
      datasets: [{
        data: areas.map((a) => a.months),
        backgroundColor: BAR_COLOR,
        borderRadius: 4,
        borderSkipped: 'start',
        barThickness: 18,
      }],
    },
    options: {
      indexAxis: 'y',
      maintainAspectRatio: false,
      layout: { padding: { right: 56 } },
      scales: {
        x: { beginAtZero: true, grid: { color: '#eef1f5' }, border: { display: false }, title: { display: true, text: 'Months' } },
        y: { grid: { display: false }, ticks: { color: '#1c2b3a', font: { size: 13 } } },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1c2b3a',
          callbacks: { label: (ctx) => ` ${ctx.parsed.x} months (${fmtDuration(ctx.parsed.x)})` },
        },
      },
    },
    plugins: [endLabels],
  });

  document.getElementById('areas-table').append(
    el('table', {},
      el('thead', {}, el('tr', {}, el('th', {}, 'Area'), el('th', {}, 'Months'))),
      el('tbody', {}, ...areas.map((a) => el('tr', {}, el('th', { scope: 'row' }, a.area), el('td', {}, a.months)))))
  );

  renderCountrySplit(data);
}

// Writes the month count at the end of each bar.
const endLabels = {
  id: 'endLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = `600 12px ${Chart.defaults.font.family}`;
    ctx.fillStyle = '#1c2b3a';
    ctx.textBaseline = 'middle';
    chart.getDatasetMeta(0).data.forEach((bar, i) => {
      ctx.fillText(`${chart.data.datasets[0].data[i]} mo`, bar.x + 8, bar.y);
    });
    ctx.restore();
  },
};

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
