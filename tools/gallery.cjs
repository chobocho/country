// Writes build/gallery.html: every flag with its code and name, for checking the drawings by eye.
//   node tools/gallery.cjs
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
global.COUNTRIES = []; global.FLAGS = {};
for (const dir of ['data', 'flags']) {
  for (const f of ['asia', 'europe', 'africa', 'americas', 'oceania']) {
    const p = path.join(root, 'src', dir, f + '.ts');
    if (fs.existsSync(p)) (0, eval)(fs.readFileSync(p, 'utf8'));
  }
}
const imgs = path.join(root, 'src', 'flags', 'images.ts');
if (fs.existsSync(imgs)) (0, eval)(fs.readFileSync(imgs, 'utf8'));
const cells = COUNTRIES.map((c) => {
  const f = FLAGS[c.id];
  const svg = !f ? '<b>MISSING</b>' : f.img ? `<img src="${f.img}" alt="">` : `<svg viewBox="0 0 ${f.w} ${f.h}" xmlns="http://www.w3.org/2000/svg">${f.body}</svg>`;
  return `<figure>${svg}<figcaption>${c.id} · ${c.nameKo} · ${c.nameEn}</figcaption></figure>`;
}).join('\n');
const html = `<!DOCTYPE html><meta charset="utf-8"><title>flags</title><style>
body{font:12px sans-serif;background:#ccc;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;padding:10px}
figure{margin:0;background:#fff;padding:6px}svg,img{width:100%;height:110px;display:block;object-fit:contain}</style>${cells}`;
fs.mkdirSync(path.join(root, 'build'), { recursive: true });
fs.writeFileSync(path.join(root, 'build', 'gallery.html'), html);
console.log('build/gallery.html', COUNTRIES.length, 'countries,', Object.keys(FLAGS).length, 'flags');
