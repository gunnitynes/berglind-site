/* Turns the content (content/site.json + content/sizes.json) into the pages of the site.
   The same code runs in the editor (preview and publish) and on a computer (node tools/build.mjs). */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.BUILD = make(); })(typeof self === 'undefined' ? this : self, function () {
'use strict';
const e = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const plain = s => String(s).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// titles are set in sentence case; her capitals stay everywhere else. A title with small letters in it is left as it was written.
const soft = t => { if (/\p{Ll}/u.test(t)) return t; t = t.toLowerCase(); t = t.slice(0, 1).toUpperCase() + t.slice(1); return t.replaceAll('icelandic', 'Icelandic').replace(/no\. (\d+)/g, 'no.\u00a0$1') };
const file = n => /\.\w+$/.test(n) ? n : n + '.webp', small = n => file(n).replace(/(\.\w+)$/, '-s$1');
const year = w => (/\d{4}/.exec(w.date || '') || [''])[0];
const RESERVED = ['admin', 'assets', 'content', 'service', 'tools', 'exhibitions'];
const isLight = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b > .24 };
// Largest title size (in % of the screen's width) that fits its corner
function fit(text, width, height, cap) { let f = cap; while (f > 4) { let lines = 1, x = 0; for (const word of text.split(/\s+/).filter(Boolean)) { const l = [...word].length * .475 * f; if (l > width) { lines = 99; break } if (x && x + .22 * f + l > width) { lines++; x = l } else x += (x ? .22 * f : 0) + l } if (lines * f <= height) return f; f -= .25 } return f }
function video(u) { let m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{6,20})/.exec(u); if (m) return 'https://www.youtube-nocookie.com/embed/' + m[1]; m = /vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/.exec(u); return m ? 'https://player.vimeo.com/video/' + m[1] + (m[2] ? '?h=' + m[2] : '') : '' }

/* opts: v = stamp for scripts and styles; edit = mark every part with the field it comes from (only in the editor) */
function build(S, Z, opts = {}) {
  const V = opts.v || '0', out = {}, ALL = S.works, PH = ALL.find(w => w.kind === 'photography'), AB = ALL.find(w => w.kind === 'about'), W = ALL.filter(w => !w.hidden || w.kind), EX = W.filter(w => !w.kind);
  const M = S.words, F = S.front, X = S.show, C = S.settings, E = p => opts.edit ? ` data-e="${e(p)}"` : '';
  const size = n => Z.obj[n] || [1000, 1000], ar = n => size(n)[0] / size(n)[1];
  const obj = (n, alt, up, lazy = true) => { const [w, h] = size(n); return `<img class="cut " src="${up}assets/obj/${file(n)}" width="${w}" height="${h}" alt="${e(alt)}" draggable="false"${lazy ? ' loading=lazy' : ''}>` };
  const cloth = w => `data-colour="${e(w.colour)}" data-ink="${e(w.ink)}"`;
  function menu(up, cur) {
    const tags = []; for (const w of W) for (const t of w.tags) if (!tags.includes(t)) tags.push(t);
    const rows = W.filter(w => w !== AB).map(w => `<li data-tags="${e(w.tags.join('|'))}"><a href="${up}${w.slug}/" ${cloth(w)}${w.slug === cur ? ' aria-current="page"' : ''}>${obj(w.object, '', up)}<span class="dish"><b>${e(soft(w.title))}</b>${w.title2 ? `<em>${e(soft(w.title2))}</em>` : ''}<small>${e(w.tags.join(', '))}</small></span><i></i><span class="price">${year(w)}</span></a></li>`).join('');
    return `<dialog id="menu" aria-label="${e(M.index)}"><div class="card"><header><h2>${e(M.index)}</h2><button class="x" data-close>${e(M.close)}</button></header>
<div class="ingredients" role="group" aria-label="Filter works"><button aria-pressed="true" data-tag="">${e(M.all)}</button>${tags.map(t => `<button aria-pressed="false" data-tag="${e(t)}">${e(t)}</button>`).join('')}</div>
<ol>${rows}</ol><p class="ab"><a href="${up}${AB.slug}/" ${cloth(AB)}>${e(M.about)} ${e(S.name)}</a></p></div></dialog>`;
  }
  const [first, ...rest] = S.name.split(' ');
  function page(path, title, desc, main, w, up, img) {
    const cur = w ? w.slug : '', c = w || { colour: '', ink: '#1b1714' }, pic = C.url ? C.url.replace(/\/*$/, '/') + img : up + img;
    const look = (C.text && C.text !== 100 ? `html{font-size:${+C.text}%}` : '') + (C.css || '').replace(/<\/?style/gi, '');
    out[path] = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(title)}</title><meta name="description" content="${e(desc)}">${C.google ? '' : '<meta name="robots" content="noindex">'}<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:image" content="${e(pic)}"><meta name="theme-color" content="${e(c.colour || '#fbf8f1')}">
<script>document.documentElement.className="js"</script><link rel="icon" href="${up}assets/obj/${file(C.icon)}">
<link rel="stylesheet" href="${up}assets/site.css?v=${V}">${look ? `<style>${look}</style>` : ''}</head>
<body style="--colour:${e(c.colour || '#fbf8f1')};--ink:${e(c.ink)}" ${cloth(c)}${C.drift !== undefined && C.drift !== 1 ? ` data-drift="${+C.drift}"` : ''}>
<canvas id="paper" aria-hidden="true"></canvas>
<nav id="nav">${path.startsWith('exhibitions') ? corner(up) : ''}<a class="home${path.startsWith('exhibitions') ? ' wide' : ''}" href="${up || './'}" data-colour="" data-ink="#1b1714">${e(first)}<i> ${e(rest.join(' '))}</i></a><span${path.startsWith('exhibitions') ? ' class="wide"' : ''}><a href="${up}exhibitions/"${path.startsWith('exhibitions') || (w && EX.includes(w)) ? ' aria-current="true"' : ''}>${e(M.exhibitions)}</a><a href="${up}${PH.slug}/" ${cloth(PH)}${cur === PH.slug ? ' aria-current="true"' : ''}>${e(M.photography)}</a><a href="${up}${AB.slug}/" ${cloth(AB)}${w === AB ? ' aria-current="true"' : ''}>${e(M.about)}</a></span></nav>
${main}
${menu(up, cur)}
<dialog id="look" aria-label="Picture"><img alt=""><p></p><button data-step="-1" aria-label="Previous picture">Previous</button><button data-step="1" aria-label="Next picture">Next</button><button class="x" data-close>${e(M.close)}</button></dialog>
<script src="${up}assets/paper.js?v=${V}"></script><script src="${up}assets/garnish.js?v=${V}"></script><script src="${up}assets/site.js?v=${V}"></script></body></html>`;
  }
  // on a phone the exhibitions page has one small menu in the corner instead of the row of labels
  function corner(up) { return `<div class="corner"><button id="burger" aria-label="Menu" aria-expanded="false" aria-controls="drop"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><div id="drop" hidden><a href="${up}" data-colour="" data-ink="#1b1714">${e(first)}</a><a href="${up}exhibitions/" aria-current="true">${e(M.exhibitions)}</a><a href="${up}${PH.slug}/" ${cloth(PH)}>${e(M.photography)}</a><a href="${up}${AB.slug}/" ${cloth(AB)}>${e(M.about)}</a><button data-do="index">${e(M.index)}</button><button data-do="fresh">${e(M.fresh)}</button></div></div>`; }
  const pos = t => `--x:${t[0]};--y:${t[1]};--w:${t[2]};--r:${t[3] || 0}deg;z-index:${t[4] || 2}`, english = w => soft(w.title2 || w.title);

  // ---- the opening: her name and three ways in
  const go = { exhibitions: ['exhibitions', { colour: F.colour, ink: '#fdfaf4' }], photography: [PH.slug, PH], about: [AB.slug, AB] };
  const way = (x, i) => `<a class="thing" href="${go[x.to][0]}/" style="--ar:${ar(x.object).toFixed(4)}" ${cloth(go[x.to][1])} draggable="false"${E('front.ways.' + i)}>${obj(x.object, x.alt, '', false)}<span class="plate"><b>${e(M[x.to])}</b></span></a>`;
  const share = 'assets/obj/' + file(C.image);
  page('index.html', S.name, S.description, `<main id="main" class="table opening"${E('name')}><h1>${e(S.name)}</h1><p class="lead"${E('front.lead')}>${F.lead.map(e).join('<br>')}</p><div class="ways">${F.ways.map(way).join('')}</div></main>`, null, '', share);

  // ---- the exhibitions: things to push about on wet paper
  const deep = Math.max(20, ...EX.map(w => w.table[1] + w.table[2] / ar(w.object))) + 7;
  page('exhibitions/index.html', `${M.exhibitions} – ${S.name}`, X.description || `${M.exhibitions} – ${S.name}`, `<main id="main" class="table show" style="--th:${deep.toFixed(0)}vw"${E('show.heading')}><h1>${e(X.heading)}</h1><div class="tools"><p${E('show.intro')}>${e(X.intro)}</p><button id="openmenu" aria-haspopup="dialog">${e(M.index)}</button><button id="fresh">${e(M.fresh)}</button></div>${EX.map((w, i) => `<a class="thing${w.table[0] === 0 ? ' o-l' : ''}" href="../${w.slug}/" style="${pos(w.table)}" ${cloth(w)} aria-label="${e(english(w))}" draggable="false"${E('open.' + w.id)}>${obj(w.object, w.objectAlt, '../', i > 9)}<span class="plate"><b>${e(english(w))}</b></span></a>`).join('')}</main>`, null, '../', share);

  // ---- one page for each work
  const SCENE = { hd3: 'under', cake: 'under', note: 'under' };
  const whole = w => w.title + (w.title2 ? ' // ' + w.title2 : ''), pic = n => Z.img[n] || [1600, 1067];
  function fig(w, i) { const n = w.images[i], [w_, h] = pic(n), r = w_ / h, cap = (w.captions || {})[n] || '';
    return `<a class="print ${r < .95 ? 'tall' : 'wide'}" style="--ar:${r.toFixed(4)}" href="../assets/img/${file(n)}"${cap ? ` data-caption="${e(cap)}"` : ''}${E('picture.' + n)}><img src="../assets/img/${small(n)}" srcset="../assets/img/${small(n)} ${Math.min(800, w_, Math.round(900 * r))}w, ../assets/img/${file(n)} ${w_}w" sizes="${w === PH ? '(max-width:700px) 92vw, 90vw' : '(max-width:700px) 92vw, 50vw'}" width="${w_}" height="${h}" alt="${e(cap || `${whole(w)}, picture ${i + 1} of ${w.images.length}`)}" ${i > 1 ? 'loading=lazy' : ''}></a>` }
  // Rows of pictures; every row fills the page, heights follow the pictures
  function rows(w) { const I = w.images.map((_, i) => i), a = w.images.map(n => pic(n)[0] / pic(n)[1]), g = w.layout || '', html = [];
    if (g === 'dictionary') { const A = [], B = []; if (I.length === 8) I.forEach(i => ([0, 2, 3, 4].includes(i) ? A : B).push(i)); else { let x = 0, y = 0; I.forEach(i => { if (x <= y) { A.push(i); x += 1 / a[i] } else { B.push(i); y += 1 / a[i] } }) }
      return `<div class="facing"><div>${A.map(i => fig(w, i)).join('')}</div><div>${B.map(i => fig(w, i)).join('')}</div></div>` }
    const target = g === 'pairs' ? [2.6] : g === 'pantry' ? [4.2, 2.8, 3.6] : [1.5, 3.0, 2.2, 3.4]; let k = 0;
    while (I.length) { const t = target[k % target.length], row = [I.shift()], sum = () => row.reduce((s, i) => s + a[i], 0); while (I.length && (g === 'pairs' ? row.length < 2 : sum() + a[I[0]] * .5 < t)) row.push(I.shift());
      const s = sum(), solo = row.length === 1, width = solo && s > 1 ? Math.min(100, k === 0 && s > 1.2 ? 92 : 72) : Math.min(100, s * (solo ? 46 : 60));
      html.push(`<div class="row ${'lrc'[k % 3]}" style="--rw:${width.toFixed(1)}%">${row.map(i => fig(w, i)).join('')}</div>`); k++ }
    return html.join('') }
  // Photography: one picture at a time, or two that belong together, always whole and always the same height
  function sheets(w) { const html = [], both = new Set(w.together || []); for (let i = 0; i < w.images.length; i++) { const g = [i]; if (both.has(w.images[i]) && i + 1 < w.images.length) g.push(++i); html.push(`<div class="sheet ${g.length === 1 ? 'one' : 'two'}">${g.map(j => fig(w, j)).join('')}</div>`) } return html.join('') }
  for (const w of W) {
    const about = w === AB, nx = w === PH || !EX.length ? (about ? PH : AB) : about ? EX[0] : EX[(EX.indexOf(w) + 1) % EX.length], scene = SCENE[w.object] || 'right', script = about ? S.name : soft(w.title), fs = fit(script, ...(scene === 'under' ? [80, 13, 6.4] : [43, 34, 6.6]));
    let t = w.text.map((x, i) => `<p${E('text')}>${x}</p>`).join('');
    // About: her name is already the big letters, so the text begins in the middle of the sentence (screen readers still get all of it)
    if (about) t = t.replace(/^<p([^>]*)>/, (_, a) => `<p${a}><span class="vh">${e(S.name)} </span>`);
    if (about && (S.contact || []).length) t += `<p class="contact"${E('contact')}>${S.contact.map(c => `<a href="${e(c.url)}">${e(c.label)}</a>`).join('<br>')}</p>`;
    const meta = w.tags.map(x => `<li><button data-ingredient="${e(x)}">${e(x)}</button></li>`).join(''), y = year(w);
    const next = `<a class="thing nextup" href="../${nx.slug}/" ${cloth(nx)} aria-label="${e(M.next)}: ${e(soft(nx.title))}" draggable="false">${obj(nx.object, nx.objectAlt, '../')}<span class="plate"><b>${e(M.next)}</b></span></a></main>`;
    const films = (w.videos || []).map(video).filter(Boolean).map(u => `<div class="film"${E('videos')}><iframe src="${e(u)}" title="${e(whole(w))}, video" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen></iframe></div>`).join('');
    let main, c = w;
    if (w === PH) { main = `<main id="main" class="work photo first"><header class="hero quiet"${E('title')}><h1><span class="script">${e(script)}</span></h1></header>${t ? `<section class="words"><div class="body">${t}</div></section>` : ''}<section class="prints">${sheets(w)}</section>
${next}`; c = { ...w, colour: '', ink: '#1b1714' } }
    else {
      const face = about && w.images.length ? pic(w.images[0]) : null, thing = face ? `<img class="cut" src="../assets/img/${file(w.images[0])}" alt="${e(w.objectAlt)}" width="${face[0]}" height="${face[1]}" draggable="false">` : obj(w.object, w.objectAlt, '../', false);
      const title = `<h1><span class="script" style="--fs:${fs.toFixed(2)};--fm:${fit(script, 80, 60, 12).toFixed(2)}">${e(script)}</span>${w.title2 ? `<span class="sub">${e(soft(w.title2))}</span>` : ''}${y ? `<span class="when">${y}</span>` : ''}</h1>`;
      main = `<main id="main" class="work first g-${w.garnish || 'plain'} l-${w.layout || 'rows'}${about ? ' about' : ''}${t ? '' : ' notext'}" data-garnish="${e(w.garnish)}"><section class="hero s-${scene} o-${e(about ? 'mirrorphoto' : w.object)}"${E(about ? 'name' : 'title')}><div class="thing served" style="--ar:${ar(w.object).toFixed(4)}"${E('object')}>${thing}</div>${title}${about ? `<p class="lead">${S.front.lead.map(e).join('<br>')}</p>` : ''}</section>
<section class="words"><div class="info">${w.date ? `<p class=date${E('date')}>${e(w.date)}</p>` : ''}${meta ? `<ul class=tags${E('tags')}>${meta}</ul>` : ''}</div><div class="body">${t}</div></section>${films}<section class="prints">${rows(w)}</section>
${next}`;
    }
    page(w.slug + '/index.html', about ? w.title : `${whole(w)} – ${S.name}`, w.text.length ? [...plain((about ? S.name + ' ' : '') + w.text[0])].slice(0, 200).join('') : whole(w), main, c, '../', w.images.length ? 'assets/img/' + file(w.images[0]) : share);
    if (w === PH) out[w.slug + '/index.html'] = out[w.slug + '/index.html'];
  }
  // an address that has been changed still leads to the page
  for (const [from, id] of Object.entries(S.moved || {})) { const w = W.find(x => x.id === id); if (w && !out[from + '/index.html'] && !RESERVED.includes(from)) out[from + '/index.html'] = `<!doctype html><meta charset="utf-8"><title>${e(soft(w.title))}</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=../${w.slug}/"><a href="../${w.slug}/">${e(soft(w.title))}</a>` }
  return out;
}
return { build, soft, year, video, file, small, isLight, RESERVED, plain };
});
