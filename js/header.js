import { el, ym, todayIdx, fmtYM } from './util.js';

// Simple line icons (24px grid), drawn inline so there is no icon font to load.
const ICONS = {
  mail: '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
  github: '<path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.5a3 3 0 0 0-.8-2.3c2.7-.3 5.5-1.3 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.5 2.5 5.5 2.8 5.5 2.8a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.2c0 4.6 2.8 5.7 5.5 6a3 3 0 0 0-.8 2.3V21"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
};
const icon = (name) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[name];
  return svg;
};

export function renderHeader(data) {
  const p = data.person;
  document.getElementById('name').textContent = p.name;
  document.getElementById('tagline').textContent = p.tagline;
  document.getElementById('based').append(el('span', { class: 'live-dot' }), `Based in ${p.based_in} · from ${p.from}`);

  // Headline numbers: fixed highlights from the JSON plus two counted from the data.
  const countries = new Set(data.residences.map((r) => data.places.find((pl) => pl.id === r.place)?.country)).size;
  // Years from the first timeline item to today, rounded to whole years.
  const firstMonth = Math.min(...data.timeline.filter((t) => t.start).map((t) => ym(t.start)));
  const years = Math.round((todayIdx() - firstMonth + 1) / 12);
  const stats = [
    ...(data.highlights || []),
    { value: String(years), label: 'Years on the timeline' },
    { value: String(countries), label: 'Countries lived in' },
    { value: String(data.languages.length), label: 'Languages' },
  ];
  document.getElementById('hero-stats').append(
    ...stats.map((s) => el('div', { class: 'hero-stat' }, el('span', { class: 'hero-stat-num' }, s.value), el('span', { class: 'hero-stat-label' }, s.label)))
  );

  const links = [
    ['Email me', `mailto:${p.email_public}`, 'mail', true],
    ['LinkedIn', p.links.linkedin, 'linkedin'],
    ['GitHub', p.links.github, 'github'],
    ['Command Center demo', p.links.command_center_demo, 'chart'],
    ['NORDLYS', p.links.nordlys_live, 'compass'],
  ];
  document.getElementById('links').append(
    ...links.map(([label, href, ic, primary]) =>
      el('a', { class: `btn${primary ? ' btn--primary' : ''}`, href, target: href.startsWith('mailto') ? null : '_blank', rel: 'noopener' }, icon(ic), label))
  );

  renderNow(data);

  const fl = document.getElementById('footer-links');
  if (fl) {
    fl.append(...links.slice(1).map(([label, href]) => el('a', { href, target: '_blank', rel: 'noopener' }, label)));
    fl.append(el('button', { type: 'button', class: 'print-btn', onclick: () => window.print() }, 'Print or save as PDF'));
  }

  document.getElementById('contact').append(
    'Contact: ',
    el('a', { href: `mailto:${p.email_public}` }, p.email_public)
  );
}

// "Now" panel: what is current today, worked out from the timeline.
function renderNow(data) {
  const box = document.getElementById('now');
  if (!box) return;
  const now = todayIdx();
  const current = data.timeline.filter((t) => t.start && ym(t.start) <= now && (!t.end || ym(t.end) >= now));
  const study = current.find((t) => t.type === 'education');
  const work = current.filter((t) => t.type === 'work');
  const build = current.filter((t) => t.type === 'project' && t.id !== 'portfolio' && t.id !== 'visual-resume');

  const rows = [];
  if (study) {
    const s = ym(study.start), e = ym(study.end);
    const pct = Math.max(0, Math.min(100, ((now - s + 1) / (e - s + 1)) * 100));
    rows.push(el('div', { class: 'now-row' },
      el('span', { class: 'now-k' }, 'Studying'),
      el('span', { class: 'now-v' }, study.title.replace(' concentration', '')),
      el('span', { class: 'now-sub' }, `${study.org.split(',')[0]} · ${study.details[0]}`),
      el('div', { class: 'now-progress', role: 'img', 'aria-label': `${Math.round(pct)}% of the program done` },
        el('span', { style: `width:${pct}%` })),
      el('span', { class: 'now-sub' }, `${Math.round(pct)}% through · ends ${fmtYM(study.end)}`)));
  }
  if (work.length) {
    rows.push(el('div', { class: 'now-row' },
      el('span', { class: 'now-k' }, 'Working'),
      ...work.map((w) => el('span', { class: 'now-v' }, w.title))));
  }
  if (build.length) {
    rows.push(el('div', { class: 'now-row' },
      el('span', { class: 'now-k' }, 'Building'),
      el('span', { class: 'now-v' }, build.map((b) => b.title.split(':')[0]).join(' · '))));
  }
  if (data.looking_for) {
    rows.push(el('div', { class: 'now-row' },
      el('span', { class: 'now-k' }, 'Looking for'),
      el('span', { class: 'now-v now-v--soft' }, data.looking_for)));
  }
  box.append(el('p', { class: 'now-title' }, el('span', { class: 'live-dot' }), 'Now'), ...rows);
}
