// The service on its own.   npm test
import { start } from './start-test.mjs';
let bad = 0; const ok = (t, v) => { console.log((v ? 'PASS ' : 'FAIL ') + t); if (!v) bad++ }, O = 'http://localhost:8811', s = await start('test-password-1', O);
const call = async (m, p, b, t, origin = O) => { const r = await fetch(s.url + p, { method: m, headers: { ...(origin ? { Origin: origin } : {}), ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: b && JSON.stringify(b) }); return [r.status, await r.json().catch(() => null), r.headers] };
try {
  ok('another website is refused', (await call('GET', '/', null, null, 'https://evil.example'))[0] === 403);
  for (const [m, p] of [['GET', '/load'], ['GET', '/history'], ['POST', '/blob'], ['POST', '/publish'], ['POST', '/password']]) ok('needs sign-in: ' + p, (await call(m, p, m === 'POST' ? {} : null))[0] === 401);
  ok('wrong password', (await call('POST', '/login', { p: s.hash('nope') }))[0] === 403);
  const [c, l] = await call('POST', '/login', { p: s.hash('test-password-1') }), t = l.token; ok('right password', c === 200 && /^\w{64}$/.test(t));
  const [, d] = await call('GET', '/load', null, t), site = d.site, sha = d.shas['content/site.json']; ok('content arrives', JSON.parse(site).works.length > 20);
  const pub = (o, f = sha) => call('POST', '/publish', { files: { 'content/site.json': site + ' ' }, sha: f, ...o }, t);
  for (const p of ['admin/index.html', 'assets/site.js', 'service/worker.js', 'content/build.json', '../x/index.html', '.github/workflows/x.yml', 'a/b/index.html']) ok('may not write ' + p, (await pub({ files: { 'content/site.json': site, [p]: '<!doctype html>' } }))[0] === 400);
  ok('may not delete the front page', (await pub({ dels: ['index.html'] }))[0] === 400); ok('damaged content refused', (await pub({ files: { 'content/site.json': '{"works":' } }))[0] === 400); ok('only pictures', (await pub({ adds: { 'assets/img/x.svg': 'a'.repeat(40) } }))[0] === 400);
  const [, b] = await call('POST', '/blob', { content: 'aGVsbG8=', encoding: 'base64' }, t), [pc, pr] = await pub({ files: { 'content/site.json': site + ' ', 'NEW/index.html': '<!doctype html>hi' }, adds: { 'assets/img/new.webp': b.sha }, dels: ['TEXTS/index.html', 'NEVER/index.html'], note: 'one two' });
  ok('publish: page, picture, removal in one go', pc === 200 && String(s.hub.read('NEW/index.html')) === '<!doctype html>hi' && String(s.hub.read('assets/img/new.webp')) === 'hello' && !s.hub.files().has('TEXTS/index.html') && s.hub.files().has('assets/site.js'));
  ok('an old copy is refused', (await pub({}))[0] === 409); ok('the new one is not', (await pub({ files: { 'content/site.json': site } }, pr.sha))[0] === 200);
  const [, hi] = await call('GET', '/history', null, t); ok('history', hi.versions[1].message === 'one two'); ok('an earlier version opens', (await call('GET', '/version/' + hi.versions[1].sha, null, t))[1].site === site + ' ');
  ok('new password needs the old one', (await call('POST', '/password', { p: s.hash('x'), next: s.hash('second-one') }, t))[0] === 403);
  const [, n] = await call('POST', '/password', { p: s.hash('test-password-1'), next: s.hash('second-one') }, t); ok('password changed, old sign-in ends', n.token && (await call('GET', '/history', null, t))[0] === 401 && (await call('GET', '/history', null, n.token))[0] === 200);
  ok('the old password is dead', (await call('POST', '/login', { p: s.hash('test-password-1') }))[0] === 403); ok('the new one works', (await call('POST', '/login', { p: s.hash('second-one') }))[0] === 200);
  const codes = await Promise.all(Array.from({ length: 12 }, () => call('POST', '/login', { p: s.hash('guess') }).then(r => r[0]))); ok('guessing is stopped after 6: ' + codes.join(' '), codes.filter(c => c === 403).length === 6 && codes.filter(c => c === 429).length === 6);
  ok('even the right one waits then', (await call('POST', '/login', { p: s.hash('second-one') }))[0] === 429);
} catch (e) { console.log(e, s.log().slice(-1500)); bad++ } finally { s.stop() } console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
