// Small helpers shared by every section. Dates in the data are "YYYY-MM".

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Category colors. Checked for color-blind separation and 3:1 contrast on white.
export const TYPE_COLORS = {
  education: '#2f6db3',
  work: '#b8561f',
  project: '#128a6f',
};
export const TYPE_LABELS = { education: 'Education', work: 'Work', project: 'Projects' };
// Skill lines get their own colors (ink, violet, magenta) so blue, copper and green only ever mean type.
export const SERIES_COLORS = ['#34414f', '#6a4ce2', '#c0407e'];
export const SERIES_POINTS = ['circle', 'rect', 'triangle'];

/** "2022-08" -> month index (months since year 0). */
export const ym = (s) => {
  const [y, m] = s.split('-').map(Number);
  return y * 12 + (m - 1);
};

/** Month index of the current month. */
export const todayIdx = () => {
  const d = new Date();
  return d.getFullYear() * 12 + d.getMonth();
};

export const idxLabel = (i) => `${MONTHS[i % 12]} ${Math.floor(i / 12)}`;
export const fmtYM = (s) => idxLabel(ym(s));

/** Last month an item covers: its end, or the current month when it is ongoing. */
export const endIdx = (item) => (item.end ? ym(item.end) : todayIdx());

/** Inclusive month count of one item. */
export const monthCount = (item) => endIdx(item) - ym(item.start) + 1;

/** "Aug 2022 – May 2025", "Sep 2026 – Present", "Jun 2024", plus "(expected)" for future ends. */
export function fmtRange(item) {
  if (!item.start) return 'Ongoing';
  const s = fmtYM(item.start);
  if (!item.end) return `${s} – Present`;
  if (item.end === item.start) return s;
  const future = ym(item.end) > todayIdx();
  return `${s} – ${fmtYM(item.end)}${future ? ' (expected)' : ''}`;
}

/** 34 -> "2 yr 10 mo" */
export function fmtDuration(months) {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts = [];
  if (y) parts.push(`${y} yr`);
  if (m || !y) parts.push(`${m} mo`);
  return parts.join(' ');
}

/** Set of month indexes covered by a list of dated items (overlaps count once). */
export function unionMonths(items) {
  const set = new Set();
  for (const it of items) {
    if (!it.start) continue;
    for (let i = ym(it.start); i <= endIdx(it); i++) set.add(i);
  }
  return set;
}

/** Tiny element builder: el('p', {class: 'x'}, 'text', child) */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'style') node.style.cssText = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

/** Split a long string into lines of about `width` characters (for chart tooltips). */
export function wrap(text, width = 46) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > width) {
      lines.push(line.trim());
      line = w;
    } else line += ' ' + w;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

/** Readable host name for a link, e.g. "github.com/oskar-norborg/NORDLYS". */
export const linkText = (url) => url.replace(/^https?:\/\//, '').replace(/\/$/, '');
