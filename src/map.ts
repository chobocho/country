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

/** The part of the map to show for a country, [x, y, w, h], at the given width:height ratio:
 *  its largest piece of land and its capital, with room around them, at least ~22° wide. */
function mapView(id: string, aspect: number): [number, number, number, number] {
  const [cx, cy] = capitalXY(id);
  const b = MAP_MAIN[id] || [cx, cy, cx, cy];
  const x0 = Math.min(b[0], cx), y0 = Math.min(b[1], cy), x1 = Math.max(b[2], cx), y1 = Math.max(b[3], cy);
  let w = Math.max((x1 - x0) * 1.7, 22 * MAP_K), h = Math.max((y1 - y0) * 1.7, (22 * MAP_K) / aspect);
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

function mapSvg(id: string, aspect = 1.9): string {
  const [vx, vy, vw, vh] = mapView(id, aspect);
  const [cx, cy] = capitalXY(id);
  const shape = MAP_SHAPE[id] || '';
  const r = vw / 70;   // marker size: the same on screen whatever the zoom
  const land = `<path class="land" d="${landPath()}"/>${shape ? `<path class="here" d="${shape}"/>` : ''}`;
  const mark = `<circle class="pulse" cx="${cx}" cy="${cy}" r="${r * 2.4}"/><circle class="pin" cx="${cx}" cy="${cy}" r="${r}"/>`;
  const zoomed = vw < MAP_W * 0.6;
  const inset = zoomed ? `
    <svg class="map-inset" viewBox="0 0 ${MAP_W} ${MAP_H}" aria-hidden="true">
      <rect class="sea" width="${MAP_W}" height="${MAP_H}"/>${land}
      <rect class="frame" x="${vx}" y="${vy}" width="${vw}" height="${vh}"/>
      <circle class="pin" cx="${cx}" cy="${cy}" r="14"/>
    </svg>` : '';
  return `<div class="map">
    <svg class="map-main" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="xMidYMid slice" role="img">
      ${wrapCopies(vx, vw, land + mark)}
    </svg>${inset}</div>`;
}
