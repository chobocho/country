// ── Map view: where a country is on the world map ───────────────────────────
// Draws the Natural Earth shapes of data/map.ts as SVG: all land in one colour with no borders,
// the chosen country highlighted and its capital marked. The main view zooms in on the country;
// a small inset shows the whole world with the zoomed area framed.

let allLand = '';
function landPath(): string { return allLand || (allLand = MAP_OTHER + Object.keys(MAP_SHAPE).map((k) => MAP_SHAPE[k]).join('')); }

/** Where a capital falls on the map, in map units. */
function capitalXY(id: string): [number, number] {
  const ll = CAPITAL_LL[id] || [0, 0];
  return [(ll[1] + 180) * MAP_K, (MAP_TOP - ll[0]) * MAP_K];
}

/** A country's small islands (MAP_ISLETS) in map units: [x, y, rx, ry]. */
function isletXY(id: string): [number, number, number, number][] {
  return (MAP_ISLETS[id] || []).map(([lat, lon, h, w]) => [(lon + 180) * MAP_K, (MAP_TOP - lat) * MAP_K, w * MAP_K, h * MAP_K]);
}

/** The small islands a country's map must keep in view: its own and those of MAP_ALSO. */
function viewIslets(id: string): [number, number, number, number][] {
  return [id].concat(MAP_ALSO[id] || []).reduce((a, k) => a.concat(isletXY(k)), [] as [number, number, number, number][]);
}

/** The part of the map to show for a country, [x, y, w, h], at the given width:height ratio:
 *  its largest piece of land, its capital and small islands (viewIslets), with room around them, at least ~22°
 *  wide (~11° for a country drawn in fine detail, so its islands show at their true size). */
function mapView(id: string, aspect: number): [number, number, number, number] {
  const [cx, cy] = capitalXY(id);
  const b = MAP_MAIN[id] || [cx, cy, cx, cy];
  let x0 = Math.min(b[0], cx), y0 = Math.min(b[1], cy), x1 = Math.max(b[2], cx), y1 = Math.max(b[3], cy);
  for (const [ix, iy] of viewIslets(id)) { x0 = Math.min(x0, ix); y0 = Math.min(y0, iy); x1 = Math.max(x1, ix); y1 = Math.max(y1, iy); }
  const least = (MAP_FINE.indexOf(id) >= 0 ? 11 : 22) * MAP_K;
  let w = Math.max((x1 - x0) * 1.5, least), h = Math.max((y1 - y0) * 1.5, least / aspect);
  if (w / h < aspect) w = h * aspect; else h = w / aspect;
  if (w > MAP_W) { w = MAP_W; h = w / aspect; }
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const y = Math.max(-h * 0.1, Math.min(MAP_H - h * 0.9, my - h / 2));
  return [mx - w / 2, y, w, h];
}

/** Land, highlight and marker drawn once more one world-width to the left / right when the view
 *  runs past the date line (Fiji, Samoa, Tonga ...). */
function wrapCopies(vx: number, vw: number, inner: string): string {
  let s = inner;
  if (vx < 0) s += `<g transform="translate(${-MAP_W} 0)">${inner}</g>`;
  if (vx + vw > MAP_W) s += `<g transform="translate(${MAP_W} 0)">${inner}</g>`;
  return s;
}

/** Which corner the world inset goes in: bottom-left unless the country (or one of its islands)
 *  is there, then bottom-right, then top-left. (Top-right holds the card's buttons.) */
function insetCorner(id: string, vx: number, vy: number, vw: number, vh: number): string {
  const b = MAP_MAIN[id];
  const pts: [number, number][] = [capitalXY(id)];
  if (b) pts.push([b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]], [(b[0] + b[2]) / 2, b[3]], [b[0], (b[1] + b[3]) / 2], [b[2], (b[1] + b[3]) / 2]);
  for (const [x, y] of viewIslets(id)) pts.push([x, y]);
  const rel = pts.map(([x, y]) => [(x - vx) / vw, (y - vy) / vh]);
  const hit = (x0: number, x1: number, y0: number, y1: number) => rel.some(([x, y]) => x > x0 && x < x1 && y > y0 && y < y1);
  if (!hit(0, 0.4, 0.55, 1)) return 'bl';
  if (!hit(0.6, 1, 0.55, 1)) return 'br';
  return 'tl';
}

function mapSvg(id: string, aspect = 1.9): string {
  const [vx, vy, vw, vh] = mapView(id, aspect);
  const [cx, cy] = capitalXY(id);
  const shape = MAP_SHAPE[id] || '';
  const r = vw / 70;   // marker size: the same on screen whatever the zoom
  const least = vw / 260;   // the smallest island still shows as a dot of about this radius
  // Every country's small islands are drawn on every map: red for the chosen country, land colour otherwise.
  const islets = Object.keys(MAP_ISLETS).map((k) => isletXY(k).map(([x, y, rx, ry]) =>
    `<ellipse class="${k === id ? 'here' : 'land'}" cx="${x}" cy="${y}" rx="${Math.max(rx, least)}" ry="${Math.max(ry, least)}"/>`).join('')).join('');
  const land = `<path class="land" d="${landPath()}"/>${shape ? `<path class="here" d="${shape}"/>` : ''}${islets}`;
  const mark = `<circle class="pulse" cx="${cx}" cy="${cy}" r="${r * 2.4}"/><circle class="pin" cx="${cx}" cy="${cy}" r="${r}"/>`;
  const zoomed = vw < MAP_W * 0.6;
  const inset = zoomed ? `
    <svg class="map-inset ${insetCorner(id, vx, vy, vw, vh)}" viewBox="0 0 ${MAP_W} ${MAP_H}" aria-hidden="true">
      <rect class="sea" width="${MAP_W}" height="${MAP_H}"/>${land}
      <rect class="frame" x="${vx}" y="${vy}" width="${vw}" height="${vh}"/>
      <circle class="pin" cx="${cx}" cy="${cy}" r="14"/>
    </svg>` : '';
  return `<div class="map">
    <svg class="map-main" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="xMidYMid slice" role="img">
      ${wrapCopies(vx, vw, land + mark)}
    </svg>${inset}</div>`;
}
