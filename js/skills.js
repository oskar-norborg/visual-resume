// Skills over time as small multiples: one line chart per skill group,
// so no chart has more than three lines.
import { el, wrap, SERIES_COLORS, SERIES_POINTS } from './util.js';

const LEVELS = ['None', 'First exposure', 'Used it', 'Regular use', 'Strong', 'Core strength'];

export function renderSkills(data) {
  const { years, series } = data.skills;
  const grid = document.getElementById('skills-grid');
  const groups = [...new Set(series.map((s) => s.group))];

  document.getElementById('scale-key').textContent =
    'Scale: ' + LEVELS.slice(1).map((l, i) => `${i + 1} ${l.toLowerCase()}`).join(', ') + '.';

  for (const group of groups) {
    const rows = series.filter((s) => s.group === group);
    const canvas = el('canvas', { role: 'img', 'aria-label': `${group} skills by year` });
    grid.append(el('div', { class: 'chart-card' },
      el('h3', {}, group),
      el('div', { class: 'chart-box chart-box--skill' }, canvas)));

    new Chart(canvas, {
      type: 'line',
      data: {
        labels: years,
        datasets: rows.map((s, i) => ({
          label: s.skill,
          data: s.levels,
          evidence: s.evidence,
          borderColor: SERIES_COLORS[i],
          backgroundColor: SERIES_COLORS[i],
          pointStyle: SERIES_POINTS[i],
          borderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBorderColor: '#fff',
          pointBorderWidth: 1.5,
          tension: 0,
        })),
      },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: 'nearest', intersect: false },
        layout: { padding: { top: 4 } },
        scales: {
          y: {
            min: 0, max: 5,
            ticks: { stepSize: 1 },
            grid: { color: '#eef1f5' },
            border: { display: false },
          },
          x: { grid: { display: false } },
        },
        plugins: {
          legend: {
            position: 'bottom',
            align: 'start',
            labels: { usePointStyle: true, pointStyleWidth: 12, boxHeight: 8, padding: 12 },
          },
          tooltip: {
            backgroundColor: '#1c2b3a',
            padding: 10,
            boxPadding: 4,
            callbacks: {
              label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y} (${LEVELS[ctx.parsed.y].toLowerCase()})`,
              afterLabel: (ctx) => wrap(ctx.dataset.evidence).map((l) => `   ${l}`),
            },
          },
        },
      },
    });
  }

  // Table view of the same numbers
  document.getElementById('skills-table').append(
    el('table', {},
      el('thead', {}, el('tr', {}, el('th', {}, 'Skill'), ...years.map((y) => el('th', {}, y)))),
      el('tbody', {}, ...series.map((s) =>
        el('tr', {}, el('th', { scope: 'row' }, s.skill), ...s.levels.map((v) => el('td', {}, v))))))
  );
}
