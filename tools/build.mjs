#!/usr/bin/env node
// Builds the whole site from content/.   Run:  node tools/build.mjs
import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto'; import { createRequire } from 'module';
const R = path.resolve(import.meta.dirname, '..'), B = createRequire(import.meta.url)('../assets/build.js'), J = f => JSON.parse(fs.readFileSync(`${R}/content/${f}.json`, 'utf8'));
const v = createHash('md5').update(Buffer.concat(['site.css', 'paper.js', 'garnish.js', 'garnish-more.js', 'site.js'].map(f => fs.readFileSync(`${R}/assets/${f}`)))).digest('hex').slice(0, 8);
const out = B.build(J('site'), J('sizes'), { v }); fs.writeFileSync(`${R}/content/build.json`, JSON.stringify({ v }) + '\n');
for (const [p, t] of Object.entries(out)) { fs.mkdirSync(path.dirname(`${R}/${p}`), { recursive: true }); fs.writeFileSync(`${R}/${p}`, t) }
// the editor's own files carry a stamp too, so a browser never mixes an old one with a new one
const a = `${R}/admin/index.html`; if (fs.existsSync(a)) { const h = createHash('md5').update(Buffer.concat(['admin/admin.js', 'admin/admin.css', 'admin/service.js', 'assets/build.js'].map(f => fs.readFileSync(`${R}/${f}`)))).digest('hex').slice(0, 8); fs.writeFileSync(a, fs.readFileSync(a, 'utf8').replace(/\?v=\w+/g, '?v=' + h)) }
console.log(Object.keys(out).length, 'pages built');
