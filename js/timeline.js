// Gantt-style timeline, one lane per kind (education, work, projects).
// Built from HTML so it stays readable on phones and with a screen reader.
import { el, ym, todayIdx, endIdx, fmtRange, fmtDuration, monthCount, linkText, TYPE_COLORS, TYPE_LABELS } from './util.js';

export function renderTimeline(data, root) {
  const placeName = Object.fromEntries(data.places.map((p) => [p.id, p.name]));
  const netSources = new Map((data.skill_network?.sources || []).map((s) => [s.id, s]));
  const sourceFor = (item) => netSources.get(item.id) || netSources.get(item.id.replace(/-\d{4}$/, ''));
  const dated = data.timeline.filter((d) => d.start);
  const undated = data.timeline.filter((d) => !d.start); // TODO confirm: give these a start date

  const now = todayIdx();
  const firstYear = Math.floor(Math.min(...dated.map((d) => ym(d.start))) / 12);
  const lastYear = Math.floor(Math.max(now, ...dated.map(endIdx)) / 12);
  const d0 = firstYear * 12;
  const span = (lastYear - firstYear + 1) * 12;
  const pct = (i) => ((i - d0) / span) * 100;

  root.style.setProperty('--years', lastYear - firstYear + 1);
  root.style.setProperty('--today', `${pct(now + 0.5)}%`);

  // Year axis
  const axis = el('div', { class: 'tl-axis', 'aria-hidden': 'true' },
    el('div', { class: 'tl-label' }),
    el('div', { class: 'tl-track tl-track--axis' },
      ...Array.from({ length: lastYear - firstYear + 1 }, (_, k) =>
        el('span', { class: 'tl-year', style: `left:${pct((firstYear + k) * 12)}%` }, firstYear + k)),
      el('span', { class: 'tl-today-label', style: `left:${pct(now + 0.5)}%` }, 'Today')
    )
  );

  // Legend
  const legend = el('div', { class: 'legend' },
    ...Object.keys(TYPE_COLORS).map((t) =>
      el('span', { class: 'legend-item' }, el('span', { class: 'swatch', style: `background:${TYPE_COLORS[t]}` }), TYPE_LABELS[t])),
    el('span', { class: 'legend-item' }, el('span', { class: 'swatch swatch--planned' }), 'Planned')
  );

  root.append(legend, axis);

  for (const type of ['education', 'work', 'project']) {
    const items = dated.filter((d) => d.type === type).sort((a, b) => ym(a.start) - ym(b.start));
    const extra = undated.filter((d) => d.type === type);
    if (!items.length && !extra.length) continue;

    const lane = el('div', { class: 'tl-lane', style: `--c:${TYPE_COLORS[type]}` },
      el('h3', { class: 'tl-lane-title' }, el('span', { class: 'swatch' }), TYPE_LABELS[type],
        el('span', { class: 'count' }, `${items.length + extra.length}`)));

    for (const item of [...items, ...extra]) lane.append(...row(item));
    root.append(lane);
  }

  // Skills this item used, taken from the skill network. Clicking one opens it in the network.
  function skillChips(item) {
    const src = sourceFor(item);
    if (!src) return null;
    return el('div', { class: 'tl-skills' },
      el('span', { class: 'tl-skills-k' }, 'Skills used'),
      ...src.skills.map((name) => el('a', {
        class: 'chip chip--link', href: '#skills',
        onclick: () => document.dispatchEvent(new CustomEvent('trace-skill', { detail: 's:' + name })),
      }, name)));
  }

  function row(item) {
    const id = `tl-d-${item.id}`;
    const track = el('div', { class: 'tl-track' });

    if (item.start) {
      const s = ym(item.start);
      const e = endIdx(item);
      const doneEnd = Math.min(e, now);
      if (s === e) {
        // One-month or one-day events are drawn as a dot, not a sliver of a bar.
        track.append(el('span', { class: 'tl-dot', style: `left:${pct(s + 0.5)}%` }));
      } else if (s <= now) {
        track.append(el('span', {
          class: `tl-bar${item.end ? '' : ' tl-bar--ongoing'}`,
          style: `left:${pct(s)}%;width:${pct(doneEnd + 1) - pct(s)}%`,
        }));
      }
      if (e > now && s !== e) {
        // Planned months (for example the MBA, which ends in 2027)
        const ps = Math.max(s, now + 1);
        track.append(el('span', { class: 'tl-bar tl-bar--planned', style: `left:${pct(ps)}%;width:${pct(e + 1) - pct(ps)}%` }));
      }
    } else {
      track.append(el('span', { class: 'tl-undated', style: `right:${100 - pct(now + 1)}%` }, 'Ongoing'));
    }

    const dur = item.one_day ? 'One day' : item.start ? fmtDuration(monthCount(item)) : null;
    const label = el('div', { class: 'tl-label' },
      el('span', { class: 'tl-title' }, item.title),
      el('span', { class: 'tl-meta' }, [item.org, fmtRange(item)].join(' · ')));

    const head = el('div', {
      class: 'tl-row', role: 'button', tabindex: '0', 'aria-expanded': 'false', 'aria-controls': id,
    }, label, track, el('span', { class: 'tl-chevron', 'aria-hidden': 'true' }));

    const facts = [
      item.place ? placeName[item.place] : null,
      fmtRange(item),
      dur,
    ].filter(Boolean);

    const details = el('div', { class: 'tl-details', id, hidden: true },
      el('p', { class: 'tl-facts' }, facts.join(' · ')),
      el('ul', {}, ...item.details.map((t) => el('li', {}, t))),
      item.links ? el('p', { class: 'tl-links' }, ...item.links.map((u) => el('a', { href: u, target: '_blank', rel: 'noopener' }, linkText(u)))) : null,
      skillChips(item)
    );

    const toggle = () => {
      const open = head.getAttribute('aria-expanded') === 'true';
      head.setAttribute('aria-expanded', String(!open));
      details.hidden = open;
    };
    head.addEventListener('click', toggle);
    head.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
    return [head, details];
  }
}
