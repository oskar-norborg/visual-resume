import { el } from './util.js';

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
  const stats = [
    ...(data.highlights || []),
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

  document.getElementById('contact').append(
    'Contact: ',
    el('a', { href: `mailto:${p.email_public}` }, p.email_public)
  );
}
