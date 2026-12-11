#!/usr/bin/env node
// Builds src/data/map.ts (the world map of the "map" view) from Natural Earth's 1:110m
// countries (public domain, https://www.naturalearthdata.com/):
//   node tools/make_map.cjs path/to/ne_110m_admin_0_countries.geojson [path/to/ne_10m_admin_0_countries.geojson]
// Countries in FINE are drawn from the 1:10m file instead (with its small islands), to 1/10 unit.
// Plain equirectangular projection, 4 units per degree, latitudes 84°N to 60°S (no Antarctica).
// Shapes of countries in the deck are keyed by their id; all other land goes into one shape that
// is drawn the same as every country that is not selected, with no borders drawn between any of them.
'use strict';
const fs = require('fs');
const path = require('path');

const K = 4, TOP = 84, BOTTOM = -60;
const W = 360 * K, H = (TOP - BOTTOM) * K;
// Parts Natural Earth draws apart that belong, by the UN's count, to a country in the deck.
const MERGE = { Somaliland: 'so', 'N. Cyprus': 'cy' };
// Countries to draw from the 1:10m shapes instead (none at present; Korea's islands are MAP_ISLETS).
const FINE = [];
const FINE_STEP = 0.1;     // map units per coordinate step for these (0.025°)
const FINE_TOL = 0.12;     // Douglas–Peucker tolerance in map units

const src = process.argv[2];
const fineSrc = process.argv[3];
if (!src) { console.error('usage: make_map.cjs <ne_110m_admin_0_countries.geojson>'); process.exit(1); }
const geo = JSON.parse(fs.readFileSync(src, 'utf8'));

const ids = new Set();
for (const f of ['asia', 'europe', 'africa', 'americas', 'oceania']) {
  for (const m of fs.readFileSync(path.join(__dirname, '..', 'src', 'data', f + '.ts'), 'utf8').matchAll(/id: '([a-z]+)'/g)) ids.add(m[1]);
}

const px = ([lon, lat]) => [Math.round((lon + 180) * K), Math.round((TOP - lat) * K)];

/** Douglas–Peucker: drop points closer than tol to the line between their neighbours. */
function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    let far = -1, fd = tol;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len;
      if (d > fd) { fd = d; far = i; }
    }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** A 1:10m ring in tenths of a unit: a relative subpath with one decimal. Tiny islets keep at least
 *  their outline (never fewer than 3 points), however small. */
function fineRing(ring) {
  const q = (v) => Math.round(v / FINE_STEP);
  let pts = [];
  for (const [lon, lat] of ring) {
    const p = [q((lon + 180) * K), q((TOP - lat) * K)];
    const l = pts[pts.length - 1];
    if (!l || l[0] !== p[0] || l[1] !== p[1]) pts.push(p);
  }
  if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts.pop();
  if (pts.length > 3) { const s = simplify(pts.concat([pts[0]]), FINE_TOL / FINE_STEP); s.pop(); if (s.length >= 3) pts = s; }
  if (pts.length < 3) return { d: '', area: 0, box: null };
  const f = (v) => String(Math.round(v) / 10);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}l`, area = 0;
  const box = [pts[0][0], pts[0][1], pts[0][0], pts[0][1]];
  for (let i = 1; i < pts.length; i++) {
    d += `${i > 1 ? ' ' : ''}${f(pts[i][0] - pts[i - 1][0])} ${f(pts[i][1] - pts[i - 1][1])}`;
    box[0] = Math.min(box[0], pts[i][0]); box[1] = Math.min(box[1], pts[i][1]);
    box[2] = Math.max(box[2], pts[i][0]); box[3] = Math.max(box[3], pts[i][1]);
  }
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
  return { d: d.replace(/ -/g, '-').replace(/l-/, 'l-') + 'z', area: Math.abs(area) / 200, box: box.map((v) => Math.round(v) / 10) };
}

/** One ring → a relative SVG subpath, or '' when it collapses to fewer than 3 points. */
function ringPath(ring) {
  const pts = [];
  for (const c of ring) {
    const p = px(c);
    const q = pts[pts.length - 1];
    if (!q || q[0] !== p[0] || q[1] !== p[1]) pts.push(p);
  }
  if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts.pop();
  if (pts.length < 3) return { d: '', area: 0, box: null };
  let d = `M${pts[0][0]} ${pts[0][1]}l`, area = 0;
  const box = [pts[0][0], pts[0][1], pts[0][0], pts[0][1]];
  for (let i = 1; i < pts.length; i++) {
    d += `${i > 1 ? ' ' : ''}${pts[i][0] - pts[i - 1][0]} ${pts[i][1] - pts[i - 1][1]}`;
    box[0] = Math.min(box[0], pts[i][0]); box[1] = Math.min(box[1], pts[i][1]);
    box[2] = Math.max(box[2], pts[i][0]); box[3] = Math.max(box[3], pts[i][1]);
  }
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
  return { d: d.replace(/l /, 'l').replace(/ -/g, '-') + 'z', area: Math.abs(area) / 2, box };
}

const shapes = {};   // id → { d, main: {area, box} }
let other = '';
for (const f of geo.features) {
  const p = f.properties;
  if (p.ISO_A2_EH === 'AQ') continue;
  let id = (p.ISO_A2_EH || '').toLowerCase();
  if (MERGE[p.NAME]) id = MERGE[p.NAME];
  if (fineSrc && FINE.includes(id)) continue;   // drawn from the 1:10m file below
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const poly of polys) {
    for (const ring of poly) {
      const r = ringPath(ring);
      if (!r.d) continue;
      if (!ids.has(id)) { other += r.d; continue; }
      const s = shapes[id] || (shapes[id] = { d: '', main: { area: -1, box: null } });
      s.d += r.d;
      if (r.area > s.main.area) s.main = { area: r.area, box: r.box };
    }
  }
}

if (fineSrc) {
  const fine = JSON.parse(fs.readFileSync(fineSrc, 'utf8'));
  for (const f of fine.features) {
    const id = (f.properties.ISO_A2_EH || '').toLowerCase();
    if (!FINE.includes(id)) continue;
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const s = shapes[id] = { d: '', main: { area: -1, box: null } };
    for (const poly of polys) for (const ring of poly) {
      const r = fineRing(ring);
      if (!r.d) continue;
      s.d += r.d;
      if (r.area > s.main.area) s.main = { area: r.area, box: r.box };
    }
  }
} else if (FINE.length) console.warn('no 1:10m file: ' + FINE.join(', ') + ' drawn from 1:110m without small islands');

const out = [
  '// Generated by tools/make_map.cjs from Natural Earth 1:110m countries (public domain). Do not edit.',
  '// Equirectangular, 4 units per degree, 84°N (y = 0) to 60°S. MAP_SHAPE: SVG path per country in the',
  '// deck; MAP_MAIN: the box of its largest piece of land [x0, y0, x1, y1]; MAP_OTHER: all other land.',
  '// Countries too small for this scale have no shape; the map shows them by their capital (CAPITAL_LL).',
  `const MAP_W = ${W};`,
  `const MAP_H = ${H};`,
  `const MAP_TOP = ${TOP};`,
  `const MAP_K = ${K};`,
  `/** Countries drawn from the 1:10m shapes (finer; the view zooms in closer). */`,
  `const MAP_FINE: string[] = ${JSON.stringify(fineSrc ? FINE : [])};`,
  `const MAP_OTHER = '${other}';`,
  'const MAP_SHAPE: Record<string, string> = {',
  ...Object.keys(shapes).sort().map((id) => `  ${JSON.stringify(id)}: '${shapes[id].d}',`),
  '};',
  'const MAP_MAIN: Record<string, [number, number, number, number]> = {',
  ...Object.keys(shapes).sort().map((id) => `  ${JSON.stringify(id)}: [${shapes[id].main.box.join(', ')}],`),
  '};',
  '',
];
const dst = path.join(__dirname, '..', 'src', 'data', 'map.ts');
fs.writeFileSync(dst, out.join('\n'));
console.log(`map: ${Object.keys(shapes).length} shapes, ${(fs.statSync(dst).size / 1024).toFixed(0)} KB → ${path.relative(process.cwd(), dst)}`);
