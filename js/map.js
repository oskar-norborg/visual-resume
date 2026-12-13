// Leaflet map: numbered pins for places lived, small dots for places worked or studied,
// and a line through the residences in date order.
import { el, ym, fmtRange, fmtDuration, monthCount, TYPE_COLORS } from './util.js';

const PATH_COLOR = '#a8822c';

export function renderMap(data) {
  const box = document.getElementById('leaflet');
  if (!window.L || !box) return;

  const places = Object.fromEntries(data.places.map((p) => [p.id, p]));
  const residences = [...data.residences].sort((a, b) => ym(a.start) - ym(b.start));
  const resOrder = new Map(); // place id -> residence numbers
  residences.forEach((r, i) => resOrder.set(r.place, [...(resOrder.get(r.place) || []), i + 1]));

  const map = L.map(box, { scrollWheelZoom: false, worldCopyJump: true, zoomSnap: 0.25 });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  // Residence path. The Norway to Florida leg follows the great circle.
  const pts = residences.map((r) => [places[r.place].lat, places[r.place].lng]);
  const path = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const seg = distanceKm(pts[i], pts[i + 1]) > 1000 ? greatCircle(pts[i], pts[i + 1], 64) : [pts[i], pts[i + 1]];
    path.push(...(i ? seg.slice(1) : seg));
  }
  L.polyline(path, { color: PATH_COLOR, weight: 2, opacity: 0.85 }).addTo(map);

  // Popups list everything tied to a place.
  const markers = {};
  for (const p of data.places) {
    const lived = residences.filter((r) => r.place === p.id);
    const items = data.timeline.filter((t) => t.place === p.id && t.start).sort((a, b) => ym(a.start) - ym(b.start));
    const popup = el('div', { class: 'popup' },
      el('strong', {}, p.name),
      lived.length ? el('div', { class: 'popup-group' },
        el('span', { class: 'popup-h' }, 'Lived here'),
        ...lived.map((r) => el('div', {}, `${fmtRange(r)} · ${fmtDuration(monthCount(r))}`))) : null,
      items.length ? el('div', { class: 'popup-group' },
        el('span', { class: 'popup-h' }, 'Timeline'),
        ...items.map((t) => el('div', { class: 'popup-item' },
          el('span', { class: 'dot', style: `background:${TYPE_COLORS[t.type]}` }),
          el('span', {}, `${t.title}, `, el('span', { class: 'muted' }, fmtRange(t)))))) : null
    );

    const nums = resOrder.get(p.id);
    const marker = nums
      ? L.marker([p.lat, p.lng], {
          icon: L.divIcon({ className: 'res-pin', html: `<span>${nums.join('·')}</span>`, iconSize: [nums.length > 1 ? 38 : 26, 26] }),
          title: p.name,
          zIndexOffset: 500,
        })
      : L.circleMarker([p.lat, p.lng], { radius: 6, color: '#fff', weight: 2, fillColor: '#33475e', fillOpacity: 1 });
    marker.bindPopup(popup, { maxWidth: 300 }); // added to the map by syncZoom below
    if (!nums) marker.bindTooltip(p.name, { direction: 'top', offset: [0, -6] });
    markers[p.id] = marker;
  }

  // Views
  const bounds = (filter) => L.latLngBounds(data.places.filter(filter).map((p) => [p.lat, p.lng]));
  const views = {
    // Extra top padding keeps the pins clear of the caption under the view buttons.
    all: () => map.fitBounds(bounds(() => true), { paddingTopLeft: [40, 140], paddingBottomRight: [40, 40] }),
    NO: () => map.fitBounds(bounds((p) => p.country === 'NO'), { padding: [70, 70], maxZoom: 11 }),
    US: () => map.fitBounds(bounds((p) => p.country === 'US'), { paddingTopLeft: [70, 80], paddingBottomRight: [70, 50], maxZoom: 10 }),
  };
  const buttons = document.querySelectorAll('.map-controls button');
  const setView = (v) => {
    views[v]();
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  };
  buttons.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
  // Zoomed out, each country's pins sit on top of each other. Below zoom 6, show one
  // summary pin per country instead (for example "2–5"), which zooms in when clicked.
  const groups = ['NO', 'US'].map((c) => {
    const ps = data.places.filter((p) => p.country === c);
    const nums = ps.flatMap((p) => resOrder.get(p.id) || []).sort((x, y) => x - y);
    const lat = ps.reduce((s, p) => s + p.lat, 0) / ps.length;
    const lng = ps.reduce((s, p) => s + p.lng, 0) / ps.length;
    const label = nums.length > 1 ? `${nums[0]}–${nums[nums.length - 1]}` : String(nums[0] || '');
    const name = c === 'NO' ? 'Oslo area' : 'South Florida';
    const m = L.marker([lat, lng], {
      icon: L.divIcon({ className: 'res-pin res-pin--group', html: `<span>${label}</span>`, iconSize: [label.length > 1 ? 44 : 28, 28] }),
      title: `${name}: ${ps.length} places. Click to zoom in.`,
      zIndexOffset: 800,
    });
    m.bindTooltip(`${name} · ${ps.length} places`, { direction: 'top', offset: [0, -14] });
    m.on('click', () => setView(c));
    return { ps, m };
  });
  const syncZoom = () => {
    const far = map.getZoom() < 6;
    for (const g of groups) {
      if (far) { if (!map.hasLayer(g.m)) g.m.addTo(map); } else if (map.hasLayer(g.m)) map.removeLayer(g.m);
      for (const p of g.ps) {
        const mk = markers[p.id];
        if (far) { if (map.hasLayer(mk)) map.removeLayer(mk); } else if (!map.hasLayer(mk)) mk.addTo(map);
      }
    }
  };
  map.on('zoomend', syncZoom);
  views.all();
  syncZoom();

  // Side list of residences; clicking one flies there.
  const list = document.getElementById('res-list');
  residences.forEach((r, i) => {
    const p = places[r.place];
    list.append(el('li', {},
      el('button', {
        type: 'button',
        onclick: () => {
          setView(p.country);
          setTimeout(() => markers[p.id].openPopup(), 450);
        },
      },
        el('span', { class: 'res-num' }, i + 1),
        el('span', { class: 'res-text' },
          el('span', { class: 'res-label' }, r.label),
          el('span', { class: 'res-meta' }, `${fmtRange(r)} · ${fmtDuration(monthCount(r))}`)))
    ));
  });

  // Keep tiles right when the layout changes size.
  new ResizeObserver(() => map.invalidateSize()).observe(box);
}

const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

function distanceKm([la1, lo1], [la2, lo2]) {
  const a = Math.sin(rad(la2 - la1) / 2) ** 2 + Math.cos(rad(la1)) * Math.cos(rad(la2)) * Math.sin(rad(lo2 - lo1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

function greatCircle([la1, lo1], [la2, lo2], n) {
  const toV = (la, lo) => [Math.cos(rad(la)) * Math.cos(rad(lo)), Math.cos(rad(la)) * Math.sin(rad(lo)), Math.sin(rad(la))];
  const a = toV(la1, lo1);
  const b = toV(la2, lo2);
  const w = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const k1 = Math.sin((1 - t) * w) / Math.sin(w);
    const k2 = Math.sin(t * w) / Math.sin(w);
    const [x, y, z] = [0, 1, 2].map((j) => k1 * a[j] + k2 * b[j]);
    out.push([deg(Math.atan2(z, Math.hypot(x, y))), deg(Math.atan2(y, x))]);
  }
  return out;
}
