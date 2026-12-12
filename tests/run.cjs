// Tests for data, flags and pure logic. Run after `tsc -p tsconfig.json` (./build.sh --test does both).
//   node tests/run.cjs
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const tsconfig = JSON.parse(fs.readFileSync(path.join(root, 'tsconfig.json'), 'utf8'));
// Everything but the entry point (which boots the DOM UI).
const code = tsconfig.files.filter((f) => !/main\.ts$/.test(f))
  .map((f) => fs.readFileSync(path.join(root, 'build', f.replace(/^src\//, '').replace(/\.ts$/, '.js')), 'utf8'))
  .join('\n') + `
globalThis.__T = { COUNTRIES, FLAGS, filterCountries, sortCountries, buildQuiz, scoreFor, makeRng, shuffled, normalize,
  fieldText, formatPopulation, formatCityPop, emptyRecords, recordAnswer, recordSession, migrateRecords, isMastered, weakness, LEVELS, setLang, t, HELP,
  COUNTRY_TEXT, STRINGS, LANGS, CAPITAL_LL, MAP_ISLETS, MAP_ALSO, mapView, mapSvg, insetCorner, MAP_SHAPE, MAP_MAIN, MAP_K, MAP_TOP, PadReader, stepRect, isStandardPad, GOV_LABEL, OFFICE_LABEL, govText, countryName, capitalName, secondName, introLines };`;
const ctx = { console, Date, Math, JSON, setTimeout, clearTimeout };
vm.createContext(ctx);
vm.runInContext(code, ctx);
const T = ctx.__T;

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failed++; console.log('FAIL ' + name + '\n   ' + (e && e.message)); }
}
function eq(a, b, msg) { if (a !== b) throw new Error(`${msg || ''} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); }
function ok(v, msg) { if (!v) throw new Error(msg || 'assertion failed'); }

const UN = ('af am az bh bd bt bn kh cn cy ge in id ir iq il jp jo kz kw kg la lb my mv mn mm np om pk ph qa kr sa sg lk sy tj th tl tr tm ae uz vn ye ' +
  'al ad at by be ba bg hr cz dk ee fi fr de gr hu is ie it lv li lt lu mt md mc me nl mk no pl pt ro ru sm rs sk si es se ch ua gb va ' +
  'dz ao bj bw bf bi cv cm cf td km cg cd ci dj eg gq er sz et ga gm gh gn gw ke ls lr ly mg mw ml mr mu ma mz na ne ng rw st sn sc sl so za ss sd tz tg tn ug zm zw ' +
  'ag ar bs bb bz bo br ca cl co cr cu dm do ec sv gd gt gy ht hn jm mx ni pa py pe kn lc vc sr tt us uy ve ' +
  'au fj ki mh fm nr nz pw pg ws sb to tv vu').split(' ');

// ── data ──
test('193 countries: UN members except North Korea, plus Vatican', () => {
  eq(UN.length, 193);
  const ids = T.COUNTRIES.map((c) => c.id);
  eq(new Set(ids).size, ids.length, 'unique ids');
  eq(ids.length, 193);
  for (const id of UN) ok(ids.includes(id), 'missing ' + id);
  ok(!ids.includes('kp') && !ids.includes('tw'), 'kp/tw excluded');
});

test('every country has complete fields', () => {
  for (const c of T.COUNTRIES) {
    for (const k of ['nameKo', 'nameEn', 'capitalKo', 'capitalEn']) ok(typeof c[k] === 'string' && c[k].trim(), `${c.id}.${k}`);
    eq(!c.secondKo, !c.secondEn, c.id + ' second ko/en both or neither');
    ok(c.secondEn !== c.capitalEn, c.id + ' second city equals capital');
    ok(c.population > 0 && Number.isInteger(c.population), c.id + ' population');
    ok(Number.isInteger(c.capitalPop) && c.capitalPop > 0 && c.capitalPop <= c.population, c.id + ' capitalPop');
    ok(Number.isInteger(c.secondPop) && (c.secondEn ? c.secondPop > 0 && c.secondPop <= c.population : c.secondPop === 0), c.id + ' secondPop');
    ok(c.gdpPerCapita > 0, c.id + ' gdp');
    ok(['asia', 'europe', 'africa', 'americas', 'oceania'].includes(c.continent), c.id + ' continent');
    eq(c.introKo.length, 3, c.id + ' introKo'); eq(c.introEn.length, 3, c.id + ' introEn');
    // Each intro line must fit on one line of a phone card.
    for (const s of c.introKo) ok(s && [...s].length <= 22 && s.endsWith('다.'), `${c.id} introKo too long: ${s}`);
    for (const s of c.introEn) ok(s && s.length <= 42 && s.endsWith('.'), `${c.id} introEn too long: ${s}`);
  }
});

test('only city-states have no second city', () => {
  const none = T.COUNTRIES.filter((c) => !c.secondEn).map((c) => c.id).sort();
  ok(none.every((id) => ['sg', 'va'].includes(id)), 'unexpected empty second city: ' + none.join(','));
});

test('Korean and English names are unique', () => {
  eq(new Set(T.COUNTRIES.map((c) => c.nameKo)).size, 193);
  eq(new Set(T.COUNTRIES.map((c) => c.nameEn)).size, 193);
});

// ── flags ──
test('every country has a flag with sane markup', () => {
  for (const c of T.COUNTRIES) {
    const f = T.FLAGS[c.id];
    ok(f, 'no flag for ' + c.id);
    ok(f.w > 0 && f.h > 0, c.id + ' size');
    if (f.img !== undefined) {
      ok(/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(f.img), c.id + ' img is not a PNG data URI');
      eq(f.body, '', c.id + ' img flag with SVG body');
      continue;
    }
    ok(!/<(text|image|script|style|foreignObject)\b/i.test(f.body), c.id + ' forbidden element');
    ok(!/(href|src)\s*=\s*"(?!#)/i.test(f.body), c.id + ' external reference');
    ok(!/NaN|undefined/.test(f.body), c.id + ' NaN in markup');
    const ids = f.body.match(/\bid="([^"]+)"/g) || [];
    for (const m of ids) ok(m.indexOf('id="f-' + c.id + '-') === 0, c.id + ' id without prefix: ' + m);
    // balanced tags
    const stack = [];
    const re = /<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g;
    let m;
    while ((m = re.exec(f.body))) {
      if (m[3]) continue;
      if (m[1]) { const top = stack.pop(); ok(top === m[2], `${c.id} tag mismatch </${m[2]}> vs <${top}>`); }
      else stack.push(m[2]);
    }
    eq(stack.length, 0, c.id + ' unclosed tags');
  }
  eq(Object.keys(T.FLAGS).length, 193, 'no extra flags');
});

// ── search & sort ──
test('search by name, capital and second city in both languages', () => {
  const ids = (q) => T.filterCountries(T.COUNTRIES, q, 'all').map((c) => c.id);
  ok(ids('서울').includes('kr'));
  ok(ids('seoul').includes('kr'));
  ok(ids('부산').includes('kr'));
  ok(ids('sao paulo').includes('br'), 'accent-insensitive');
  ok(ids('SÃO PAULO').includes('br'));
  ok(ids('japan').includes('jp'));
  eq(ids('zzzz').length, 0);
  eq(T.filterCountries(T.COUNTRIES, '', 'oceania').length, 14);
});

test('sorting', () => {
  const en = T.sortCountries(T.COUNTRIES, 'en');
  eq(en[0].id, 'af');
  const ko = T.sortCountries(T.COUNTRIES, 'ko');
  ok(ko[0].nameKo.localeCompare(ko[1].nameKo, 'ko') <= 0);
  const pop = T.sortCountries(T.COUNTRIES, 'pop');
  ok(['in', 'cn'].includes(pop[0].id), 'most populous');
  eq(pop[pop.length - 1].id, 'va');
});

// ── quiz ──
test('quizzes: counts, four distinct choices, answer included', () => {
  const fields = ['flag', 'name', 'capital', 'second', 'random'];
  for (let seed = 1; seed <= 40; seed++) {
    for (const level of ['easy', 'normal', 'hard']) {
      for (const ask of fields) for (const answer of fields) {
        if (ask === answer && ask !== 'random') continue;
        const setup = { level, ask, answer, continent: 'all', weakOnly: seed % 2 === 0 };
        const qs = T.buildQuiz(T.COUNTRIES, setup, {}, T.makeRng(seed));
        eq(qs.length, T.LEVELS[level].count, `${level} ${ask}->${answer} count`);
        const seen = new Set();
        for (const q of qs) {
          ok(!seen.has(q.country.id), 'repeated country'); seen.add(q.country.id);
          ok(q.ask !== q.answer, 'ask == answer');
          eq(q.choices.length, 4);
          ok(q.choices.includes(q.country), 'answer included');
          const texts = q.choices.map((c) => q.answer === 'flag' ? c.id : T.normalize(T.fieldText(c, q.answer, 'en')));
          eq(new Set(texts).size, 4, 'distinct choices');
          if (q.ask === 'second' || q.answer === 'second') ok(q.choices.every((c) => c.secondEn), 'second city exists');
        }
      }
    }
  }
});

test('normal level prefers same-continent choices; easy prefers others', () => {
  const qs = T.buildQuiz(T.COUNTRIES, { level: 'normal', ask: 'flag', answer: 'name', continent: 'all', weakOnly: false }, {}, T.makeRng(7));
  for (const q of qs) ok(q.choices.every((c) => c.continent === q.country.continent), 'same continent');
  const qe = T.buildQuiz(T.COUNTRIES, { level: 'easy', ask: 'flag', answer: 'name', continent: 'all', weakOnly: false }, {}, T.makeRng(7));
  for (const q of qe) eq(q.choices.filter((c) => c.continent === q.country.continent).length, 1, 'other continents');
});

test('region filter and small regions', () => {
  const qs = T.buildQuiz(T.COUNTRIES, { level: 'hard', ask: 'name', answer: 'capital', continent: 'oceania', weakOnly: false }, {}, T.makeRng(3));
  eq(qs.length, 14, 'oceania has only 14 cards');
  ok(qs.every((q) => q.country.continent === 'oceania'));
});

test('weak cards come first', () => {
  const cards = {};
  for (const c of T.COUNTRIES) cards[c.id] = { right: 5, wrong: 0, views: 0, last: 0 };
  for (const id of ['kr', 'jp', 'fr', 'br', 'eg']) cards[id] = { right: 0, wrong: 5, views: 0, last: 0 };
  const qs = T.buildQuiz(T.COUNTRIES, { level: 'easy', ask: 'flag', answer: 'name', continent: 'all', weakOnly: true }, cards, T.makeRng(11));
  const ids = qs.map((q) => q.country.id);
  for (const id of ['kr', 'jp', 'fr', 'br', 'eg']) ok(ids.includes(id), 'weak card ' + id);
});

test('score: combo up to x2, time bonus', () => {
  eq(T.scoreFor(1, 0), 100);
  eq(T.scoreFor(2, 0), 110);
  eq(T.scoreFor(11, 0), 200);
  eq(T.scoreFor(30, 0), 200);
  eq(T.scoreFor(1, 4.2), 150);
});

// ── records ──
test('records: answers, sessions, best, mastery, migration', () => {
  const r = T.emptyRecords();
  const now = Date.now();
  for (let i = 0; i < 3; i++) T.recordAnswer(r, 'kr', true, now);
  ok(T.isMastered(r.cards.kr));
  T.recordAnswer(r, 'kr', false, now);
  ok(T.isMastered(r.cards.kr) === false, '3/4 < 80%');
  const s = { at: now, level: 'hard', ask: 'flag', answer: 'name', continent: 'all', score: 900, right: 8, total: 20, maxCombo: 5, ms: 1 };
  ok(T.recordSession(r, s));
  ok(!T.recordSession(r, { ...s, score: 100 }));
  eq(r.best.hard, 900);
  eq(r.bestCombo, 5);
  const m = T.migrateRecords({ cards: { kr: { right: 1, wrong: 0, views: 0, last: 0 } }, best: { easy: 3 } });
  eq(m.best.easy, 3); eq(m.best.hard, 0); eq(m.sessions.length, 0);
  eq(T.migrateRecords(null).version, 1);
});

test('gamepad reader and focus steps', () => {
  const B = (on) => { const b = new Array(17).fill(false); for (const i of on) b[i] = true; return b; };
  const r = new T.PadReader();
  r.prime({ buttons: B([0]), axes: [0, 0] }, 0);                       // the press that woke the pad up
  eq(r.read({ buttons: B([0]), axes: [0, 0] }, 16).join(), '', 'waking press is not a press');
  eq(r.read({ buttons: B([]), axes: [0, 0] }, 32).join(), '');
  eq(r.read({ buttons: B([0]), axes: [0, 0] }, 48).join(), 'press');
  eq(r.read({ buttons: B([1, 4]), axes: [0, 0] }, 64).join(), 'back,prev');
  eq(r.read({ buttons: B([]), axes: [0.9, 0.2] }, 100).join(), 'right', 'stick right');
  eq(r.read({ buttons: B([]), axes: [0.9, 0.2] }, 300).join(), '', 'held: waits before repeating');
  eq(r.read({ buttons: B([]), axes: [0.9, 0.2] }, 490).join(), 'right', 'held: repeats');
  eq(r.read({ buttons: B([13]), axes: [0, 0] }, 520).join(), 'down', 'd-pad');
  ok(T.isStandardPad('standard') && !T.isStandardPad(''), 'standard mapping only');
  // 2×2 grid of choices, plus a wide button below
  const g = [{ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 0, w: 10, h: 10 }, { x: 0, y: 20, w: 10, h: 10 }, { x: 20, y: 20, w: 10, h: 10 }, { x: 0, y: 40, w: 30, h: 10 }];
  eq(T.stepRect(g[0], g, 1, 0), 1); eq(T.stepRect(g[0], g, 0, 1), 2); eq(T.stepRect(g[3], g, -1, 0), 2);
  eq(T.stepRect(g[3], g, 0, 1), 4, 'wide button below'); eq(T.stepRect(g[1], g, 1, 0), -1, 'nothing to the right');
  eq(T.stepRect(g[1], g, 1, 0, true), -1); eq(T.stepRect(g[2], g, 1, 0, true), 3, 'same row');
});

test('map: every capital lies in (or next to) its country', () => {
  const rings = (d) => d.split('z').filter(Boolean).map((sub) => {
    const n = sub.replace(/[Ml]/g, ' ').replace(/-/g, ' -').trim().split(/\s+/).map(Number);
    const pts = [[n[0], n[1]]];
    for (let i = 2; i + 1 < n.length; i += 2) { const p = pts[pts.length - 1]; pts.push([p[0] + n[i], p[1] + n[i + 1]]); }
    return pts;
  });
  const inside = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const dist = (pts, x, y) => Math.min(...pts.map(([a, b]) => Math.hypot(a - x, b - y)));
  const bad = [];
  for (const c of T.COUNTRIES) {
    const ll = T.CAPITAL_LL[c.id];
    if (!ll) { bad.push(c.id + ' no coordinates'); continue; }
    ok(ll[0] > -60 && ll[0] < 84 && ll[1] >= -180 && ll[1] <= 180, c.id + ' coordinates out of range');
    const d = T.MAP_SHAPE[c.id];
    if (!d) continue;   // too small for the map: shown by its capital alone
    const x = (ll[1] + 180) * T.MAP_K, y = (T.MAP_TOP - ll[0]) * T.MAP_K;
    const rs = rings(d);
    if (rs.some((r) => inside(r, x, y))) continue;
    const near = Math.min(...rs.map((r) => dist(r, x, y)));
    if (c.id === 'gq' && near < 12) continue;   // Malabo is on Bioko, an island too small for this scale
    if (near > 6) bad.push(`${c.id} ${near.toFixed(1)} units off`);   // coarse coastlines: allow 1.5°
  }
  eq(bad.join(', '), '');
  eq(Object.keys(T.CAPITAL_LL).length, 193);
  eq((T.MAP_ISLETS.kr || []).length, 3, 'Korea: Jeju, Ulleung, Dokdo');
  for (const id of Object.keys(T.MAP_ISLETS)) ok(T.CAPITAL_LL[id], id + ' islets of an unknown country');
  // Jeju, Ulleung and Dokdo show on the maps of Japan and China too: as land, well inside the view, clear of the inset.
  for (const id of ['jp', 'cn']) {
    ok((T.MAP_ALSO[id] || []).indexOf('kr') >= 0, id + ' map keeps Korean islands in view');
    const [vx, vy, vw, vh] = T.mapView(id, 1.9);
    const corner = T.insetCorner(id, vx, vy, vw, vh);
    for (const [lat, lon] of T.MAP_ISLETS.kr) {
      const rx = ((lon + 180) * T.MAP_K - vx) / vw, ry = ((T.MAP_TOP - lat) * T.MAP_K - vy) / vh;
      ok(rx > 0.05 && rx < 0.95 && ry > 0.05 && ry < 0.95, `${id}: island ${lat},${lon} at ${rx.toFixed(2)},${ry.toFixed(2)}`);
      // the inset is 34% wide and (world 2.5:1 in a 1.9:1 card) about 26% high, plus its margin
      const under = corner === 'bl' ? rx < 0.37 && ry > 0.7 : corner === 'br' ? rx > 0.63 && ry > 0.7 : rx < 0.37 && ry < 0.3;
      ok(!under, `${id}: island ${lat},${lon} under the ${corner} inset`);
    }
    eq((T.mapSvg(id).match(/<ellipse class="land"/g) || []).length >= 3, true, id + ' draws the islands as land');
    ok(!/<ellipse class="here"/.test(T.mapSvg(id)), id + ' must not colour Korean islands as its own');
  }
  eq((T.mapSvg('kr').match(/<ellipse class="here"/g) || []).length >= 3, true, 'Korea colours its islands');
  for (const id of Object.keys(T.MAP_SHAPE)) ok(T.MAP_MAIN[id] && T.CAPITAL_LL[id], id + ' shape without box or capital');
});

test('government data', () => {
  for (const c of T.COUNTRIES) {
    ok(T.GOV_LABEL[c.gov], c.id + ' gov ' + c.gov);
    ok(T.OFFICE_LABEL[c.head], c.id + ' head ' + c.head);
    ok(c.leader === '' || T.OFFICE_LABEL[c.leader], c.id + ' leader ' + c.leader);
    for (const l of T.LANGS) ok(T.govText(c, l), c.id + ' govText ' + l);
  }
  for (const m of [T.GOV_LABEL, T.OFFICE_LABEL]) for (const k of Object.keys(m)) for (const l of T.LANGS) ok(m[k][l], `label ${k} ${l}`);
});

test('Japanese and Chinese texts', () => {
  for (const l of ['ja', 'zh']) {
    const max = l === 'ja' ? 20 : 18;
    eq(Object.keys(T.COUNTRY_TEXT[l]).length, T.COUNTRIES.length, l + ' country count');
    for (const c of T.COUNTRIES) {
      const x = T.COUNTRY_TEXT[l][c.id];
      ok(x && x.name && x.capital, `${l} ${c.id} names`);
      if (!x) continue;
      eq(!x.second, !c.secondEn, `${l} ${c.id} second city`);
      eq(x.intro.length, 3, `${l} ${c.id} intro lines`);
      for (const s of x.intro) ok([...s].length <= max && s.endsWith('。'), `${l} ${c.id} intro too long: ${s}`);
    }
  }
  const kr = T.COUNTRIES.find((c) => c.id === 'kr');
  for (const l of T.LANGS) { ok(T.countryName(kr, l) && T.capitalName(kr, l) && T.secondName(kr, l), 'names in ' + l); eq(T.introLines(kr, l).length, 3); }
  ok(T.filterCountries(T.COUNTRIES, 'ソウル', 'all').some((c) => c.id === 'kr'), 'search in Japanese');
  ok(T.filterCountries(T.COUNTRIES, '首尔', 'all').some((c) => c.id === 'kr'), 'search in Chinese');
  eq(T.sortCountries(T.COUNTRIES, 'ja').length, T.COUNTRIES.length);
});

test('every UI string and help page has all four languages', () => {
  for (const k of Object.keys(T.STRINGS)) for (const l of T.LANGS) ok(T.STRINGS[k][l], `string ${k} lacks ${l}`);
  for (const h of T.HELP) for (const l of T.LANGS) { ok(h.title[l], 'help title ' + l); eq(h.body[l].length, h.body.en.length, 'help body ' + l); }
});

test('formatting and strings', () => {
  eq(T.formatPopulation(51600000, 'ko'), '5,160만 명');
  eq(T.formatPopulation(1450000000, 'ko'), '14억 5,000만 명');
  eq(T.formatPopulation(51600000, 'en'), '51.6 million');
  eq(T.formatCityPop(9390000, 'ko'), '939만 명'); eq(T.formatCityPop(45200, 'ko'), '4.5만 명'); eq(T.formatCityPop(8000, 'ko'), '8,000명');
  eq(T.formatPopulation(51600000, 'ja'), '5,160万人'); eq(T.formatPopulation(1450000000, 'zh'), '14亿5,000万人');
  eq(T.formatCityPop(9390000, 'ja'), '939万人'); eq(T.formatCityPop(45200, 'zh'), '4.5万人');
  eq(T.formatCityPop(9390000, 'en'), '9.4M'); eq(T.formatCityPop(12400000, 'en'), '12M'); eq(T.formatCityPop(452000, 'en'), '452K'); eq(T.formatCityPop(0, 'en'), '');
  T.setLang('en'); eq(T.t('cardsCount', { n: 3 }), '3 cards');
  T.setLang('ko'); eq(T.t('cardsCount', { n: 3 }), '3장');
  eq(T.HELP.length, 7);
});

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
