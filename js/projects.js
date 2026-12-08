// Projects: one featured card (the Command Center) and a grid of the rest, plus the languages strip.
import { el, ym, fmtRange, linkText, TYPE_COLORS } from './util.js';

const FEATURED = 'command-center';

export function renderProjects(data) {
  const grid = document.getElementById('projects-grid');
  const stats = data.project_stats_command_center;

  // The portfolio has its own section ("How I invest"), so it is not repeated here.
  const projects = data.timeline
    .filter((t) => t.type === 'project' && t.start && t.id !== 'portfolio')
    .sort((a, b) => ym(b.start) - ym(a.start));

  const featured = projects.find((p) => p.id === FEATURED);
  if (featured) grid.append(featuredCard(featured, stats));

  for (const p of projects.filter((p) => p !== featured)) {
    const [name, ...rest] = p.title.split(': ');
    grid.append(el('article', { class: 'project', style: `--c:${TYPE_COLORS.project}` },
      el('p', { class: 'project-when' }, fmtRange(p)),
      el('h3', {}, name),
      rest.length ? el('p', { class: 'project-sub' }, rest.join(': ')) : null,
      el('p', { class: 'project-desc' }, p.details[0]),
      p.details[1] && p.id !== 'visual-resume' ? el('p', { class: 'project-desc project-desc--soft' }, p.details[1]) : null,
      p.links ? el('p', { class: 'project-links' }, ...p.links.map((u) => el('a', { href: u, target: '_blank', rel: 'noopener' }, `${linkText(u)} ↗`))) : null));
  }

  for (const p of data.other_projects || []) {
    grid.append(el('article', { class: 'project project--quiet', style: `--c:${TYPE_COLORS.project}` },
      el('p', { class: 'project-when' }, String(p.year)),
      el('h3', {}, p.title),
      el('p', { class: 'project-desc' }, p.details)));
  }

  document.getElementById('langs').append(
    ...data.languages.map((l) => el('li', {}, el('span', { class: 'lang-name' }, l.name), el('span', { class: 'lang-level' }, l.level)))
  );
}

function featuredCard(p, stats) {
  const figures = stats ? [
    [stats.automated_tests.toLocaleString('en-US'), 'automated tests'],
    [stats.weekday_closes_published.split(' (')[0], 'weekday closes reported, Sep to Nov 2026'],
    [stats.markets.length, `markets: ${stats.markets.join(', ')}`],
  ] : [];
  return el('article', { class: 'feature' },
    el('div', { class: 'feature-main' },
      el('p', { class: 'feature-k' }, el('span', { class: 'live-dot' }), `Featured project · ${fmtRange(p)}`),
      el('h3', { class: 'feature-title' }, p.title),
      el('ul', { class: 'feature-list' }, ...p.details.map((d) => el('li', {}, d))),
      p.links ? el('p', { class: 'feature-links' }, ...p.links.map((u) => el('a', { class: 'btn btn--primary', href: u, target: '_blank', rel: 'noopener' }, 'Open the public demo ↗'))) : null),
    el('div', { class: 'feature-side', 'aria-label': 'Project figures' },
      ...figures.map(([n, l]) => el('div', { class: 'feature-stat' }, el('span', { class: 'feature-num' }, n), el('span', { class: 'feature-label' }, l)))));
}
