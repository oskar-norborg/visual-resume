// Skill network: specific skills on the outer ring (grouped), and the work, projects and
// courses that used them on the inner ring. A skill's dot grows with its number of links,
// so the picture is built from evidence rather than self-ratings.
import { el, TYPE_COLORS } from './util.js';

const NS = 'http://www.w3.org/2000/svg';
const SOURCE_COLORS = { work: TYPE_COLORS.work, project: TYPE_COLORS.project, course: TYPE_COLORS.education };
const SOURCE_LABELS = { work: 'Work', project: 'Project', course: 'Course or certificate' };

const svgEl = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.append(n);
  return n;
};

export function renderNetwork(data) {
  const host = document.getElementById('net');
  const panel = document.getElementById('net-panel');
  const picker = document.getElementById('net-pick');
  const net = data.skill_network;
  if (!host || !net) return;

  // ----- graph -----
  const skills = net.groups.flatMap((g) => g.skills.map((name) => ({ id: 's:' + name, name, group: g.name, kind: 'skill', links: [] })));
  const byName = new Map(skills.map((s) => [s.name, s]));
  const sources = net.sources.map((s) => ({ ...s, kind: 'source', links: [] }));
  const links = [];
  for (const src of sources) {
    for (const name of src.skills) {
      const sk = byName.get(name);
      const l = { src, sk };
      links.push(l); src.links.push(l); sk.links.push(l);
    }
  }

  // ----- layout -----
  const S = 900, C = S / 2, R = 232, RS = 112, GAP = 0.14;
  const unit = (Math.PI * 2 - GAP * net.groups.length) / skills.length;
  let a = -Math.PI / 2 + GAP / 2;
  const arcs = net.groups.map((g) => {
    const start = a;
    g.skills.forEach((name, i) => { byName.get(name).angle = a + unit * (i + 0.5); });
    a += unit * g.skills.length;
    const arc = { name: g.name, start, end: a };
    a += GAP;
    return arc;
  });
  // Each source sits near the average direction of its skills, then the ring is spaced evenly.
  for (const s of sources) {
    s.want = Math.atan2(mean(s.links.map((l) => Math.sin(l.sk.angle))), mean(s.links.map((l) => Math.cos(l.sk.angle))));
  }
  sources.sort((p, q) => p.want - q.want);
  const step = (Math.PI * 2) / sources.length;
  const shift = Math.atan2(
    mean(sources.map((s, i) => Math.sin(s.want - i * step))),
    mean(sources.map((s, i) => Math.cos(s.want - i * step))));
  sources.forEach((s, i) => { s.angle = i * step + shift; });

  const pt = (ang, r) => [C + Math.cos(ang) * r, C + Math.sin(ang) * r];
  const rSkill = (d) => 3.5 + 2.2 * d.links.length;

  // ----- draw -----
  const svg = svgEl('svg', { viewBox: `0 0 ${S} ${S}`, class: 'net-svg', role: 'group', 'aria-label': 'Skill network' }, host);
  const defs = svgEl('defs', {}, svg);
  const gArcs = svgEl('g', { 'aria-hidden': 'true' }, svg);
  const gLinks = svgEl('g', { class: 'net-links', 'aria-hidden': 'true' }, svg);
  const gNodes = svgEl('g', {}, svg);

  // Group arcs with names
  arcs.forEach((g, i) => {
    const r = R + 172;
    const [x0, y0] = pt(g.start, r), [x1, y1] = pt(g.end, r);
    svgEl('path', { d: `M${pt(g.start, R + 160)}A${R + 160},${R + 160} 0 0 1 ${pt(g.end, R + 160)}`, class: 'net-arc' }, gArcs);
    const mid = (g.start + g.end) / 2;
    const flip = Math.sin(mid) > 0.1; // bottom half: write the label the other way so it reads left to right
    const id = `arc-${i}`;
    svgEl('path', { id, d: flip ? `M${x1},${y1}A${r},${r} 0 0 0 ${x0},${y0}` : `M${x0},${y0}A${r},${r} 0 0 1 ${x1},${y1}`, fill: 'none' }, defs);
    const t = svgEl('text', { class: 'net-group', dy: flip ? '0.9em' : '0' }, gArcs);
    const tp = svgEl('textPath', { href: `#${id}`, startOffset: '50%', 'text-anchor': 'middle' }, t);
    tp.textContent = g.name.toUpperCase();
  });

  for (const l of links) {
    const [sx, sy] = pt(l.src.angle, RS), [kx, ky] = pt(l.sk.angle, R);
    const [c1x, c1y] = pt(l.src.angle, RS + 70), [c2x, c2y] = pt(l.sk.angle, R - 80);
    l.path = svgEl('path', { d: `M${sx},${sy}C${c1x},${c1y} ${c2x},${c2y} ${kx},${ky}`, class: 'net-link', style: `--c:${SOURCE_COLORS[l.src.type]}` }, gLinks);
  }

  // Centre label
  const gc = svgEl('g', { class: 'net-center', 'aria-hidden': 'true' }, svg);
  svgEl('text', { x: C, y: C - 4, class: 'net-center-num' }, gc).textContent = skills.length;
  svgEl('text', { x: C, y: C + 22, class: 'net-center-label' }, gc).textContent = 'SKILLS, EACH';
  svgEl('text', { x: C, y: C + 38, class: 'net-center-label' }, gc).textContent = 'WITH PROOF';

  for (const s of skills) {
    const [x, y] = pt(s.angle, R);
    const deg = (s.angle * 180) / Math.PI;
    const left = Math.cos(s.angle) < 0;
    const g = svgEl('g', { class: 'net-node net-skill', tabindex: '0', role: 'button', 'aria-label': `${s.name}: ${s.links.length} ${s.links.length === 1 ? 'link' : 'links'}` }, gNodes);
    svgEl('circle', { cx: x, cy: y, r: rSkill(s), class: 'net-dot' }, g);
    svgEl('circle', { cx: x, cy: y, r: Math.max(12, rSkill(s) + 4), class: 'net-hit' }, g);
    const [lx, ly] = pt(s.angle, R + rSkill(s) + 8);
    const t = svgEl('text', {
      x: lx, y: ly, class: 'net-label', 'text-anchor': left ? 'end' : 'start', dy: '0.35em',
      transform: `rotate(${left ? deg + 180 : deg} ${lx} ${ly})`,
    }, g);
    t.textContent = s.name;
    s.g = g;
  }

  for (const s of sources) {
    const [x, y] = pt(s.angle, RS);
    const g = svgEl('g', { class: 'net-node net-source', tabindex: '0', role: 'button', 'aria-label': `${s.label} (${SOURCE_LABELS[s.type]}): ${s.links.length} skills` }, gNodes);
    const size = s.type === 'course' ? 11 : 13;
    if (s.type === 'project') {
      svgEl('rect', { x: x - size / 2, y: y - size / 2, width: size, height: size, rx: 2, transform: `rotate(45 ${x} ${y})`, class: 'net-mark', fill: SOURCE_COLORS[s.type] }, g);
    } else if (s.type === 'course') {
      svgEl('path', { d: `M${x},${y - 7}L${x + 7},${y + 5}L${x - 7},${y + 5}Z`, class: 'net-mark', fill: SOURCE_COLORS[s.type] }, g);
    } else {
      svgEl('rect', { x: x - size / 2, y: y - size / 2, width: size, height: size, rx: 3, class: 'net-mark', fill: SOURCE_COLORS[s.type] }, g);
    }
    svgEl('circle', { cx: x, cy: y, r: 14, class: 'net-hit' }, g);
    s.g = g;
  }

  // On narrow screens the labels are hidden, so crop the drawing to the rings and let it fill the width.
  const narrow = matchMedia('(max-width: 640px)');
  const fit = () => {
    const m = R + 36;
    svg.setAttribute('viewBox', narrow.matches ? `${C - m} ${C - m} ${2 * m} ${2 * m}` : `0 0 ${S} ${S}`);
  };
  fit();
  narrow.addEventListener('change', fit);

  // ----- interaction -----
  let pinned = null;
  const nodes = [...skills, ...sources];
  const neighbours = (n) => (n.kind === 'skill' ? n.links.map((l) => l.src) : n.links.map((l) => l.sk));

  function highlight(n) {
    host.classList.toggle('has-focus', !!n);
    const near = new Set(n ? [n, ...neighbours(n)] : []);
    for (const m of nodes) m.g.classList.toggle('on', near.has(m));
    for (const l of links) l.path.classList.toggle('on', !!n && (l.src === n || l.sk === n));
    showPanel(n);
  }
  const enter = (n) => { if (!pinned) highlight(n); };
  const leave = () => { if (!pinned) highlight(null); };
  const pin = (n) => {
    pinned = pinned === n ? null : n;
    highlight(pinned);
    picker.value = pinned ? pinned.id : '';
  };

  for (const n of nodes) {
    n.g.addEventListener('mouseenter', () => enter(n));
    n.g.addEventListener('mouseleave', leave);
    n.g.addEventListener('focus', () => enter(n));
    n.g.addEventListener('blur', leave);
    n.g.addEventListener('click', (e) => { e.stopPropagation(); pin(n); });
    n.g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pin(n); }
      if (e.key === 'Escape') { pinned = null; highlight(null); }
    });
  }
  svg.addEventListener('click', () => { pinned = null; highlight(null); picker.value = ''; });

  // Picker (useful on phones, where the labels are small)
  picker.append(el('option', { value: '' }, 'Pick a skill or a job, project or course…'));
  for (const g of net.groups) {
    picker.append(el('optgroup', { label: `Skills: ${g.name}` },
      ...g.skills.map((name) => el('option', { value: 's:' + name }, name))));
  }
  for (const type of ['work', 'project', 'course']) {
    picker.append(el('optgroup', { label: SOURCE_LABELS[type] },
      ...sources.filter((s) => s.type === type).sort((p, q) => p.label.localeCompare(q.label)).map((s) => el('option', { value: s.id }, s.label))));
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  picker.addEventListener('change', () => {
    pinned = byId.get(picker.value) || null;
    highlight(pinned);
  });
  // Other sections (the timeline) can ask the network to trace a skill.
  document.addEventListener('trace-skill', (e) => {
    const n = byId.get(e.detail);
    if (!n) return;
    pinned = n;
    picker.value = n.id;
    highlight(n);
  });

  // ----- side panel -----
  const top = [...skills].sort((p, q) => q.links.length - p.links.length || p.name.localeCompare(q.name)).slice(0, 6);
  const maxDeg = top[0].links.length;

  function showPanel(n) {
    panel.replaceChildren();
    if (!n) {
      panel.append(
        el('p', { class: 'net-panel-kicker' }, 'Most-linked skills'),
        el('ol', { class: 'net-top' }, ...top.map((s) => el('li', {},
          el('button', { type: 'button', onclick: () => { pinned = s; highlight(s); picker.value = s.id; } }, s.name),
          el('span', { class: 'net-top-bar' }, el('span', { style: `width:${(s.links.length / maxDeg) * 100}%` })),
          el('span', { class: 'net-top-num' }, s.links.length)))),
        el('p', { class: 'net-panel-hint' }, 'Hover, tap or tab to a dot to trace it. Click to keep it selected.'));
      return;
    }
    const list = neighbours(n).sort((p, q) => (p.name || p.label).localeCompare(q.name || q.label));
    const isSkill = n.kind === 'skill';
    panel.append(...[
      el('p', { class: 'net-panel-kicker' }, isSkill ? `Skill · ${n.group}` : SOURCE_LABELS[n.type]),
      el('h3', { class: 'net-panel-title' }, isSkill ? n.name : n.label),
      n.note ? el('p', { class: 'net-panel-note' }, n.note) : null,
      el('p', { class: 'net-panel-sub' }, isSkill ? `Used in ${list.length} ${list.length === 1 ? 'place' : 'places'}:` : `Used ${list.length} ${list.length === 1 ? 'skill' : 'skills'}:`),
      el('ul', { class: 'net-chips' }, ...list.map((m) => el('li', {},
        el('button', {
          type: 'button',
          style: m.kind === 'source' ? `--c:${SOURCE_COLORS[m.type]}` : '',
          class: m.kind === 'source' ? 'chip chip--source' : 'chip',
          onclick: () => { pinned = m; highlight(m); picker.value = m.id; },
        }, m.name || m.label)))),
      pinned ? el('button', { type: 'button', class: 'net-clear', onclick: () => { pinned = null; highlight(null); picker.value = ''; } }, 'Clear selection') : null,
    ].filter(Boolean));
  }
  showPanel(null);

  // Table view
  const table = document.getElementById('net-table');
  if (table) {
    table.append(el('table', {},
      el('thead', {}, el('tr', {}, el('th', {}, 'Work, project or course'), el('th', {}, 'Type'), el('th', {}, 'Skills used'))),
      el('tbody', {}, ...[...sources].sort((p, q) => p.type.localeCompare(q.type) || p.label.localeCompare(q.label)).map((s) =>
        el('tr', {}, el('th', { scope: 'row' }, s.label), el('td', {}, SOURCE_LABELS[s.type]), el('td', {}, s.skills.join(', ')))))));
  }
}

function mean(xs) {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}
