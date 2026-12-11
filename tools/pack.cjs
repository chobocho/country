// Packs the compiled scripts, the stylesheet and the sounds into one self-contained HTML file.
//   node tools/pack.cjs <project dir> <output html>
// Scripts are concatenated in tsconfig.json "files" order (every source file is a plain script),
// wrapped in one IIFE. Sounds (asset/snd/quiz_*.wav, from gamemaker's quiz pack) are inlined as base64.
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || '.');
const out = path.resolve(process.argv[3] || path.join(root, 'release', 'index.html'));
const fail = (msg) => { console.error('pack: ' + msg); process.exit(1); };

const tsconfig = JSON.parse(fs.readFileSync(path.join(root, 'tsconfig.json'), 'utf8'));
const parts = [];
for (const rel of tsconfig.files) {
  const js = path.join(root, 'build', rel.replace(/^src\//, '').replace(/\.ts$/, '.js'));
  if (!fs.existsSync(js)) fail('missing compiled file ' + js);
  parts.push('// ── ' + rel + '\n' + fs.readFileSync(js, 'utf8'));
}
let script = "(function () {\n'use strict';\n" + parts.join('\n') + '\n})();\n';
// tsc helpers come from the (Apache-2.0) compiler; the target is chosen so none are needed.
const helpers = script.match(/(?<![\w$])__(awaiter|generator|extends|assign|spreadArray|rest|values|read)\b/g);
if (helpers) fail('tsc helper found in output: ' + [...new Set(helpers)].join(', '));

const sndDir = path.join(root, 'asset', 'snd');
const sounds = {};
if (fs.existsSync(sndDir)) {
  for (const f of fs.readdirSync(sndDir).sort()) {
    const m = /^quiz_(.+)\.wav$/.exec(f);
    if (m) sounds[m[1]] = fs.readFileSync(path.join(sndDir, f)).toString('base64');
  }
}
if (!Object.keys(sounds).length) console.warn('pack: no sounds found in asset/snd (the app will be silent)');

const css = fs.readFileSync(path.join(root, 'src', 'style.css'), 'utf8');
const esc = (s) => s.replace(/<\/(script|style)/gi, '<\\/$1');
let html = fs.readFileSync(path.join(root, 'src', 'index.html'), 'utf8');
const put = (marker, text) => {
  if (html.indexOf(marker) < 0) fail('marker not found: ' + marker);
  html = html.replace(marker, () => text);
};
put('/*STYLE*/', esc(css));
put('/*SOUNDS*/', 'window.QUIZ_SOUNDS = ' + JSON.stringify(sounds) + ';');
put('/*SCRIPT*/', esc(script));
// src="${...}" is the flag image template (flagSvg); tests/run.cjs checks every flag image is a PNG data URI.
if (/\s(src|href)="(?!data:|#|\$\{)/.test(html)) fail('external reference left in output');

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`pack: ${path.relative(root, out)}  ${(html.length / 1024).toFixed(0)} KB  (scripts ${tsconfig.files.length}, sounds ${Object.keys(sounds).length})`);
