import { el } from './util.js';

export function renderHeader(data) {
  const p = data.person;
  document.getElementById('name').textContent = p.name;
  document.getElementById('tagline').textContent = p.tagline;
  document.getElementById('based').textContent = `Based in ${p.based_in} · from ${p.from}`;

  const links = [
    ['LinkedIn', p.links.linkedin],
    ['GitHub', p.links.github],
    ['Command Center demo', p.links.command_center_demo],
    ['NORDLYS', p.links.nordlys_live],
  ];
  document.getElementById('links').append(
    ...links.map(([label, href]) => el('a', { class: 'pill', href, target: '_blank', rel: 'noopener' }, label))
  );

  document.getElementById('contact').append(
    'Contact: ',
    el('a', { href: `mailto:${p.email_public}` }, p.email_public)
  );
}
