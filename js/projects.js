// Project cards and the languages strip.
import { el, ym, fmtRange, linkText, TYPE_COLORS } from './util.js';

export function renderProjects(data) {
  const grid = document.getElementById('projects-grid');
  const stats = data.project_stats_command_center;

  // Newest first; the self-directed portfolio has no links or dates, so it stays in the timeline only.
  const projects = data.timeline
    .filter((t) => t.type === 'project' && t.start)
    .sort((a, b) => ym(b.start) - ym(a.start));

  for (const p of projects) {
    const [name, ...rest] = p.title.split(': ');
    const card = el('article', { class: 'project', style: `--c:${TYPE_COLORS.project}` },
      el('p', { class: 'project-when' }, fmtRange(p)),
      el('h3', {}, name),
      rest.length ? el('p', { class: 'project-sub' }, rest.join(': ')) : null,
      el('p', { class: 'project-desc' }, p.details[0]),
      p.id === 'command-center' && stats
        ? el('div', { class: 'stats' },
            el('div', {}, el('span', { class: 'stat-num' }, stats.automated_tests.toLocaleString('en-US')), el('span', { class: 'stat-label' }, 'automated tests')),
            el('div', {}, el('span', { class: 'stat-num' }, stats.weekday_closes_published.split(' (')[0]), el('span', { class: 'stat-label' }, 'weekday closes reported (Sep to Nov 2026)')))
        : null,
      p.links ? el('p', { class: 'project-links' }, ...p.links.map((u) => el('a', { href: u, target: '_blank', rel: 'noopener' }, linkText(u)))) : null
    );
    grid.append(card);
  }

  document.getElementById('langs').append(
    ...data.languages.map((l) => el('li', {}, el('span', { class: 'lang-name' }, l.name), el('span', { class: 'lang-level' }, l.level)))
  );
}
