// "Impact in numbers": big-number cards. Each card has either a row of unit dots
// (one dot = one unit, so the count is visible at a glance) or a simple meter.
import { el, TYPE_COLORS } from './util.js';

export function renderImpact(data) {
  const grid = document.getElementById('impact-grid');
  if (!grid || !data.impact) return;

  data.impact.forEach((card, i) => {
    let visual = null;
    if (card.dots) {
      visual = el('div', { class: `dots dots--${card.dots.size || 'md'}`, role: 'img', 'aria-label': card.note },
        ...Array.from({ length: card.dots.count }, (_, k) => el('span', { style: `--i:${k}` })));
    } else if (card.meter) {
      const pct = (card.meter.value / card.meter.max) * 100;
      visual = el('div', { class: 'meter', role: 'img', 'aria-label': `${card.meter.value} out of ${card.meter.max}` },
        el('div', { class: 'meter-track' }, el('span', { class: 'meter-fill', style: `--w:${pct}%` })),
        el('div', { class: 'meter-scale' }, el('span', {}, '0'), el('span', {}, card.meter.max.toFixed(2))));
    }

    grid.append(el('article', { class: `impact-card impact-card--${i < 2 ? 'wide' : 'narrow'}`, style: `--c:${TYPE_COLORS[card.type]}` },
      el('p', { class: 'impact-kicker' }, el('span', { class: 'swatch' }), card.kicker),
      el('p', { class: 'impact-value' }, card.value),
      el('p', { class: 'impact-label' }, card.label),
      el('div', { class: 'impact-visual' }, visual),
      el('p', { class: 'impact-note' }, card.note)));
  });
}
